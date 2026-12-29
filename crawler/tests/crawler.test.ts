import { createServer, Server } from 'node:http'
import { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { shops } from '../../data/shops'
import { shops as clientShops } from '../../data/shopsClient'
import { ENABLED_SHOPS } from '../../data/enabledShops'
import { parseEntry, parseItem } from '../mfc'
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

describe('searchShop', () => {
  let server: Server
  const requests: string[] = []
  const original = { kappa: { ...shops.kappahobby }, plaza: { ...shops.plazajapan } }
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

      if (url.pathname === '/blocked') return res.writeHead(403).end()

      if (url.pathname === '/plaza') {
        const items = query === JAN ? [] : [
          { l: 'Nendoroid Hatsune Miku 3.0 Good Smile Company', p: '6000', u: '/miku' },
          { l: 'Nendoroid Megurine Luka', p: '4000', u: '/luka' }
        ]

        return res.setHeader('content-type', 'application/json').end(JSON.stringify({ total_results: items.length, items }))
      }

      res.end(`<main class="main-content"><div class="search-page"><div class="products-grid">${
        card('Nendoroid Hatsune Miku 3.0', '/products/miku', '$49.99') + card('Nendoroid Hatsune Miku', '/products/old', '$10.00', true)
      }</div></div></main>`)
    })

    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))

    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

    shops.kappahobby.url = base
    Object.assign(shops.plazajapan, { url: base, apiURL: `${base}/plaza` })
  })

  afterAll(() => {
    Object.assign(shops.kappahobby, original.kappa)
    Object.assign(shops.plazajapan, original.plaza)
    server.close()
  })

  it('finds in-stock results by barcode', async () => {
    const results = await searchShop(figure, 'kappahobby', null)

    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ title: 'Nendoroid Hatsune Miku 3.0', price: 49.99, currency: 'USD', isAccurate: true })
    expect(results[0].url).toMatch(/\/products\/miku$/)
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

  it('reports a shop that refuses the request', async () => {
    shops.plazajapan.apiURL = shops.plazajapan.apiURL!.replace('/plaza', '/blocked')

    await expect(searchShop(figure, 'plazajapan', null)).rejects.toThrow('Plaza Japan answered with HTTP 403')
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
