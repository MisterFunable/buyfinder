import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import Search from '../components/Navbar/Search'
import FigureCard, { FigureTile, FigureTileSkeletons, FIGURE_GRID } from '../components/Figures/FigureCard'
import ShopFlag from '../components/_utils/ShopFlag'
import { shops } from '../data/shopsClient'

const LATEST = { paginationOpts: { numItems: 10, cursor: null } }

function LastSearch ({ id }: { id: string }) {
  const figure = useQuery(api.figures.get, { id })

  if (figure === undefined) return <li className="skeleton h-24" />

  return figure ? <li><FigureCard figure={figure} /></li> : null
}

export default function Home () {
  const [lastSearches, setLastSearches] = useState<string[]>([])
  const latest = useQuery(api.figures.list, LATEST)

  useEffect(() => {
    setLastSearches(JSON.parse(localStorage.getItem('searchHistory') || '[]'))
  }, [])

  function clearLastSearches () {
    localStorage.removeItem('searchHistory')
    setLastSearches([])
  }

  return (
    <>
      <Head>
        <title>buyfinder</title>
      </Head>

      <section className="page relative z-10 flex flex-col items-center pb-10 pt-14 md:pb-14 md:pt-20">
        <h1 className="mb-6 text-center text-3xl font-bold leading-tight md:text-4xl">Compare anime figure prices across {Object.keys(shops).length} shops</h1>
        <div className="w-full max-w-2xl"><Search /></div>
        <ul aria-label="Shops" className="muted mt-6 flex max-w-3xl flex-wrap justify-center gap-x-4 gap-y-1.5 text-sm">
          {
            Object.keys(shops).map(shop => (
              <li key={shop} className="flex items-center gap-1.5"><ShopFlag shop={shop} />{shops[shop].name}</li>
            ))
          }
        </ul>
      </section>

      <div className="page flex flex-col gap-10">
        {
          lastSearches.length > 0 && (
            <section>
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-xl font-bold">My last searches</h2>
                <button className="text-sm text-sky-700 underline-offset-4 hover:underline dark:text-sky-400" onClick={clearLastSearches}>Clear</button>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {lastSearches.map(id => <LastSearch key={id} id={id} />)}
              </ul>
            </section>
          )
        }
        <section>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-xl font-bold">Recently added</h2>
            <Link href="/figures" className="text-sm">Browse all</Link>
          </div>
          {
            latest && !latest.page.length ? (
              <p className="card px-4 py-10 text-center">No figures yet. Paste a barcode in the search bar, or <Link className="underline" href="/add">add the first one by hand</Link>.</p>
            ) : (
              <div className={FIGURE_GRID}>
                {latest ? latest.page.map(figure => <FigureTile key={figure._id} figure={figure} />) : <FigureTileSkeletons count={5} />}
              </div>
            )
          }
        </section>
      </div>
    </>
  )
}
