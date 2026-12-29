import Head from 'next/head'
import { useEffect, useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import Search from '../components/Navbar/Search'
import FigureCard from '../components/Figures/FigureCard'

const LATEST = { paginationOpts: { numItems: 5, cursor: null } }

function LastSearch ({ id }: { id: string }) {
  const figure = useQuery(api.figures.get, { id })

  return figure ? <FigureCard figure={figure} /> : null
}

function Section ({ title, action, children }: { title: string, action?: React.ReactNode, children: React.ReactNode }) {
  return (
    <section className="flex flex-col w-full my-4 px-4">
      <h2 className="flex justify-between items-end w-full my-4 text-xl font-bold">
        <span>{title}</span>
        {action}
      </h2>
      <div className="flex flex-col w-full gap-4">{children}</div>
    </section>
  )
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

      <div className="container flex-grow flex flex-col items-center mx-auto">
        <section className="max-w-lg w-full min-h-[18rem] px-4 flex flex-col justify-center items-center z-10">
          <Search />
        </section>
        <div className="grid grid-cols-1 lg:grid-cols-2 w-full gap-2">
          <Section
            title="My last searches"
            action={lastSearches.length > 0 && <button className="text-sm text-sky-600" onClick={clearLastSearches}>Clear</button>}
          >
            {lastSearches.length ? lastSearches.map(id => <LastSearch key={id} id={id} />) : <p className="text-zinc-500">No searches yet</p>}
          </Section>
          <Section title="Recently added">
            {latest?.page.length ? latest.page.map(figure => <FigureCard key={figure._id} figure={figure} />) : <p className="text-zinc-500">No figures yet</p>}
          </Section>
        </div>
      </div>
    </>
  )
}
