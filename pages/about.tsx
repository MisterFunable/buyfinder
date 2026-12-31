import Head from 'next/head'
import Link from 'next/link'
import ShopFlag, { countryName } from '../components/_utils/ShopFlag'
import { shops } from '../data/shopsClient'

export default function About () {
  return (
    <>
      <Head>
        <title>About - buyfinder</title>
      </Head>

      <div className="page max-w-3xl py-8 leading-7">
        <h1 className="mb-6 text-3xl font-bold">About</h1>
        <div className="flex max-w-prose flex-col gap-4">
          <p>
            This is a fork of <a className="underline" href="https://github.com/Alheak/buyfinder">buyfinder by Alheak</a>. It searches {Object.keys(shops).length} figure shops at once and compares their prices.
          </p>
          <p>
            Anyone can browse. Searching the shops and adding figures needs a Google account, with a daily limit per person and for the whole site, so that the shops aren&apos;t flooded.
          </p>
          <p>Shops are checked right away. If one is busy, or the day&apos;s limit is used up, we check it again later by ourselves.</p>
          <p>
            When you sign in, we keep your first name and your Google account&apos;s id number, not your email address. To stop abuse, we also count requests by a scrambled form of your internet address, and delete those counts after about a day.
          </p>
          <p>
            Prices come straight from the shops. They may leave out shipping, fees and taxes, and a result can be the wrong item. Check the shop&apos;s page before you buy.
          </p>
        </div>
        <h2 className="mb-1 mt-10 text-xl font-bold">Shops we search</h2>
        <p className="muted mb-3">More places to buy are in the <Link className="underline" href="/stores">store index</Link>.</p>
        <ul className="card divide-y divide-zinc-200 dark:divide-zinc-700">
          {
            Object.values(shops).map((info, i) => (
              <li key={info.name} className="flex flex-wrap items-center gap-x-3 px-4 py-2.5">
                <ShopFlag shop={Object.keys(shops)[i]} />
                <a href={info.url} target="_blank" rel="noreferrer">{info.name}</a>
                <span className="muted ml-auto text-sm">{countryName(info.country)}, {info.currency}</span>
              </li>
            ))
          }
        </ul>
      </div>
    </>
  )
}
