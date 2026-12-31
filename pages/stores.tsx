import { useState } from 'react'
import Head from 'next/head'
import countries from 'i18n-iso-countries'
import CountryFlag, { countryName } from '../components/_utils/CountryFlag'
import Tag from '../components/_utils/Tag'
import { isSearched, stores, STORES_CHECKED } from '../data/stores'
import { shipsTo } from '../lib/storeShipping'
import type { Shipping } from '../lib/storeShipping'
import type { Store, StoreKind } from '../types/Store'

const KINDS: { [kind in StoreKind]: { filter: string, tag: string } } = {
  resin: { filter: 'Resin statues', tag: 'Resin' },
  used: { filter: 'Second-hand figures', tag: 'Second-hand' },
  proxy: { filter: 'Buying services', tag: 'Buying service' }
}

const COUNTRIES = Object.entries(countries.getNames('en', { select: 'official' })).sort((a, b) => a[1].localeCompare(b[1]))

const list = (codes: string[]) => new Intl.ListFormat('en').format(codes.map(code => code === 'EU' ? 'the EU' : countryName(code)))

function shippingText ({ country, reach, to, notTo }: Store) {
  const except = notTo?.length ? `, but not to ${list(notTo)}` : ''

  if (reach === 'all') return `Ships to every country${except.replace(', but not to', ' except')}`
  if (reach === 'worldwide') return `Says it ships worldwide${except}`
  if (reach === 'listed' && to?.length === 1 && to[0] === country) return `Ships within ${countryName(country)} only`
  if (reach === 'listed' && to) return to.length > 8 ? `Ships to ${to.length} countries and regions${except}` : `Ships to ${list(to)}${except}`
  if (to?.length) return `Ships to ${list(to)}${except}. Ask about other countries`

  return `We haven't confirmed where it ships${except}`
}

function StoreRow ({ store }: { store: Store }) {
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {!!store.country && <CountryFlag country={store.country} />}
        <a className="font-bold" href={store.url} target="_blank" rel="noreferrer">{store.name}</a>
        {isSearched(store) && <Tag text="Searched by Buyfinder" bgColor="bg-green-800" />}
        {store.kinds?.map(kind => <Tag key={kind} text={KINDS[kind].tag} bgColor="bg-zinc-600" />)}
        {store.goodSmilePartner && <Tag text="Good Smile partner" />}
        {store.mfcPartner && <Tag text="MyFigureCollection partner" />}
      </div>
      <p className="mt-1 text-sm">
        {shippingText(store)}.{!!store.note && ` ${store.note}`}
        {!!store.source && <> <a className="whitespace-nowrap underline" href={store.source} target="_blank" rel="noreferrer" aria-label={`Where ${store.name} says it ships`}>See its page</a></>}
      </p>
    </li>
  )
}

function StoreList ({ title, hint, items }: { title: string, hint?: string, items: Store[] }) {
  if (!items.length) return null

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">{title} <span className="muted text-base font-normal">({items.length})</span></h2>
      {!!hint && <p className="muted text-sm">{hint}</p>}
      <ul className="card mt-3 divide-y divide-zinc-200 dark:divide-zinc-700">
        {items.map(store => <StoreRow key={store.url} store={store} />)}
      </ul>
    </section>
  )
}

export default function Stores () {
  const [country, setCountry] = useState('')
  const [kind, setKind] = useState('')
  const [text, setText] = useState('')
  const [onlySearched, setOnlySearched] = useState(false)

  const shown = stores
    .filter(store => (!kind || store.kinds?.includes(kind as StoreKind)) && (!onlySearched || isSearched(store)) && store.name.toLowerCase().includes(text.trim().toLowerCase()))
    .sort((a, b) => Number(isSearched(b)) - Number(isSearched(a)) || a.name.localeCompare(b.name))
  const thatShip = (...answers: Shipping[]) => shown.filter(store => answers.includes(shipsTo(store, country)))
  const place = country && countryName(country)
  const select = 'field h-10 w-full cursor-pointer'

  return (
    <>
      <Head>
        <title>Stores - buyfinder</title>
        <meta name="description" content="An index of anime figure stores, with where each one is and where it ships." />
      </Head>

      <div className="page max-w-4xl py-8">
        <h1 className="text-3xl font-bold">Stores</h1>
        <p className="muted mt-1 max-w-prose">
          {stores.length} places to buy figures, and where they ship. Buyfinder compares prices in {stores.filter(isSearched).length} of them. For the rest, look on the store&apos;s own site.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm">Ships to</span>
            <select className={select} value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">Anywhere</option>
              {COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Kind</span>
            <select className={select} value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">All stores</option>
              {Object.entries(KINDS).map(([key, { filter }]) => <option key={key} value={key}>{filter}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm">Name</span>
            <input className="field h-10 w-full" type="search" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
        </div>
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-3 py-1.5">
          <input type="checkbox" className="h-4 w-4" checked={onlySearched} onChange={() => setOnlySearched(prev => !prev)} />
          Only stores that Buyfinder searches
        </label>
        {kind === 'resin' && <p className="muted mt-3 max-w-prose text-sm">Many resin statues are made by independent studios without a license from the series&apos; owner. Pre-orders often take a deposit and can run for months, so read the store&apos;s refund rules first.</p>}
        {kind === 'proxy' && <p className="muted mt-3 max-w-prose text-sm">These buy from Japanese shops and auctions for you, then ship to your country for a fee.</p>}

        {
          country ? (
            <>
              <StoreList title={`Ship to ${place}`} items={thatShip('yes')} />
              <StoreList title="Ship worldwide" hint={`They don't name ${place}, so check before you order.`} items={thatShip('worldwide')} />
              <StoreList title="Ask first" hint={`We couldn't confirm whether they ship to ${place}.`} items={thatShip('ask')} />
              {thatShip('no').length > 0 && <p className="muted mt-8 text-sm">{thatShip('no').length} more don&apos;t ship to {place}.</p>}
            </>
          ) : <StoreList title="All stores" items={shown} />
        }
        {!shown.length && <p className="card mt-8 px-4 py-10 text-center">No store matches. Try another name or kind.</p>}

        <p className="muted mt-8 max-w-prose text-sm">
          Checked in {STORES_CHECKED} on the stores&apos; own pages. Shipping rules change often, and being listed here isn&apos;t a recommendation.
        </p>
      </div>
    </>
  )
}
