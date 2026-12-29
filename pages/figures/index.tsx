import Head from 'next/head'
import { usePaginatedQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import FigureCard from '../../components/Figures/FigureCard'
import Button from '../../components/_utils/Button'
import LoadingSpinner from '../../components/_utils/LoadingSpinner'

export default function Figures () {
  const { results, status, loadMore } = usePaginatedQuery(api.figures.list, {}, { initialNumItems: 24 })

  return (
    <>
      <Head>
        <title>Browse - buyfinder</title>
      </Head>

      <div className="container mx-auto p-4">
        <h1 className="mb-4 text-3xl">Figures</h1>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {results.map(figure => <FigureCard key={figure._id} figure={figure} />)}
        </div>
        {status === 'Exhausted' && !results.length && <p className="text-zinc-500">No figures yet. Search for one by its barcode, or add one by hand.</p>}
        <div className="flex justify-center my-4">
          {status === 'CanLoadMore' && <Button action={() => loadMore(24)}>Show more</Button>}
          {(status === 'LoadingFirstPage' || status === 'LoadingMore') && <LoadingSpinner />}
        </div>
      </div>
    </>
  )
}
