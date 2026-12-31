import axios from 'axios'
import { shops, USED } from '../data/shops'
import { barcodeRegex } from '../mixins/barcodeRegex'
import getCurrency from '../lib/getCurrency'
import getPriceValueFromString from '../lib/getPriceValueFromString'
import figureReleaseDate from '../lib/figureReleaseDateForComparison'
import { SearchTerm, Shop } from '../types/Shops'
import { checkTitle, describeRequestError, getAPIOptions, getAPIResults, getSearches } from './matching'
import { ShopError, UNAVAILABLE } from './shopError'
import hasNameWords, { inNameOrder } from './nameWords'
import type { CrawlFigure, ParsedListing, UnparsedListing } from './types'

const MAX_KEYWORD_SEARCHES = 4
const TITLE_TERMS: SearchTerm[] = ['classification', 'origin', 'char', 'title', 'version', 'manufacturer', 'distributor']

// True when the shop's own rules say it can't carry this item, so asking it is pointless
export function shopCannotHave (figure: CrawlFigure, shop: Shop) {
  if (shop.onlyTerms && !shop.onlyTerms.some(([term, regex]) => regex.test(figure[term as SearchTerm & keyof CrawlFigure] as string || ''))) return true

  return !!shop.skipTerms?.some(([term, regex]) => regex.test(figure[term as SearchTerm & keyof CrawlFigure] as string || ''))
}

async function getQueries (figure: CrawlFigure, shop: Shop) {
  const terms = shop.termsLang === 'jp' && Object.values(figure.jp).some(Boolean) ? figure.jp : figure
  const jans = shop.searchTerms.includes('jan') ? [...new Set(figure.releases.flatMap(release => release.jan ? [release.jan] : []))] : []

  const keywords = await getSearches(terms, shop.searchTerms.filter(term => term !== 'jan'), figure, shop)
  const unique = [...new Set(keywords.map(search => search.replaceAll(/[\u0300-\u036f]/g, '')).filter(Boolean))]

  // Shops that want every word in the title find nothing with the maker or a long series name
  const short = shop.searchTerms.includes('classification') && terms.classification && terms.char ? `${terms.classification} ${terms.char}`.replaceAll(/(_|[^\w\p{L}\u3099\u309A])+/gu, ' ').trim() : ''

  // A figure that was added by hand may only have a name
  if (!unique.length && !jans.length) unique.push(figure.name)

  // A re-run has a new barcode, so one search by name follows. The other shops need more than one.
  if (jans.length && !shop.retryIfResults && !shop.retryIfNoResults) return { terms, queries: [...jans, ...[short || unique[0]].filter(Boolean)] }

  return { terms, queries: [...new Set([...jans, ...unique.slice(0, MAX_KEYWORD_SEARCHES), ...(short ? [short] : [])])] }
}

// The search only gives the lowest price of a product, so its options say what that price is for
async function cheapestIsUsed (shop: Shop, url: string) {
  const host = (address: string) => new URL(address).hostname.replace(/^www\./, '')

  // The address comes from the shop's answer, and it's only the shop itself that we want to ask
  if (host(url) !== host(shop.url)) throw new ShopError(UNAVAILABLE, `linked to ${host(url)}`)

  const { data } = await axios.request(getAPIOptions(`${url.split('?')[0]}.js`, shop)).catch(error => { throw describeRequestError(shop, error) })
  const [cheapest] = (data.variants as { title: string, price: number, available: boolean }[]).filter(variant => variant.available).sort((a, b) => a.price - b.price)

  return !!cheapest && USED.test(cheapest.title)
}

export async function searchShop (figure: CrawlFigure, shopKey: string, perJpy: Record<string, number> | null): Promise<ParsedListing[]> {
  const shop = shops[shopKey]

  if (!shop?.hasAPI) throw new Error(`${shopKey} can't be searched without a browser`)
  if (shopCannotHave(figure, shop)) return []

  const { terms, queries } = await getQueries(figure, shop)
  const accepted: UnparsedListing[] = []

  for (const [index, query] of queries.entries()) {
    const isJan = barcodeRegex.test(query)

    // Keywords are a fallback for when the barcode finds nothing
    if (!isJan && accepted.length && !shop.retryIfResults) break

    if (index > 0) await new Promise(resolve => setTimeout(resolve, shop.waitBetweenSearches || 1000))

    const text = shop.searchTermsJoin ? query.replaceAll(/\s/g, shop.searchTermsJoin) : query
    let results = await getAPIResults(shop, figure, text)

    if (shop.retryWithRoute) results = [...results, ...await getAPIResults(shop, figure, text, true)]

    for (const result of results) {
      if (figure.wrongUrls?.includes(result.url)) continue
      if (shop.skipTitles?.test(result.title)) continue

      const [barcodeInUrl] = barcodeRegex.exec(result.url) || []

      if (barcodeInUrl && isJan && shop.checkUrlIfJan) {
        if (!queries.includes(barcodeInUrl)) continue
      } else if (!isJan || shop.checkTitleIfJan) {
        const references = await getSearches(terms, shop.stringSimilarity || TITLE_TERMS, figure, shop)

        const title = inNameOrder(result.title, figure.char)

        if (!await checkTitle(title, figure, shop, references)) continue
        if (!isJan && !hasNameWords(title, figure)) continue
      }

      const isUsed = shop.usedTitles?.test(result.title) || (shop.mixesConditions && await cheapestIsUsed(shop, result.url))
      const condition = isUsed ? 'used' : result.condition

      accepted.push({ ...result, condition, isAccurate: shop.isAccurate ? true : isJan })
    }
  }

  return parseListings(figure, shop, accepted, perJpy)
}

export function parseListings (figure: CrawlFigure, shop: Shop, results: UnparsedListing[], perJpy: Record<string, number> | null): ParsedListing[] {
  const releaseDates = figure.releases.flatMap(release => release.date ? [figureReleaseDate(release.date).getTime()] : []).filter(time => !isNaN(time))
  const isUnreleased = releaseDates.length > 0 && Math.min(...releaseDates) > Date.now()
  const listings = new Map<string, ParsedListing>()

  for (const result of results) {
    const price = getPriceValueFromString(result.price)

    if (!price) continue

    // Nobody can sell a used copy before the release: it's another item
    if (result.condition === 'used' && isUnreleased) continue

    const listing: ParsedListing = {
      title: result.title,
      price,
      currency: getCurrency(result.price, result.currency),
      url: result.url,
      condition: result.condition,
      seller: result.seller,
      isDomesticShippingOnly: result.isDomesticShippingOnly,
      isAccurate: result.isAccurate,
      priceIsTBD: result.priceIsTBD
    }

    if (shop.checkForBootlegs && isSuspiciouslyCheap(figure, listing, perJpy)) continue

    const key = `${listing.url} ${listing.seller || ''} ${listing.condition}`
    const previous = listings.get(key)

    if (!previous || listing.price < previous.price) listings.set(key, listing)
  }

  const all = [...listings.values()]

  if (!shop.ignoreUsedIfMoreExpensive) return all

  const newPrices = all.filter(listing => listing.condition === 'new').map(listing => listing.price)

  return newPrices.length ? all.filter(listing => listing.condition === 'new' || listing.price < Math.min(...newPrices)) : all
}

function isSuspiciouslyCheap (figure: CrawlFigure, listing: ParsedListing, perJpy: Record<string, number> | null) {
  const release = figure.releases.find(release => !!release.price)
  const rate = (currency: string) => currency === 'JPY' ? 1 : perJpy?.[currency]
  const listingRate = rate(listing.currency)
  const releaseRate = rate(release?.currency?.toUpperCase() || 'JPY')
  const usualPrice = figure.averagePrice || (release?.price && releaseRate ? release.price / releaseRate : undefined)

  return !!usualPrice && !!listingRate && listing.price / listingRate <= usualPrice / 4
}
