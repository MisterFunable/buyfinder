import { useRouter } from 'next/router'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons'
import LoadingSpinner from '../_utils/LoadingSpinner'
import FigureImage from '../_utils/FigureImage'
import PriceDisplay from '../_utils/Price'
import { useToast } from '../../store/ToastContext'
import { barcodeRegex } from '../../mixins/barcodeRegex'
import { mfcLinkRegex } from '../../mixins/mfcLinkRegex'
import { useClick } from '../../store/ClickContext'
import { errorText, useAuth } from '../../store/AuthContext'

export default function Search () {
  const router = useRouter()
  const { clickTarget } = useClick()
  const { updateToast } = useToast()
  const { user, session, checkSignedIn } = useAuth()
  const isKnown = user !== undefined
  const isSignedIn = !!user
  const find = useMutation(api.figures.find)
  const [query, setQuery] = useState('')
  const [searchedText, setSearchedText] = useState('')
  const [showResults, setShowResults] = useState(true)
  const [active, setActive] = useState(0)
  const [jobId, setJobId] = useState<Id<'jobs'> | null>(null)

  const isHomePage = router.pathname === '/'
  // A barcode or a MFC link points at one figure. Anything else is a text search.
  const lookup = (query.match(mfcLinkRegex) || query.match(barcodeRegex) || [])[0]

  const results = useQuery(api.figures.search, searchedText && !lookup ? { text: searchedText } : 'skip')
  const importJob = useQuery(api.figures.importStatus, jobId ? { jobId } : 'skip')
  const searchIsLoading = !!query && (searchedText !== query || results === undefined)
  const isLoading = !!jobId
  const isOpen = showResults && !lookup && !!query.trim()

  function goToFigure (figureId: string) {
    setJobId(null)
    setQuery('')
    setSearchedText('')
    router.push(`/figure?id=${figureId}`)
  }

  function addByHand (message: string, type: 'info' | 'error') {
    const jan = (query.match(barcodeRegex) || [])[0]

    updateToast(message, type)
    setJobId(null)
    setQuery('')
    router.push(jan ? `/add?jan=${jan}` : '/add')
  }

  const addLink = `/add?name=${encodeURIComponent(query.trim())}`

  function addNamed () {
    setQuery('')
    router.push(addLink)
  }

  function onKeyDown (e: React.KeyboardEvent) {
    if (e.key === 'Escape') return setShowResults(false)
    if (searchIsLoading) return
    if (e.key === 'Enter' && results && !results.length && isOpen) return addNamed()
    if (!results?.length) return

    if (e.key === 'Enter') goToFigure((results[active] || results[0])._id)

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(prev => (prev + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => setSearchedText(query), 300)

    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!lookup || !isKnown) return

    find({ session, input: lookup })
      .then(({ figureId, jobId, needsSignIn }) => {
        if (figureId) goToFigure(figureId)
        else if (needsSignIn) checkSignedIn()
        else if (jobId) setJobId(jobId)
        else addByHand('That figure isn\'t here yet. Add it to see its prices.', 'info')
      })
      .catch(error => updateToast(errorText(error, 'Couldn\'t look that figure up.'), 'error'))
    // Again after signing in, for a figure that needed it
  }, [lookup, isKnown, isSignedIn])

  useEffect(() => {
    if (importJob?.status === 'done' && importJob.figureId) goToFigure(importJob.figureId)

    if (importJob?.status === 'failed') {
      addByHand(importJob.error || 'Couldn\'t import that figure.', 'error')
    }
  }, [importJob?.status])

  useEffect(() => {
    if (clickTarget) setShowResults(!!clickTarget.closest('#SearchComponent'))
  }, [clickTarget])

  return (
    <div id="SearchComponent" className="relative w-full">
      <FontAwesomeIcon icon={faMagnifyingGlass} className={`pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 ${isHomePage ? 'left-5 text-lg' : 'left-3 text-sm'}`} />
      <input
        type="text"
        name="searchBar"
        id="SearchBar"
        role="combobox"
        aria-label="Search for a figure"
        aria-expanded={isOpen}
        aria-controls="SearchResults"
        aria-activedescendant={isOpen && results?.[active] ? `SearchResult-${active}` : undefined}
        className={`w-full rounded-lg placeholder:text-zinc-500 dark:placeholder:text-zinc-400 ${isHomePage ? 'h-14 bg-white pl-12 pr-4 text-lg shadow-lg dark:bg-zinc-800' : 'h-10 bg-zinc-100 pl-9 pr-3 shadow-inner dark:bg-zinc-800'}`}
        placeholder="Name or barcode of a figure"
        value={query}
        onKeyDown={onKeyDown}
        onFocus={() => setShowResults(true)}
        onChange={(e) => { setQuery(e.target.value); setActive(0); setShowResults(true) }}
        disabled={isLoading}
        autoComplete="off"
      />
      {
        isLoading && (
          <p role="status" className="absolute inset-0 z-20 flex items-center justify-center gap-3 rounded-lg bg-zinc-100 px-3 text-sm shadow-md dark:bg-zinc-900 sm:text-base">
            <LoadingSpinner />
            <span className="truncate">Getting the figure from MyFigureCollection...</span>
            <button className="underline underline-offset-4" onClick={() => { setJobId(null); setQuery('') }}>Cancel</button>
          </p>
        )
      }
      {
        isOpen && (
          <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-lg bg-white text-left shadow-xl dark:bg-zinc-800">
            {
              searchIsLoading ? (
                <p className="flex justify-center p-4"><LoadingSpinner /></p>
              ) : results?.length ? (
                <ul id="SearchResults" role="listbox" aria-label="Figures" className="max-h-[60svh] overflow-y-auto py-1">
                  {
                    results.map((result, i) => (
                      <li key={result._id} id={`SearchResult-${i}`} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)}>
                        <Link
                          href={`/figure?id=${result._id}`}
                          tabIndex={-1}
                          className={`flex items-center gap-3 px-3 py-1.5 text-black hover:no-underline dark:text-white ${i === active ? 'bg-slate-200 dark:bg-gray-600' : ''}`}
                          onClick={() => setQuery('')}
                        >
                          <FigureImage figure={result} size="small" className="h-12 w-10 shrink-0 rounded-md object-cover" />
                          <span className="line-clamp-2 min-w-0 flex-1 leading-snug">{result.name}</span>
                          {!!result.priceData && <strong className="shrink-0 text-sm"><PriceDisplay price={result.priceData.minPrice} /></strong>}
                        </Link>
                      </li>
                    ))
                  }
                </ul>
              ) : <p className="muted p-4 text-center">Nobody has added that figure yet.</p>
            }
            {
              !searchIsLoading && (
                <Link className="block break-words bg-slate-600 px-4 py-2.5 text-white" href={addLink} onClick={() => setQuery('')}>
                  <FontAwesomeIcon icon={faPlus} className="mr-2 text-sm" />
                  {results?.length ? 'Not here? Add' : 'Add'} <strong>{query.trim()}</strong> and search the shops
                </Link>
              )
            }
          </div>
        )
      }
    </div>
  )
}
