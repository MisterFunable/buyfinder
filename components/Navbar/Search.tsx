import { useRouter } from 'next/router'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import LoadingSpinner from '../_utils/LoadingSpinner'
import FigureImage from '../_utils/FigureImage'
import { useToast } from '../../store/ToastContext'
import { barcodeRegex } from '../../mixins/barcodeRegex'
import { mfcLinkRegex } from '../../mixins/mfcLinkRegex'
import { useClick } from '../../store/ClickContext'

export default function Search () {
  const router = useRouter()
  const { clickTarget } = useClick()
  const { updateToast } = useToast()
  const find = useMutation(api.figures.find)
  const [query, setQuery] = useState('')
  const [searchedText, setSearchedText] = useState('')
  const [showResults, setShowResults] = useState(true)
  const [jobId, setJobId] = useState<Id<'jobs'> | null>(null)

  const isHomePage = router.pathname === '/'
  // A barcode or a MFC link points at one figure. Anything else is a text search.
  const lookup = (query.match(mfcLinkRegex) || query.match(barcodeRegex) || [])[0]

  const results = useQuery(api.figures.search, searchedText && !lookup ? { text: searchedText } : 'skip')
  const importJob = useQuery(api.figures.importStatus, jobId ? { jobId } : 'skip')
  const searchIsLoading = !!query && (searchedText !== query || results === undefined)
  const isLoading = !!jobId

  function goToFigure (figureId: string) {
    setJobId(null)
    setQuery('')
    setSearchedText('')
    router.push(`/figure/${figureId}`)
  }

  useEffect(() => {
    const timer = setTimeout(() => setSearchedText(query), 300)

    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!lookup) return

    find({ input: lookup })
      .then(({ figureId, jobId }) => figureId ? goToFigure(figureId) : setJobId(jobId))
      .catch(() => updateToast('Couldn\'t look that figure up.', 'error'))
  }, [lookup])

  useEffect(() => {
    if (importJob?.status === 'done' && importJob.figureId) goToFigure(importJob.figureId)

    if (importJob?.status === 'failed') {
      const jan = (query.match(barcodeRegex) || [])[0]

      updateToast(importJob.error || 'Couldn\'t import that figure.', 'error')
      setJobId(null)
      setQuery('')
      router.push(jan ? `/add?jan=${jan}` : '/add')
    }
  }, [importJob?.status])

  useEffect(() => {
    if (clickTarget) setShowResults(!!clickTarget.closest('#SearchComponent'))
  }, [clickTarget])

  return (
    <div id="SearchComponent" className={`${!isHomePage ? 'md:relative' : 'relative'} md:relative w-full`}>
      <input
        type="text"
        name="searchBar"
        id="SearchBar"
        className={`relative w-full p-2 rounded-lg ${!isHomePage ? 'shadow-inner bg-zinc-50 dark:bg-zinc-800' : 'shadow-md bg-white dark:bg-zinc-800'} z-20`}
        placeholder="Enter keywords, a JAN or a MFC link"
        value={query}
        onKeyDown={(e) => { if (e.key === 'Enter' && !searchIsLoading && results?.[0]) goToFigure(results[0]._id) }}
        onChange={(e) => setQuery(e.target.value)}
        disabled={isLoading}
        autoComplete="off"
      />
      {
        isLoading && (
          <p className={`absolute top-0 right-0 bottom-0 left-0 flex justify-center items-center p-2 rounded-md shadow-md italic text-zinc-700 dark:text-zinc-300 ${!isHomePage ? 'bg-zinc-100/80 dark:bg-zinc-900/80' : 'bg-zinc-50/80 dark:bg-black/80'} z-20`}>
            <LoadingSpinner />
            <span className="mx-4">
              Getting the figure from MyFigureCollection...
            </span>
            <button className="underline" onClick={() => { setJobId(null); setQuery('') }}>Cancel</button>
          </p>
        )
      }
      {
        (showResults && !lookup && !!query) && (
          <div className={`${!isHomePage ? 'top-14 md:top-0 md:pt-10 md:rounded-md' : 'top-0 pt-10 rounded-md'} absolute right-0 left-0 flex flex-col divide-y divide-zinc-200 dark:divide-zinc-700 shadow-md bg-zinc-50 dark:bg-zinc-800 z-10`}>
            {
              searchIsLoading ? (
                <div className="flex justify-center items-center p-4 text-black dark:text-white">
                  <LoadingSpinner />
                </div>
              ) : (
                !!results && !!results.length ? (
                  <>
                    {
                      results.map(result => (
                        <Link
                          key={result._id}
                          href={`/figure/${result._id}`}
                          className="flex p-2 transition-colors text-black dark:text-white hover:bg-slate-200 hover:dark:bg-gray-600 hover:no-underline"
                          onClick={() => setQuery('')}
                        >
                          <figure className="w-14 h-12">
                            <FigureImage figure={result} size="small" className="w-full h-full object-cover rounded-md" />
                          </figure>
                          <h3 className="w-full my-auto px-2 line-clamp-1" title={result.name}>{result.name}</h3>
                        </Link>
                      ))
                    }
                  </>
                ) : (
                  <h3 className="w-full p-2 text-zinc-500 text-center">
                    No results
                  </h3>
                )
              )
            }
            <div className={`${!isHomePage ? 'md:rounded-b-md' : 'rounded-b-md'} px-3 py-2 md:rounded-b-md text-sm text-white bg-slate-500 dark:bg-slate-600`}>
              Not seeing it? Paste its barcode (JAN) or MyFigureCollection link, or <Link className="underline text-white" href="/add">add it by hand</Link>.
            </div>
          </div>
        )
      }
    </div>
  )
}
