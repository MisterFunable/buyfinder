import * as cheerio from 'cheerio'
import puppeteer, { Browser, Page } from 'puppeteer-core'
import getCurrency from '../lib/getCurrency'
import { barcodeRegex } from '../mixins/barcodeRegex'
import { imageSrcRegex } from '../mixins/imageSrcRegex'
import { mfcLinkRegex } from '../mixins/mfcLinkRegex'
import { doNotTranslate } from '../data/doNotTranslate'
import type { Character, FigureData, FigureInfos, Release } from './types'

const MFC = 'https://myfigurecollection.net'
const MAX_CHARACTERS = 5

const withoutParentheses = (text: string) => text.replaceAll(/\([^()]+\)/g, '').trim()

// Splits the data sheet of an item page into labelled rows.
// A row with no label continues the one above it, as with several releases.
function readRows ($: cheerio.CheerioAPI) {
  const rows: { label: string, values: cheerio.Cheerio<any>[] }[] = []

  $('#wide .data .data-field').each((_, field) => {
    const label = $(field).find('.data-label').text().trim()
    const value = $(field).find('.data-value')

    if (label) {
      rows.push({ label, values: [value] })
    } else {
      rows.at(-1)?.values.push(value)
    }
  })

  return (label: RegExp) => rows.find(row => label.test(row.label))?.values || []
}

function company ($: cheerio.CheerioAPI, value: cheerio.Cheerio<any> | undefined, role: RegExp) {
  const entries = value?.find('.item-entries').get().map(entry => $(entry).text().trim()) || []

  return entries.find(entry => role.test(entry))?.replace(/\s*as .+/s, '').trim() || undefined
}

export function parseItemData (html: string): FigureData & { category?: string } {
  const $ = cheerio.load(html)
  const row = readRows($)
  const links = (label: RegExp) => row(label)[0]?.find('a').get().map(link => withoutParentheses($(link).text())).filter(Boolean) || []
  const joined = (label: RegExp) => links(label).join(', ') || undefined
  const text = (label: RegExp) => withoutParentheses(row(label)[0]?.text() || '') || undefined
  const companies = row(/^Compan/)[0]
  const classifications = links(/^Classification/)
  const title = joined(/^Title/)

  return {
    category: text(/^Category/),
    // A sub-classification often repeats the name of its parent
    classification: classifications.reverse().filter((name, i, all) => !all.some((other, j) => j < i && other.includes(name))).join(', ') || undefined,
    numbering: text(/^Numbering/),
    title,
    origin: joined(/^Origin/),
    char: joined(/^Character/) || title,
    manufacturer: company($, companies, /Manufacturer|Circle/) || links(/^Compan/)[0],
    distributor: company($, companies, /Distributor/),
    sculptor: company($, row(/^Artist/)[0], /Sculptor/),
    version: row(/^Version/)[0]?.text().replace(/[,()]/g, '').trim() || undefined
  }
}

export function parseReleases (html: string): Release[] {
  const $ = cheerio.load(html)

  return readRows($)(/^Release/).slice(0, 10).map(value => {
    const [price] = value.text().match(/([0-9]{1,3},)*[0-9]{1,3}(\.[0-9]{2})?\s[A-Z]{3}/) || []
    const [jan] = value.find('meta[itemprop="productID"]').attr('content')?.match(barcodeRegex) || []

    return {
      date: value.find('a.time').text().trim() || undefined,
      price: price ? parseFloat(price.replace(/[A-Z,\s]/g, '')) : undefined,
      currency: price ? getCurrency(price) : undefined,
      jan
    }
  })
}

export function parseItem (html: string, japaneseHtml: string | null, url: string): FigureInfos & { originLinks: string[], charLinks: string[] } {
  const $ = cheerio.load(html)
  const row = readRows($)
  const { category, ...data } = parseItemData(html)
  const jp: FigureData = {}

  if (japaneseHtml) {
    const { category: _, ...japanese } = parseItemData(japaneseHtml)

    for (const [key, value] of Object.entries(japanese) as [keyof FigureData, string | undefined][]) {
      const english = data[key]

      jp[key] = doNotTranslate[key]?.some((pattern: RegExp) => pattern.test(english || '')) ? english : value
    }
  }

  const image = $('.item-picture img').attr('src')
  const entryLinks = (label: RegExp) => row(label)[0]?.find('a').get().flatMap(link => {
    const href = $(link).attr('href')

    return href ? [new URL(href, MFC).toString()] : []
  }) || []

  return {
    ...data,
    name: $('h1.title').first().text().trim(),
    category,
    scale: $('#wide .data .data-value a.item-scale').first().text().trim() || undefined,
    image: image && imageSrcRegex.test(image) ? image : undefined,
    mfcLink: url,
    releases: parseReleases(html),
    jp,
    originLinks: entryLinks(/^Origin/),
    charLinks: entryLinks(/^Character/)
  }
}

export function parseEntry (html: string): Character {
  const $ = cheerio.load(html)
  const rows = $('.data .data-field').get()
  const value = (label: string) => rows.map(row => $(row)).find(row => row.find('.data-label').text().trim() === label)?.find('.data-value')
  const aliases = (value('Aliases')?.html() || '')
    .split(/<br\s*\/?>/)
    .map(alias => cheerio.load(alias.replaceAll(/<small>.*?<\/small>/gs, '')).text().replaceAll('\u00a0', ' ').trim())
    .filter(Boolean)

  return {
    name: $('.data .data-field .data-value strong').first().text().trim(),
    originalName: value('Original name')?.text().trim() || undefined,
    altNames: aliases.length ? aliases : undefined
  }
}

async function load (page: Page, url: string, selector: string) {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 }).catch(error => {
    console.warn(`  ${error.message}`)

    throw new Error('Couldn\'t reach MyFigureCollection. Add the figure by hand instead.')
  })

  if (response && response.status() >= 400) throw new Error(`MyFigureCollection answered with HTTP ${response.status()}. Add the figure by hand instead.`)

  await page.waitForSelector(selector, { timeout: 15_000 })
}

async function readEntry (page: Page, url: string) {
  try {
    await load(page, url, '.data .data-field')

    return parseEntry(await page.content())
  } catch (error) {
    // Alternative names only make the matching better
    console.warn(`  Couldn't read ${url}: ${(error as Error).message}`)

    return null
  }
}

// Input: a barcode, or the number of a MyFigureCollection item
export async function importFigure (input: string): Promise<FigureInfos> {
  let browser: Browser | null = null

  try {
    browser = await puppeteer.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }).catch(error => {
      console.warn(`  ${error.message}`)

      throw new Error('Couldn\'t start Chrome for the import. Install it, or set CHROME_PATH in .env.local.')
    })

    const page = await browser.newPage()

    if (barcodeRegex.test(input)) {
      await load(page, `${MFC}/browse.v4.php?barcode=${input}`, '#content')

      if (!mfcLinkRegex.test(page.url())) {
        const route = await page.$$eval('#content .results .item-icon > a', links => links[0]?.getAttribute('href') || null)

        if (!route) throw new Error(`MyFigureCollection has no item with barcode ${input}. Add the figure by hand instead.`)

        await load(page, new URL(route, MFC).toString(), '#wide .data')
      }
    } else {
      await load(page, `${MFC}/item/${input}`, '#wide .data')
    }

    const url = page.url()
    const html = await page.content()
    let japaneseHtml: string | null = null

    if (await page.$('a.item-switch-alphabet')) {
      await page.click('a.item-switch-alphabet')
      await new Promise(resolve => setTimeout(resolve, 500))

      japaneseHtml = await page.content()
    }

    const { originLinks, charLinks, ...figure } = parseItem(html, japaneseHtml, url)

    if (!figure.name) throw new Error('Couldn\'t read that MyFigureCollection page. Add the figure by hand instead.')

    const chars: Character[] = []

    for (const link of charLinks.slice(0, MAX_CHARACTERS)) {
      const char = await readEntry(page, link)

      if (char?.name) chars.push({ ...char, mfcId: (/\/entry\/([0-9]+)/.exec(link) || [])[1] })
    }

    const originAltNames: string[] = []

    for (const link of originLinks.slice(0, 2)) originAltNames.push(...(await readEntry(page, link))?.altNames || [])

    return { ...figure, chars: chars.length ? chars : undefined, originAltNames: originAltNames.length ? originAltNames : undefined }
  } finally {
    await browser?.close()
  }
}
