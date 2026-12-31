import { createServer, Server } from 'node:http'
import { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { shops } from '../../data/shops'
import { shops as clientShops } from '../../data/shopsClient'
import { ENABLED_SHOPS } from '../../data/enabledShops'
import lowestPerDay from '../../lib/lowestPerDay'
import hasNameWords, { inNameOrder } from '../nameWords'
import lineFromName from '../../lib/lineFromName'
import figureFormArgs, { figureFormValues } from '../../lib/figureFormArgs'
import { parseEntry, parseItem } from '../mfc'
import getResults, { checkTitle, parseAPIResults } from '../matching'
import { UNAVAILABLE } from '../shopError'
import { parseListings, searchShop } from '../shopSearch'
import type { CrawlFigure, UnparsedListing } from '../types'

const JAN = '4580590123456'
const figure: CrawlFigure = {
  _id: 'figure',
  name: 'Vocaloid - Hatsune Miku - Nendoroid - 3.0',
  char: 'Hatsune Miku',
  origin: 'Vocaloid',
  classification: 'Nendoroid',
  category: 'Action/Dolls',
  manufacturer: 'Good Smile Company',
  releases: [{ date: '01/2020', price: 5000, currency: 'JPY', jan: JAN }],
  jp: { char: '初音ミク' }
}
const listing = (data: Partial<UnparsedListing>): UnparsedListing => ({
  id: 'shop', title: 'Miku', price: '5,000 JPY', currency: 'JPY', url: 'https://shop/1', condition: 'new', isDomesticShippingOnly: false, ...data
})

describe('shop list', () => {
  it.each(ENABLED_SHOPS)('%s can be searched without a browser or a proxy', shop => {
    expect(shops[shop].hasAPI).toBe(true)
    expect(shops[shop].useProxy).not.toBe(true)
    expect(shops[shop].usesCookies).not.toBe(true)
    expect(clientShops[shop]?.name).toBeTruthy()
  })
})

describe('parseListings', () => {
  it('keeps the cheapest copy of the same offer', () => {
    const results = parseListings(figure, shops.kappahobby, [listing({ price: '$60.00' }), listing({ price: '$55.50' })], null)

    expect(results).toMatchObject([{ price: 55.5, currency: 'USD' }])
  })

  it('drops results with no price', () => {
    expect(parseListings(figure, shops.kappahobby, [listing({ price: 'Sold' })], null)).toEqual([])
  })

  it('drops used copies of a figure that is not out yet', () => {
    const unreleased = { ...figure, releases: [{ date: '12/2099', jan: JAN }] }

    expect(parseListings(unreleased, shops.kappahobby, [listing({ condition: 'used' })], null)).toEqual([])
  })
})

describe('hasNameWords', () => {
  const miku = { ...figure, name: 'figma Hatsune Miku NT', char: 'Hatsune Miku', classification: 'figma', origin: undefined, version: undefined }

  it('uses what only the name says', () => {
    expect(hasNameWords('[Vocaloid] Hatsune Miku NT - figma 650', miku)).toBe(true)
    expect(hasNameWords('Figma Character Vocal Series 01 Hatsune Miku 2.0', miku)).toBe(false)
    expect(hasNameWords('Vocaloid - Hatsune Miku - Figma #EX-016 - Snow', miku)).toBe(false)
  })

  it('takes a very short name only as a word of its own', () => {
    const twoB = { ...miku, name: 'figma 2B', char: '2B' }

    expect(hasNameWords('Figma Sp-061 Silent Hill 2 Bubble Head Nurse', twoB)).toBe(false)
    expect(hasNameWords('figma NieR:Automata 2B (YoRHa No. 2 Type B)', twoB)).toBe(true)
  })

  it('trusts titles in Japanese, a version, and names that only repeat the other fields', () => {
    expect(hasNameWords('figma 初音ミク', miku)).toBe(true)
    expect(hasNameWords('figma Hatsune Miku 2.0', { ...miku, version: '2.0' })).toBe(true)
    expect(hasNameWords('figma 2B', { ...miku, name: 'figma 2B (YoRHa No. 2 Type B)', char: '2B' })).toBe(true)
  })

  it('tells yearly figures apart', () => {
    const racing = { ...miku, name: 'figma Racing Miku 2026 ver.', version: '2026 ver.' }

    expect(hasNameWords('figma レーシングミク 2024 ver.', racing)).toBe(false)
    expect(hasNameWords('figma レーシングミク 2026 ver.', racing)).toBe(true)
    expect(hasNameWords('figma Racing Miku', racing)).toBe(true)
  })
})

describe('inNameOrder', () => {
  it('turns a name around that has the family name first', () => {
    expect(inNameOrder('figma AYANAMI Rei (Plugsuit)', 'Rei Ayanami')).toBe('figma Rei Ayanami (Plugsuit)')
    expect(inNameOrder('figma Ayanami, Rei', 'Rei Ayanami')).toBe('figma Rei Ayanami')
    expect(inNameOrder('figma Ayanami Reika', 'Rei Ayanami')).toBe('figma Ayanami Reika')
    expect(inNameOrder('figma Miku (Snow) Hatsune', 'Miku (Snow')).toBe('figma Miku (Snow) Hatsune')
  })
})

describe('lineFromName', () => {
  it('finds the product line that a name mentions', () => {
    expect(lineFromName('figma Frieren DX Edition')).toBe('figma')
    expect(lineFromName('Hatsune Miku Pop Up Parade')).toBe('Pop Up Parade')
    expect(lineFromName('Nendoroid Doll Emilia')).toBe('Nendoroid Doll')
    expect(lineFromName('Rem 1/7 Scale Figure')).toBeUndefined()
  })
})

describe('figureFormArgs', () => {
  it('sends nothing Japanese when those fields are empty', () => {
    expect(figureFormArgs({ name: ' Miku ', char: '', 'jp.char': ' ', 'jp.origin': '' })).toEqual({ name: 'Miku' })
  })

  it('groups the Japanese names', () => {
    expect(figureFormArgs({ name: 'Miku', char: 'Hatsune Miku', 'jp.char': ' 初音ミク ', 'jp.classification': 'ねんどろいど' }))
      .toEqual({ name: 'Miku', char: 'Hatsune Miku', jp: { char: '初音ミク', classification: 'ねんどろいど' } })
  })
})

describe('figureFormValues', () => {
  it('fills the edit form so that saving it changes nothing', () => {
    const args = { name: 'Gojo', jan: '4580590123456', char: 'Satoru Gojo', version: 'Suit Ver.', jp: { char: '五条悟' } }
    const { jan, ...saved } = args

    expect(figureFormArgs(figureFormValues({ ...saved, releases: [{ date: '2026-05' }, { jan }] }))).toEqual(args)
  })
})

describe('checkTitle', () => {
  const byHand = (data: Partial<CrawlFigure>): CrawlFigure => ({ _id: 'figure', name: 'Figure', classification: 'Nendoroid', manufacturer: 'Good Smile Company', releases: [], jp: {}, ...data })
  const urara = byHand({ char: 'Haru Urara', origin: 'Uma Musume Pretty Derby' })
  const frieren = byHand({ char: 'Frieren', origin: "Frieren: Beyond Journey's End" })

  it('tells a Nendoroid from a scale figure', async () => {
    expect(await checkTitle('Frieren (vs Aura) 1/7 Scale Figure', frieren, shops.kappahobby)).toBe(false)
    expect(await checkTitle('Good Smile Company Nendoroid Frieren', frieren, shops.kappahobby)).toBe(true)
    expect(await checkTitle('Frieren 1/7 Scale Figure', { ...frieren, classification: undefined }, shops.kappahobby)).toBe(true)
  })

  it('accepts "action figure" when the category is unknown', async () => {
    expect(await checkTitle('Umamusume: Pretty Derby Nendoroid Action Figure Haru Urara 10 cm Good Smile', urara, shops.ixudeviance)).toBe(true)
  })

  it('tells a Nendoroid from a Nendoroid More', async () => {
    const himmel = byHand({ char: 'Himmel', jp: { char: 'ヒンメル', classification: 'ねんどろいど' } })

    expect(await checkTitle('ねんどろいど ヒンメル', himmel, shops.goodsmileshop)).toBe(true)
    expect(await checkTitle('ねんどろいどもあ 石像ヒンメル', himmel, shops.goodsmileshop)).toBe(false)
  })

  it('tells a Nendoroid from the other Nendoroid lines', async () => {
    const gojo = byHand({ char: 'Satoru Gojo', origin: 'Jujutsu Kaisen', jp: { char: '五条悟', classification: 'ねんどろいど' } })
    const strap = byHand({ ...gojo, classification: 'Nendoroid Plus', jp: { ...gojo.jp, classification: 'ねんどろいどぷらす' } })

    expect(await checkTitle('Good Smile Nendoroid Satoru Gojo Jujutsu Kaisen', gojo, shops.plazajapan)).toBe(true)
    expect(await checkTitle('ねんどろいど 五条悟', gojo, shops.goodsmileshop)).toBe(true)
    expect(await checkTitle('Good Smile Nendoroid Plus Rubber Mascot Satoru Gojo Jujutsu Kaisen', gojo, shops.plazajapan)).toBe(false)
    expect(await checkTitle('Nendoroid Doll Satoru Gojo Jujutsu Kaisen Good Smile', gojo, shops.plazajapan)).toBe(false)
    expect(await checkTitle('ねんどろいどぷらす 五条悟', gojo, shops.goodsmileshop)).toBe(false)
    expect(await checkTitle('Good Smile Nendoroid Plus Rubber Mascot Satoru Gojo Jujutsu Kaisen', strap, shops.plazajapan)).toBe(true)
  })

  it('tells the versions of a figure apart', async () => {
    const standard = byHand({ name: 'Nendoroid Satoru Gojo', char: 'Satoru Gojo', origin: 'Jujutsu Kaisen', jp: { char: '五条悟', classification: 'ねんどろいど' } })
    const suit = { ...standard, version: 'Suit Ver.' }
    const matches = (title: string, figure: CrawlFigure, shop = 'plazajapan') => checkTitle(title, figure, shops[shop])

    const plain = 'Good Smile Company Nendoroid Satoru Gojo Figure (Jujutsu Kaisen)'
    const inSuit = 'Good Smile Company Nendoroid Satoru Gojo: Suit Ver. Figure (Jujutsu Kaisen)'
    const atSchool = 'Good Smile Company - Jujutsu Kaisen - Nendoroid Figure Satoru Gojo: Tokyo Jujutsu High School Ver.'

    expect(await matches(plain, standard)).toBe(true)
    expect(await matches(inSuit, standard)).toBe(false)
    expect(await matches(atSchool, standard, 'ixudeviance')).toBe(false)
    expect(await matches('ねんどろいど 五条悟 東京呪術高専Ver.', standard, 'goodsmileshop')).toBe(false)

    expect(await matches(plain, suit)).toBe(false)
    expect(await matches(inSuit, suit)).toBe(true)
    expect(await matches(atSchool, suit, 'ixudeviance')).toBe(false)
    expect(await matches('ねんどろいど 五条悟', suit, 'goodsmileshop')).toBe(false)
    expect(await matches('ねんどろいど 五条悟 スーツVer.', { ...suit, jp: { ...suit.jp, version: 'スーツVer.' } }, 'goodsmileshop')).toBe(true)

    // The version can also be part of the name
    expect(await matches(inSuit, { ...standard, name: 'Nendoroid Satoru Gojo Suit Ver.' })).toBe(true)
  })

  it('tells a figma from other products of the same character', async () => {
    const figma = (data: Partial<CrawlFigure>) => byHand({ classification: 'Figma', manufacturer: 'Max Factory', ...data })
    const marcille = figma({ char: 'Marcille Donato', jp: { char: 'マルシル', classification: 'figma' } })

    expect(await checkTitle('figma マルシル', marcille, shops.goodsmileshop)).toBe(true)
    expect(await checkTitle('ダンジョン飯 マルシル コレクション BOX', marcille, shops.goodsmileshop)).toBe(false)
    expect(await checkTitle('figma PLUS Marcille Donato Accessory', marcille, shops.kappahobby)).toBe(false)
    expect(await checkTitle('Marcille Donato - Figma (#633) (Good Smile Company, Max Factory)', marcille, shops.kappahobby)).toBe(true)
    expect(await checkTitle('Marcille Donato - Figma (Kotobukiya)', marcille, shops.kappahobby)).toBe(false)
  })

  it('tells the DX edition from the plain one', async () => {
    const plain = byHand({ name: 'figma Frieren', char: 'Frieren', classification: 'Figma', jp: { char: 'フリーレン', classification: 'figma' } })
    const dx = { ...plain, version: 'DX Edition' }

    expect(await checkTitle('figma Frieren', plain, shops.kappahobby)).toBe(true)
    expect(await checkTitle('figma Frieren DX Edition', plain, shops.kappahobby)).toBe(false)
    expect(await checkTitle('figma Frieren', dx, shops.kappahobby)).toBe(false)
    expect(await checkTitle('Frieren - Figma (#658-DX)', dx, shops.kappahobby)).toBe(true)
    expect(await checkTitle('figma フリーレン', dx, shops.goodsmileshop)).toBe(false)
    expect(await checkTitle('figma フリーレン DX Edition', dx, shops.goodsmileshop)).toBe(true)
  })

  it('leaves other products of the same character out', async () => {
    expect(await checkTitle('Haru Urara - New Year♪ New Urara!', urara, shops.goodsmileshopeu)).toBe(false)
  })

  it('does not take the name of the series for the character', async () => {
    expect(await checkTitle("Good Smile Company - Frieren: Beyond Journey's End - figure Nendoroid Frieren", frieren, shops.ixudeviance)).toBe(true)
    expect(await checkTitle("Frieren: Beyond Journey's End Nendoroid Action Figure Fern 10 cm Good Smile", frieren, shops.ixudeviance)).toBe(false)
  })
})

describe('parseAPIResults', () => {
  const product = { title: 'Miku', handle: 'miku', variants: { edges: [{ node: { title: 'Brand New', availableForSale: true, price: { amount: '50.0' } } }] } }

  it('skips products that the shop does not share', async () => {
    expect(await parseAPIResults(shops.solarisjapan, [null, product], figure)).toMatchObject([{ price: '50.0' }])
  })

  it('shows a pre-owned copy when the new one is sold out', async () => {
    const variant = (title: string, availableForSale: boolean, amount: string) => ({ node: { title, availableForSale, price: { amount } } })
    const soldOut = { ...product, variants: { edges: [variant('Brand New', false, '90.0'), variant('Pre Owned', true, '113.4')] } }

    expect(await parseAPIResults(shops.solarisjapan, [soldOut], figure)).toMatchObject([{ price: '113.4', condition: 'used' }])
  })

  it('reports matches that the shop does not share, instead of finding nothing', async () => {
    await expect(parseAPIResults(shops.solarisjapan, [null], figure)).rejects.toThrow('has a match')
  })
})

describe('searchShop', () => {
  let server: Server
  const requests: string[] = []
  const keywords: string[] = []
  let japanLink: string | undefined
  const original = { kappa: { ...shops.kappahobby }, plaza: { ...shops.plazajapan }, akiba: { ...shops.akibahobby }, figuya: { ...shops.figuya }, europe: { ...shops.goodsmileshopeu }, ixu: { ...shops.ixudeviance }, goodsmile: { ...shops.goodsmileshop }, bee: { ...shops.hobbybee }, japan: { ...shops.japanfigure }, animota: { ...shops.animota }, jfigure: { ...shops.jfigure }, anifigz: { ...shops.anifigz } }
  const card = (title: string, url: string, price: string, soldOut = false) => `
    <div class="grid-item"><div class="product-item ${soldOut ? 'sold-out' : ''}"><div class="product-bottom">
      <a class="product-title" href="${url}">${title}</a>
      <div class="price-box"><div class="price-regular">${price}</div></div>
    </div></div></div>`

  beforeAll(async () => {
    server = createServer((req, res) => {
      const url = new URL(req.url!, 'http://localhost')
      const query = url.searchParams.get('q') || ''

      requests.push(query)

      if (query.endsWith('Frieren') || query.endsWith('Fern')) {
        const names = query.endsWith('Frieren') ? ['Himmel', 'Stark', 'Fern', 'Heiter', 'Frieren'] : query === 'Nendoroid Fern' ? ['Fern'] : []

        return res.end(`<main class="main-content"><div class="search-page"><div class="products-grid">${names.map(name => card(`Nendoroid ${name}`, `/products/${name}`, '$53.88')).join('')}</div></div></main>`)
      }

      if (url.pathname === '/blocked') return res.writeHead(403).end()

      if (url.pathname === '/akiba/search') {
        const items = query === JAN ? [{ title: '初音ミク ねんどろいど 初音ミク', price: '¥6,800', url: `/products/${JAN}`, available: true }] : []

        return res.setHeader('content-type', 'application/json').end(JSON.stringify(items))
      }

      if (url.pathname === '/ixu/en/search') {
        const products = url.searchParams.get('s') === JAN ? [
          { name: 'Nendoroid Hatsune Miku', price_amount: 48, add_to_cart_url: 'https://cart', url: 'https://ixu/miku' },
          { name: 'Nendoroid Hatsune Miku', price_amount: 30, add_to_cart_url: null, url: 'https://ixu/sold-out' }
        ] : []

        return res.setHeader('content-type', 'application/json').end(JSON.stringify({ products }))
      }

      if (url.pathname === '/goodsmile/ja/search/list') {
        const { search_keyword, search_status } = JSON.parse(url.searchParams.get('filter')!)

        keywords.push(search_keyword)

        return res.end(search_keyword === 'ねんどろいど 初音ミク' && search_status === '2' ? `<div class="p-product-list__item"><a class="p-product-list__link" href="/ja/product/1">
          <h2 class="c-title">ねんどろいど 初音ミク</h2><div class="b-product-item__price"><span class="c-price__main">￥6,500</span></div></a></div>` : '')
      }

      const json = (data: unknown) => res.setHeader('content-type', 'application/json').end(JSON.stringify(data))
      const suggestion = (tags: string[], url = '/products/miku?_pos=1') => json({ resources: { results: { products: [{ title: 'Nendoroid Hatsune Miku', price: '8300', available: true, url, tags }] } } })

      if (url.pathname === '/japan/search/suggest.json') return suggestion([], japanLink)
      if (url.pathname === '/japan/products/miku.js') return json({ variants: [{ title: 'New', price: 1190000, available: true }, { title: 'Pre-Owned', price: 830000, available: true }] })
      if (url.pathname === '/animota/search/suggest.json') return suggestion(['figma', 'used_Rank_B'])
      if (url.pathname === '/anifigz') return json([{ name: 'Nendoroid Hatsune Miku &#8211; Good Smile &amp; Co<br>[Pre-Order]', permalink: 'https://anifigz/miku', prices: { price: '11395' }, is_in_stock: true }, { name: 'Nendoroid Hatsune Miku', permalink: 'https://anifigz/gone', prices: { price: '9995' }, is_in_stock: false }])
      if (url.pathname === '/jfigure/index.php') {
        if (url.searchParams.get('main_page') === 'search_result') return res.writeHead(302, { location: '/jfigure/index.php?main_page=product_info&products_id=1' }).end()

        return res.setHeader('content-type', 'text/html').end('<h1>Vocaloid - Hatsune Miku - Nendoroid (#300)</h1><span class="productBasePrice">JPY16,300</span>')
      }

      if (url.pathname === '/bee/search/suggest.json') {
        const product = (title: string, price: string, available = true) => ({ title, price, available, url: `/products/${price}?_pos=1&_psq=x&_psid=a376&_ss=e&_v=1.0` })
        const products = query === JAN ? [] : [product('Nendoroid Hatsune Miku', '69.99'), product('[Pre-Order] Nendoroid Hatsune Miku', '20.00'), product('Nendoroid Hatsune Miku', '59.99', false), product('Hatsune Miku Scale Figure', '99.99'), { ...product('Nendoroid Hatsune Miku', '14.95'), price_max: '68.95' }]

        return res.setHeader('content-type', 'application/json').end(JSON.stringify({ resources: { results: { products } } }))
      }

      if (url.pathname === '/waiting') return res.end('<html><head><meta http-equiv="refresh" content="0;url=/waiting?_sc=1"></head></html>')

      if (url.pathname === '/europe/products') {
        const product = (title: string, ribbon: string) => `<div class="card product-card"><a class="product-card-link" href="/products/${ribbon}">
          <div class="corner-ribbon">${ribbon}</div><h3 class="card-title product-card-title">${title}</h3><span class="product-card-price">€59.99</span></a></div>`

        return res.end(`<div class="products-index-results">${product('Nendoroid 1 Hatsune Miku', 'Pre-order')}${product('Nendoroid 1 Hatsune Miku', 'Sold Out')}</div>`)
      }

      if (url.pathname === '/plaza') {
        const items = query === JAN ? [] : [
          { l: 'Nendoroid Hatsune Miku 3.0 Good Smile Company', p: '6000', u: '/miku' },
          { l: 'Nendoroid Megurine Luka', p: '4000', u: '/luka' }
        ]

        return res.setHeader('content-type', 'application/json').end(JSON.stringify({ total_results: items.length, items }))
      }

      res.end(`<main class="main-content"><div class="search-page"><div class="products-grid">${
        card('Nendoroid Hatsune Miku 3.0', '/products/miku?_pos=2&_sid=a1&_ss=r', '$49.99') + card('Nendoroid Hatsune Miku', '/products/old', '$10.00', true)
      }</div></div></main>`)
    })

    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))

    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

    shops.kappahobby.url = base
    Object.assign(shops.plazajapan, { url: base, apiURL: `${base}/plaza` })
    shops.akibahobby.url = `${base}/akiba`
    shops.figuya.apiURL = `${base}/waiting`
    shops.goodsmileshopeu.url = `${base}/europe`
    shops.ixudeviance.url = `${base}/ixu`
    shops.goodsmileshop.url = `${base}/goodsmile`
    shops.hobbybee.url = `${base}/bee`
    shops.japanfigure.url = `${base}/japan`
    shops.animota.url = `${base}/animota`
    shops.jfigure.url = `${base}/jfigure`
    Object.assign(shops.anifigz, { url: base, searchRoute: '/anifigz' })
  })

  afterAll(() => {
    Object.assign(shops.kappahobby, original.kappa)
    Object.assign(shops.plazajapan, original.plaza)
    Object.assign(shops.akibahobby, original.akiba)
    Object.assign(shops.figuya, original.figuya)
    Object.assign(shops.goodsmileshopeu, original.europe)
    Object.assign(shops.ixudeviance, original.ixu)
    Object.assign(shops.goodsmileshop, original.goodsmile)
    Object.assign(shops.hobbybee, original.bee)
    Object.assign(shops.japanfigure, original.japan)
    Object.assign(shops.animota, original.animota)
    Object.assign(shops.jfigure, original.jfigure)
    Object.assign(shops.anifigz, original.anifigz)
    server.close()
  })

  it('finds in-stock results by barcode', async () => {
    const results = await searchShop(figure, 'kappahobby', null)

    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ title: 'Nendoroid Hatsune Miku 3.0', price: 49.99, currency: 'USD', isAccurate: true })
    expect(results[0].url).toMatch(/\/products\/miku$/)
  })

  it('finds the right item further down the page', async () => {
    const frieren = { ...figure, name: 'Nendoroid Frieren', char: 'Frieren', chars: undefined, origin: undefined, title: undefined, version: undefined, releases: [] }

    expect(await searchShop(frieren, 'kappahobby', null)).toMatchObject([{ title: 'Nendoroid Frieren' }])
  })

  it('tries a shorter search when the long one finds nothing', async () => {
    const fern = { ...figure, name: 'Nendoroid Fern', char: 'Fern', chars: undefined, origin: 'Sousou no Frieren', title: undefined, version: undefined, releases: [] }

    expect(await searchShop(fern, 'kappahobby', null)).toMatchObject([{ title: 'Nendoroid Fern' }])
    expect(requests.at(-1)).toBe('Nendoroid Fern')
  })

  it('searches by name when the barcode finds nothing', async () => {
    expect(await searchShop(figure, 'plazajapan', null)).toMatchObject([{ price: 6000, isAccurate: false }])
    expect(requests.slice(-2)).toEqual([JAN, 'Nendoroid Hatsune Miku'])
  })

  it('never returns a result that was marked wrong', async () => {
    const [{ url }] = await searchShop(figure, 'kappahobby', null)

    expect(await searchShop({ ...figure, wrongUrls: [url] }, 'kappahobby', null)).toEqual([])
  })

  it('reads JSON shops and leaves other characters out', async () => {
    const results = await searchShop({ ...figure, releases: [] }, 'plazajapan', null)

    expect(results.map(result => result.title)).toEqual(['Nendoroid Hatsune Miku 3.0 Good Smile Company'])
    expect(results[0]).toMatchObject({ price: 6000, currency: 'JPY', isAccurate: false })
  })

  it('reads shops whose answer is a bare list, even an empty one', async () => {
    expect(await searchShop(figure, 'akibahobby', null)).toMatchObject([{ price: 6800, currency: 'JPY' }])
    expect(await searchShop({ ...figure, releases: [{ jan: '4580590999999' }] }, 'akibahobby', null)).toEqual([])
  })

  it('searches Good Smile Shop with the Japanese names', async () => {
    const byHand = { ...figure, category: undefined }

    expect(await searchShop({ ...byHand, jp: { char: '初音ミク', classification: 'ねんどろいど' } }, 'goodsmileshop', null)).toMatchObject([{ price: 6500, currency: 'JPY' }])
    expect(await searchShop({ ...byHand, jp: {} }, 'goodsmileshop', null)).toEqual([])
  })

  it('sends a name with quotes and symbols without changing the rest of the address', async () => {
    const odd = { _id: 'odd', name: 'A "B" & C# $& \\ 100%', releases: [], jp: {} }

    // The test server fails on a filter that isn't valid JSON
    expect(await searchShop(odd, 'goodsmileshop', null)).toEqual([])
    expect(keywords.at(-1)).toBe('A  B  & C# $&   100%')
  })

  it('reads Shopify suggestions, without sold-out items and deposits', async () => {
    const results = await searchShop({ ...figure, name: 'Nendoroid Hatsune Miku' }, 'hobbybee', null)

    expect(results).toMatchObject([{ title: 'Nendoroid Hatsune Miku', price: 69.99, currency: 'CAD' }])
    expect(results[0].url).toMatch(/\/products\/69\.99$/)
  })

  it('knows used copies by the options, the tags or neither', async () => {
    const plain = { ...figure, name: 'Nendoroid Hatsune Miku' }

    expect(await searchShop(plain, 'japanfigure', null)).toMatchObject([{ price: 8300, currency: 'JPY', condition: 'used' }])
    expect(await searchShop(plain, 'animota', null)).toMatchObject([{ price: 8300, condition: 'used' }])
    expect(await searchShop(plain, 'anifigz', null)).toMatchObject([{ title: 'Nendoroid Hatsune Miku – Good Smile & Co [Pre-Order]', price: 113.95, currency: 'GBP', condition: 'new', url: 'https://anifigz/miku' }])
  })

  it('never follows a link from a shop to another site', async () => {
    japanLink = 'https://elsewhere.example/products/miku'
    await expect(searchShop({ ...figure, name: 'Nendoroid Hatsune Miku' }, 'japanfigure', null)).rejects.toMatchObject({ detail: 'linked to elsewhere.example' })
    japanLink = undefined
  })

  it('reads the product page that a single match leads to', async () => {
    expect(await searchShop({ ...figure, name: 'Nendoroid Hatsune Miku' }, 'jfigure', null)).toMatchObject([{ price: 16300, currency: 'JPY', url: expect.stringContaining('products_id=1') }])
  })

  it('takes a title that names the maker or a series with "Ver." in it', async () => {
    const twoB = { ...figure, name: 'figma 2B', char: '2B', classification: 'figma', origin: 'NieR:Automata Ver1.1a', manufacturer: undefined, jp: {} }

    expect(await checkTitle('figma NieR: Automata Ver 1.1a 2B (YoRHa No. 2 Type B) (Re-run) Max Factory', twoB, shops.tom)).toBe(true)
  })

  it('sends the barcode to iXu Deviance and keeps what can be ordered', async () => {
    expect(await searchShop(figure, 'ixudeviance', null)).toMatchObject([{ price: 48, currency: 'EUR', url: 'https://ixu/miku' }])
  })

  it.each(ENABLED_SHOPS)('%s has a place for the search text', shop => {
    const { searchParam, searchRoute } = shops[shop]

    expect(!!searchParam || !!searchRoute?.includes('{search}')).toBe(true)
  })

  it('reports a waiting page instead of finding nothing', async () => {
    await expect(searchShop(figure, 'figuya', null)).rejects.toMatchObject({ message: UNAVAILABLE, detail: expect.stringContaining('waiting page'), mayRetry: false })
  })

  it('leaves sold-out cards out', async () => {
    const results = await searchShop({ ...figure, name: 'Nendoroid Hatsune Miku', version: undefined }, 'goodsmileshopeu', null)

    expect(results).toMatchObject([{ price: 59.99, currency: 'EUR' }])
    expect(results[0].url).toMatch(/Pre-order$/)
  })

  it('reads the sale price, not the crossed-out one', () => {
    const page = `<main class="main-content"><div class="search-page"><div class="products-grid"><div class="grid-item"><div class="product-item"><div class="product-bottom">
      <a class="product-title" href="/products/miku">Miku</a>
      <div class="price-box"><div class="price-sale"><span class="old-price">$60.00</span><span class="special-price">$48.00</span></div></div>
    </div></div></div></div></div></main>`

    expect(getResults(page, shops.kappahobby, shops.kappahobby.url, figure)).toMatchObject([{ price: '$48.00' }])
  })

  it('reports a shop that refuses the request', async () => {
    shops.plazajapan.apiURL = shops.plazajapan.apiURL!.replace('/plaza', '/blocked')

    await expect(searchShop(figure, 'plazajapan', null)).rejects.toMatchObject({ message: UNAVAILABLE, detail: 'HTTP 403', mayRetry: false })
  })
})

describe('MyFigureCollection pages', () => {
  const field = (label: string, value: string) => `<div class="data-field"><div class="data-label">${label}</div><div class="data-value">${value}</div></div>`
  const page = (char: string) => `
    <h1 class="title">Vocaloid - Hatsune Miku</h1>
    <div class="item-picture"><img src="https://static.myfigurecollection.net/upload/items/1/1-abc.jpg"></div>
    <div id="wide"><div class="data">
      ${field('Category', 'Prepainted')}
      ${field('Classification', '<a>Nendoroid</a>')}
      ${field('Origin', '<a href="/entry/1">Vocaloid</a>')}
      ${field('Character', `<a href="/entry/2">${char}</a>`)}
      ${field('Companies', '<div class="item-entries">Good Smile Company as Manufacturer</div><div class="item-entries">Max Factory as Distributor</div>')}
      ${field('Version', '3.0')}
      ${field('Releases', `<a class="time">01/15/2020</a> 5,000 JPY <meta itemprop="productID" content="jan:${JAN}">`)}
      ${field('', '<a class="time">06/2022</a> 6,500 JPY')}
      ${field('Scale', '<a class="item-scale">1/7</a>')}
    </div></div>`

  it('reads the data sheet, whatever rows it has', () => {
    expect(parseItem(page('Hatsune Miku'), page('初音ミク'), 'https://myfigurecollection.net/item/1')).toMatchObject({
      name: 'Vocaloid - Hatsune Miku',
      category: 'Prepainted',
      classification: 'Nendoroid',
      char: 'Hatsune Miku',
      manufacturer: 'Good Smile Company',
      distributor: 'Max Factory',
      version: '3.0',
      scale: '1/7',
      image: 'https://static.myfigurecollection.net/upload/items/1/1-abc.jpg',
      releases: [{ date: '01/15/2020', price: 5000, currency: 'JPY', jan: JAN }, { date: '06/2022', price: 6500 }],
      jp: { char: '初音ミク' },
      originLinks: ['https://myfigurecollection.net/entry/1'],
      charLinks: ['https://myfigurecollection.net/entry/2']
    })
  })

  it('reads alternative names', () => {
    const html = `<div class="data">${field('Name', '<strong>Hatsune Miku</strong>')}${field('Original name', '初音ミク')}${field('Aliases', 'Miku <small>(Nickname)</small><br>ミク')}</div>`

    expect(parseEntry(html)).toEqual({ name: 'Hatsune Miku', originalName: '初音ミク', altNames: ['Miku', 'ミク'] })
  })
})

describe('lowestPerDay', () => {
  const day = (n: number, hour = 12) => Date.UTC(2026, 11, n, hour)

  it('keeps an unchanged price on later days', () => {
    expect(lowestPerDay([
      { listingId: 'cheap', at: day(1), until: null, value: 6687 },
      { listingId: 'other', at: day(2), until: null, value: 9572 }
    ])).toEqual([{ x: '2026-12-01', y: 6687 }, { x: '2026-12-02', y: 6687 }])
  })

  it('fills in days on which only the other condition has a new price', () => {
    expect(lowestPerDay([{ listingId: 'used', at: day(2), until: null, value: 8425 }], ['2026-12-01', '2026-12-02', '2026-12-03']))
      .toEqual([{ x: '2026-12-02', y: 8425 }, { x: '2026-12-03', y: 8425 }])
  })

  it('drops listings that are no longer for sale', () => {
    expect(lowestPerDay([
      { listingId: 'cheap', at: day(1), until: day(1, 15), value: 6687 },
      { listingId: 'other', at: day(2), until: null, value: 9572 }
    ]).at(-1)).toEqual({ x: '2026-12-02', y: 9572 })
  })

  it('follows a price that goes up, and takes the lowest of one day', () => {
    expect(lowestPerDay([
      { listingId: 'a', at: day(1), until: null, value: 100 },
      { listingId: 'a', at: day(2), until: null, value: 150 },
      { listingId: 'a', at: day(2, 18), until: null, value: 200 }
    ])).toEqual([{ x: '2026-12-01', y: 100 }, { x: '2026-12-02', y: 150 }])
  })
})
