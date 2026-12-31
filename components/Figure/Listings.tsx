import Link from "next/link"
import { useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faCoins, faMagnifyingGlass, faRefresh, faShop } from "@fortawesome/free-solid-svg-icons"
import { api } from "../../convex/_generated/api"
import { useCurrency } from "../../store/CurrencyContext"
import { useShops } from "../../store/ShopsContext"
import { useToast } from "../../store/ToastContext"
import { shops } from "../../data/shopsClient"
import { canCheckAgain } from "../../data/limits"
import { errorText, useAuth } from "../../store/AuthContext"
import useCrawlerIsOn from "../_utils/useCrawlerIsOn"
import type { Figure } from "../../types/Figure"
import type { Listing } from "../../types/Listing"
import CurrencySelect from "../Navbar/CurrencySelect"
import SearchedShops from "../Navbar/SearchedShops"
import Button from "../_utils/Button"
import LoadingSpinner from "../_utils/LoadingSpinner"
import Modal from "../_utils/Modal"
import ShopFlag from "../_utils/ShopFlag"
import BestPrices from "./BestPrices"
import ShopResults, { hasPrice, resultsAreAccurate } from "./ShopResults"

const CONDITIONS = [['all', 'All'], ['new', 'New'], ['used', 'Used']] as const

const countShops = (count: number) => `${count} shop${count === 1 ? '' : 's'}`

export default function Listings ({ figure, mayHide }: { figure: Figure, mayHide: boolean }) {
  const data = useQuery(api.listings.forFigure, { figureId: figure._id })
  const requestSearch = useMutation(api.listings.requestSearch)
  const markWrong = useMutation(api.listings.markWrong)
  const { convert } = useCurrency()
  const { enabledShops } = useShops()
  const { updateToast } = useToast()
  const { user, session, checkSignedIn } = useAuth()
  const crawlerIsOn = useCrawlerIsOn()
  const [condition, setCondition] = useState<typeof CONDITIONS[number][0]>('all')
  const [showShopsModal, setShowShopsModal] = useState(false)

  const hasJan = figure.releases.some(release => !!release.jan)

  const { results, best } = useMemo(() => {
    // In JPY, so that shops can be compared. Listings without a usable price go last.
    const value = (listing?: Listing) => !listing || !hasPrice(listing) ? Infinity : convert(listing.price, listing.currency, 'JPY') ?? Infinity
    const byPrice = (a?: Listing, b?: Listing) => value(a) === value(b) ? 0 : value(a) - value(b)

    const results = enabledShops.flatMap(shop => {
      const job = data?.shops.find(job => job.shop === shop)

      if (!job) return []

      const all = data!.listings.filter(listing => listing.shop === shop)

      return [{
        ...job,
        total: all.length,
        listings: all.filter(listing => condition === 'all' || listing.condition === condition).sort(byPrice),
        isAccurate: resultsAreAccurate(all, hasJan, shops[shop]),
        isSearching: job.status === 'queued' || job.status === 'running'
      }]
    }).sort((a, b) => byPrice(a.listings[0], b.listings[0]) || shops[a.shop].name.localeCompare(shops[b.shop].name))

    const best = (['new', 'used'] as const).flatMap(wanted => {
      const [cheapest] = results
        .flatMap(({ listings, isAccurate }) => listings.map(listing => ({ listing, isAccurate })))
        .filter(({ listing }) => listing.condition === wanted && value(listing) < Infinity)
        .sort((a, b) => byPrice(a.listing, b.listing))

      return cheapest ? [cheapest] : []
    })

    return { results, best }
  }, [data, condition, enabledShops, convert, hasJan])

  if (!data) return <div className="flex flex-col gap-4"><div className="skeleton h-24" /><div className="skeleton h-12" /><div className="skeleton h-20" /><div className="skeleton h-20" /></div>

  const canRefresh = (job: Parameters<typeof canCheckAgain>[0]) => canCheckAgain(job, !!user?.isAdmin)
  const newShops = enabledShops.filter(shop => !results.some(result => result.shop === shop))
  // For a busy shop, for tomorrow's checks, or in a copy of your own for a crawler that is off
  const waiting = results.filter(result => result.status === 'queued' && (result.retryAt || (!result.inCloud && !crawlerIsOn)))
  const searching = results.filter(result => result.isSearching && !waiting.includes(result))
  const asked = results.length - waiting.length
  const refreshable = results.filter(canRefresh).map(result => result.shop)
  const found = results.filter(result => result.listings.length)
  const filteredOut = results.filter(result => result.total && !result.listings.length)
  const failed = results.filter(result => !result.total && result.status === 'failed')
  const empty = results.filter(result => !result.total && result.status === 'done')

  function search (shops: string[]) {
    if (!checkSignedIn()) return

    requestSearch({ session, figureId: figure._id, shops }).catch(error => updateToast(errorText(error, 'Couldn\'t start the search.'), 'error'))
  }

  function hide (listing: Listing) {
    const onError = () => updateToast('Couldn\'t change that result.', 'error')

    markWrong({ session, listingId: listing._id })
      .then(() => updateToast('Hidden, also in later searches.', 'info', {
        label: 'Undo',
        run: () => markWrong({ session, listingId: listing._id, isWrong: false }).catch(onError)
      }))
      .catch(onError)
  }

  return (
    <div className="flex flex-col gap-4">
      {best.length > 0 && <BestPrices best={best} />}

      <div className="card flex flex-wrap items-center gap-x-2 gap-y-1 p-1.5">
        <fieldset className="flex rounded-md bg-zinc-100 p-0.5 dark:bg-zinc-900">
          <legend className="sr-only">Condition</legend>
          {
            CONDITIONS.map(([value, label]) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" name="condition" className="peer sr-only" checked={condition === value} onChange={() => setCondition(value)} />
                <span className="block rounded px-3 py-1.5 transition-colors peer-checked:bg-white peer-checked:font-bold peer-checked:shadow peer-focus-visible:ring-2 peer-focus-visible:ring-sky-600 dark:peer-checked:bg-zinc-700">{label}</span>
              </label>
            ))
          }
        </fieldset>
        <button className="pressable h-10 rounded-md px-3" onClick={() => setShowShopsModal(true)}>
          <FontAwesomeIcon icon={faShop} />
          <span className="ml-2">Shops ({enabledShops.length})</span>
        </button>
        <label className="flex h-10 items-center pl-3" title="Currency">
          <FontAwesomeIcon icon={faCoins} />
          <CurrencySelect />
        </label>
        {
          refreshable.length > 0 && (
            <button className="pressable ml-auto h-10 rounded-md px-3 font-bold text-sky-700 dark:text-sky-400" onClick={() => search(refreshable)}>
              <FontAwesomeIcon icon={faRefresh} />
              <span className="ml-2">Refresh {countShops(refreshable.length)}</span>
            </button>
          )
        }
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
          results.length ? (
            <Button icon={faMagnifyingGlass} action={() => search(newShops)}>Search {newShops.length} more shop{newShops.length === 1 ? "" : "s"}</Button>
          ) : (
            <div className="card flex flex-col items-center gap-4 px-4 py-12 text-center">
              <p className="max-w-md text-lg">No prices yet. A search looks this figure up in every shop you have selected.</p>
              <Button icon={faMagnifyingGlass} action={() => search(newShops)}>Search {countShops(newShops.length)}</Button>
            </div>
          )
        )
      }
      {!enabledShops.length && <p className="card p-4 text-center">No shops are selected. Open Shops above and choose at least one.</p>}

      <div role="status" className="empty:hidden">
        {
          searching.length > 0 && (
            <div className="card overflow-hidden">
              <p className="flex items-center gap-3 px-4 py-3">
                <LoadingSpinner />
                <span><strong>{asked - searching.length} of {countShops(asked)} done.</strong> Searching {searching.map(result => shops[result.shop].name).join(', ')}</span>
              </p>
              <div className="h-1 bg-zinc-200 dark:bg-zinc-700">
                <div className="h-full origin-left bg-sky-600 transition-transform duration-500" style={{ transform: `scaleX(${1 - searching.length / asked})` }} />
              </div>
            </div>
          )
        }
      </div>

      {
        waiting.length > 0 && (
          <p className="card px-4 py-3">
            <strong>{countShops(waiting.length)} will be checked a bit later:</strong> {waiting.map(result => shops[result.shop].name).join(', ')}. It happens by itself, so you can close this page and come back.
          </p>
        )
      }

      {
        !results.some(result => result.total || result.isSearching) && empty.length > 0 && (
          <p className="card px-4 py-3">
            <strong>No shop has it right now.</strong> Try again another day.{mayHide && <> If you expected prices, check its name, character and product line under <Link className="underline" href={`/edit?id=${figure._id}`}>Edit</Link>.</>}
          </p>
        )
      }

      {
        found.map(result => (
          <ShopResults
            key={result.shop}
            shop={result.shop}
            listings={result.listings}
            lowest={best.map(({ listing }) => listing._id)}
            isAccurate={result.isAccurate}
            isNsfw={figure.name.includes('NSFW')}
            lastSuccess={result.lastSuccess}
            error={result.status === 'failed' ? result.error : undefined}
            isSearching={searching.includes(result)}
            canRefresh={canRefresh(result)}
            refresh={() => search([result.shop])}
            hide={mayHide ? hide : undefined}
          />
        ))
      }

      {
        filteredOut.length > 0 && (
          <p className="muted text-sm">
            {filteredOut.map(result => shops[result.shop].name).join(', ')} only {filteredOut.length === 1 ? 'has' : 'have'} {condition === 'new' ? 'used' : 'new'} ones.{' '}
            <button className="font-bold text-sky-700 underline underline-offset-4 dark:text-sky-400" onClick={() => setCondition('all')}>Show all</button>
          </p>
        )
      }

      {
        failed.length > 0 && (
          <section>
            <h2 className="mb-2 mt-2 font-bold">Couldn&apos;t be checked</h2>
            <ul className="divide-y divide-zinc-300 rounded-lg bg-zinc-200 dark:divide-zinc-700 dark:bg-zinc-800">
              {
                failed.map(({ shop, error }) => (
                  <li key={shop} className="flex flex-wrap items-center gap-x-3 px-4 py-2">
                    <ShopFlag shop={shop} />
                    <span>{shops[shop].name}</span>
                    <span className="min-w-0 flex-1 basis-40 break-words text-sm text-red-800 dark:text-red-300">{error}</span>
                    <a className="text-sm" href={shops[shop].url} target="_blank" rel="noreferrer">Visit shop</a>
                  </li>
                ))
              }
            </ul>
          </section>
        )
      }

      {
        empty.length > 0 && (
          <section>
            <h2 className="mb-2 mt-2 font-bold">No match found</h2>
            <ul className="flex flex-wrap gap-2">
              {
                empty.map(({ shop }) => (
                  <li key={shop} className="flex items-center gap-2 rounded-lg bg-zinc-200 px-3 py-1.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    <ShopFlag shop={shop} />
                    {shops[shop].name}
                  </li>
                ))
              }
            </ul>
          </section>
        )
      }
    </div>
  )
}
