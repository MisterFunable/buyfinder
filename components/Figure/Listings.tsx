import { useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faCoins, faMagnifyingGlass, faRefresh, faShop } from "@fortawesome/free-solid-svg-icons"
import { api } from "../../convex/_generated/api"
import { useCurrency } from "../../store/CurrencyContext"
import { useShops } from "../../store/ShopsContext"
import { useToast } from "../../store/ToastContext"
import { shops } from "../../data/shopsClient"
import type { Figure } from "../../types/Figure"
import type { Listing } from "../../types/Listing"
import CurrencySelect from "../Navbar/CurrencySelect"
import SearchedShops from "../Navbar/SearchedShops"
import Button from "../_utils/Button"
import LoadingSpinner from "../_utils/LoadingSpinner"
import Modal from "../_utils/Modal"
import ShopListing from "./ShopListing"

const REFRESH_DELAY = 1000 * 60 * 10

export default function Listings ({ figure }: { figure: Figure }) {
  const data = useQuery(api.listings.forFigure, { figureId: figure._id })
  const requestSearch = useMutation(api.listings.requestSearch)
  const markWrong = useMutation(api.listings.markWrong)
  const { convert } = useCurrency()
  const { enabledShops } = useShops()
  const { updateToast } = useToast()
  const [conditions, setConditions] = useState(['new', 'used'])
  const [showShopsModal, setShowShopsModal] = useState(false)

  const results = useMemo(() => {
    // In JPY, so that shops can be compared. Listings without a usable price go last.
    const value = (listing?: Listing) => !listing || listing.priceIsTBD ? Infinity : convert(listing.price, listing.currency, 'JPY') ?? Infinity

    return enabledShops.flatMap(shop => {
      const job = data?.shops.find(job => job.shop === shop)

      if (!job) return []

      const listings = data!.listings
        .filter(listing => listing.shop === shop && conditions.includes(listing.condition))
        .sort((a, b) => value(a) - value(b))

      return [{ ...job, listings, isSearching: job.status === 'queued' || job.status === 'running' }]
    }).sort((a, b) => (value(a.listings[0]) - value(b.listings[0])) || shops[a.shop].name.localeCompare(shops[b.shop].name))
  }, [data, conditions, enabledShops, convert])

  if (!data) return <div className="flex justify-center p-4"><LoadingSpinner /></div>

  const canRefresh = ({ status, lastSuccess }: { status: string, lastSuccess?: number }) => {
    return status === 'failed' || (status === 'done' && (lastSuccess || 0) + REFRESH_DELAY <= Date.now())
  }
  const newShops = enabledShops.filter(shop => !results.some(result => result.shop === shop))
  const searching = results.filter(result => result.isSearching)
  const refreshable = results.filter(canRefresh).map(result => result.shop)

  function toggleCondition (condition: string) {
    setConditions(prev => prev.includes(condition) ? prev.filter(other => other !== condition) : [...prev, condition])
  }

  function search (shops: string[]) {
    requestSearch({ figureId: figure._id, shops }).catch(() => updateToast('Couldn\'t start the search.', 'error'))
  }

  function hide (listing: Listing) {
    markWrong({ listingId: listing._id }).catch(() => updateToast('Couldn\'t hide that result.', 'error'))
  }

  return (
    <>
      <div className="relative flex flex-wrap items-center h-min mb-4 rounded-md shadow-md bg-zinc-50 dark:bg-zinc-700">
        {
          ['new', 'used'].map(condition => (
            <label key={condition} className="flex px-4 py-2 cursor-pointer capitalize">
              <input type="checkbox" checked={conditions.includes(condition)} onChange={() => toggleCondition(condition)} />
              <span className="ml-2">{condition}</span>
            </label>
          ))
        }
        <div className="grow" />
        <button className="px-4 py-2" onClick={() => setShowShopsModal(true)}>
          <FontAwesomeIcon icon={faShop} />
          <span className="ml-2">Shops ({enabledShops.length})</span>
        </button>
        <div className="flex items-center pl-4 pr-2">
          <FontAwesomeIcon icon={faCoins} />
          <CurrencySelect />
        </div>
      </div>
      {
        showShopsModal && (
          <Modal title="Searched shops" onClose={() => setShowShopsModal(false)}>
            <SearchedShops />
          </Modal>
        )
      }
      {
        newShops.length > 0 && (
          <div className="flex justify-center my-4">
            <Button icon={faMagnifyingGlass} action={() => search(newShops)}>
              Search {newShops.length} shop{newShops.length > 1 ? 's' : ''}
            </Button>
          </div>
        )
      }
      {
        searching.length > 0 && (
          <p className="flex justify-center items-center px-3 py-2 my-2 gap-4 rounded-lg shadow-sm bg-zinc-50 dark:bg-zinc-800">
            <LoadingSpinner />
            <span>Searching {searching.map(result => shops[result.shop].name).join(', ')}</span>
          </p>
        )
      }
      {
        refreshable.length > 0 && (
          <div className="flex justify-start mb-2">
            <Button icon={faRefresh} action={() => search(refreshable)}>
              Refresh {refreshable.length} shop{refreshable.length > 1 ? 's' : ''}
            </Button>
          </div>
        )
      }
      {
        results.map(result => (
          <ShopListing
            key={result.shop}
            listings={result.listings.length ? result.listings : null}
            figure={figure}
            shop={result.shop}
            lastSearch={result.lastSuccess}
            error={result.status === 'failed' ? result.error : undefined}
            isLoading={result.isSearching}
            canRefresh={canRefresh(result)}
            refresh={() => search([result.shop])}
            hide={hide}
          />
        ))
      }
    </>
  )
}
