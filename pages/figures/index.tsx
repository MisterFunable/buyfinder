import Head from 'next/head'
import Link from 'next/link'
import { usePaginatedQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { FigureTile, FigureTileSkeletons, FIGURE_GRID } from '../../components/Figures/FigureCard'
import Button from '../../components/_utils/Button'

export default function Figures () {
  const { results, status, loadMore } = usePaginatedQuery(api.figures.list, {}, { initialNumItems: 30 })
  const isLoading = status === 'LoadingFirstPage' || status === 'LoadingMore'

  return (
    <>
      <Head>
        <title>Browse - buyfinder</title>
      </Head>

      <div className="page py-8">
        <h1 className="text-3xl font-bold">Figures</h1>
        <p className="muted mb-6 mt-1">Newest first. Prices are the lowest from each figure&apos;s last search.</p>
        <div className={FIGURE_GRID}>
          {results.map(figure => <FigureTile key={figure._id} figure={figure} />)}
          {isLoading && <FigureTileSkeletons count={10} />}
        </div>
        {
          status === 'Exhausted' && !results.length && (
            <p className="card px-4 py-10 text-center">No figures yet. Paste a barcode in the search bar, or <Link className="underline" href="/add">add the first one by hand</Link>.</p>
          )
        }
        {status === 'CanLoadMore' && <div className="mt-8 flex justify-center"><Button action={() => loadMore(30)}>Show more</Button></div>}
      </div>
    </>
  )
}
