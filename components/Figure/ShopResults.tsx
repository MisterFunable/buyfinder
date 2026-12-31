import { useState } from 'react'
import ReactTimeAgo from 'react-time-ago'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronDown, faChevronUp, faEyeSlash, faRefresh } from '@fortawesome/free-solid-svg-icons'
import type { Listing } from '../../types/Listing'
import type { ShopInfo } from '../../types/Shops'
import LoadingSpinner from '../_utils/LoadingSpinner'
import PriceDisplay from '../_utils/Price'
import ShopFlag, { countryName } from '../_utils/ShopFlag'
import { ConditionTag } from '../_utils/Tag'
import { shops } from '../../data/shopsClient'
import ShopWarnings from './ShopWarnings'

const SHOWN = 2

export const hasPrice = (listing: Listing) => !!listing.price && !listing.priceIsTBD

export function resultsAreAccurate (listings: Listing[], hasJan: boolean, shop: ShopInfo) {
  if (shop.isAccurate !== undefined) return shop.isAccurate

  const evaluated = listings.filter(listing => listing.isAccurate !== undefined)

  return evaluated.length ? evaluated.every(listing => listing.isAccurate) : hasJan
}

export const listingUrl = (listing: Listing) => listing.url + (shops[listing.shop].affiliateUrlAppend || '')

function Row ({ listing, isLowest, hide }: { listing: Listing, isLowest: boolean, hide?: () => void }) {
  return (
    <li className="pressable relative flex items-center gap-3 py-2.5 pl-4 pr-3">
      <div className="min-w-0 flex-1">
        {/* The link covers the whole row, except the button to hide it */}
        <a
          href={listingUrl(listing)}
          target="_blank"
          rel="nofollow noreferrer"
          title={listing.title}
          className="line-clamp-4 break-words sm:line-clamp-2 text-sm text-zinc-800 after:absolute after:inset-0 hover:no-underline dark:text-zinc-200"
        >
          {listing.title}
        </a>
        {listing.isDomesticShippingOnly && <p className="text-sm text-sky-700 dark:text-sky-400">Only ships within {countryName(shops[listing.shop].country)}</p>}
      </div>
      <ConditionTag condition={listing.condition} />
      <div className="w-20 shrink-0 text-right sm:w-24">
        {
          hasPrice(listing) ? (
            <strong className={`block text-lg leading-tight ${isLowest ? 'text-green-700 dark:text-green-400' : 'text-black dark:text-white'}`}>
              <PriceDisplay price={listing.price} currencyFrom={listing.currency} showOriginal />
            </strong>
          ) : <span className="muted text-sm italic">No price</span>
        }
        {isLowest && <span className="text-xs font-bold text-green-700 dark:text-green-400">Lowest {listing.condition}</span>}
      </div>
      {
        !!hide && (
          <button
            title="Hide this wrong result"
            className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white hover:text-red-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-red-400"
            onClick={hide}
          >
            <FontAwesomeIcon icon={faEyeSlash} />
          </button>
        )
      }
    </li>
  )
}

export default function ShopResults ({ shop, listings, lowest, isAccurate, isNsfw, lastSuccess, error, isSearching, canRefresh, refresh, hide }: {
  shop: string,
  listings: Listing[],
  lowest: string[],
  isAccurate: boolean,
  isNsfw: boolean,
  lastSuccess?: number,
  error?: string,
  isSearching: boolean,
  canRefresh: boolean,
  refresh: () => void,
  hide?: (listing: Listing) => void
}) {
  const [showAll, setShowAll] = useState(false)
  const { name } = shops[shop]

  return (
    <section aria-label={name} className="card grid md:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-1.5 rounded-t-lg bg-zinc-50 px-4 py-3 dark:bg-zinc-700/50 md:rounded-l-lg md:rounded-tr-none">
        <h3 className="flex items-center gap-2 text-lg font-bold leading-tight">
          <ShopFlag shop={shop} />
          {name}
        </h3>
        <div className="muted flex flex-wrap items-center gap-x-2 text-sm">
          {isSearching ? <><LoadingSpinner /> Checking again</> : !!lastSuccess && <span>Checked <ReactTimeAgo date={lastSuccess} locale="en-US" /></span>}
          {
            canRefresh && (
              <button className="font-bold text-sky-700 underline-offset-4 hover:underline dark:text-sky-400" onClick={refresh}>
                <FontAwesomeIcon icon={faRefresh} className="mr-1" />
                Refresh
              </button>
            )
          }
        </div>
        {!!error && <p className="break-words text-sm text-red-700 dark:text-red-400">We couldn&apos;t check this shop again, so these prices may be old.</p>}
        <ShopWarnings shop={shop} isAccurate={isAccurate} isNsfw={isNsfw} />
      </div>
      <div className="flex flex-col justify-center overflow-hidden rounded-b-lg md:rounded-r-lg md:rounded-bl-none">
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-700">
          {
            (showAll ? listings : listings.slice(0, SHOWN)).map(listing => (
              <Row key={listing._id} listing={listing} isLowest={lowest.includes(listing._id)} hide={hide && (() => hide(listing))} />
            ))
          }
        </ul>
        {
          listings.length > SHOWN && (
            <button className="pressable border-t border-zinc-200 px-4 py-2 text-sm dark:border-zinc-700" aria-expanded={showAll} onClick={() => setShowAll(prev => !prev)}>
              <span className="mr-2">{showAll ? 'Show fewer' : `Show ${listings.length - SHOWN} more from ${name}`}</span>
              <FontAwesomeIcon icon={showAll ? faChevronUp : faChevronDown} />
            </button>
          )
        }
      </div>
    </section>
  )
}
