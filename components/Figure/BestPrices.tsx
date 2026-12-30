import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons'
import type { Listing } from '../../types/Listing'
import PriceDisplay from '../_utils/Price'
import { shops } from '../../data/shopsClient'
import { listingUrl } from './ShopResults'

// The cheapest listing of each condition
export default function BestPrices ({ best }: { best: { listing: Listing, isAccurate: boolean }[] }) {
  return (
    <div className="card grid divide-y divide-zinc-200 dark:divide-zinc-700 sm:grid-flow-col sm:auto-cols-fr sm:divide-x sm:divide-y-0">
      {
        best.map(({ listing, isAccurate }) => (
          <div key={listing._id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <h2 className="text-sm">Lowest {listing.condition} price</h2>
              <p className="text-3xl font-bold leading-tight text-black dark:text-white"><PriceDisplay price={listing.price} currencyFrom={listing.currency} /></p>
              {!isAccurate && <p className="text-sm text-yellow-800 dark:text-yellow-300">Check that it&apos;s the same figure</p>}
            </div>
            <a
              href={listingUrl(listing)}
              target="_blank"
              rel="nofollow noreferrer"
              className="shrink-0 rounded-md bg-sky-700 px-4 py-2 font-bold text-white shadow-md transition-colors hover:bg-sky-800 hover:no-underline"
            >
              {shops[listing.shop].name}
              <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="ml-2 text-sm" />
            </a>
          </div>
        ))
      }
    </div>
  )
}
