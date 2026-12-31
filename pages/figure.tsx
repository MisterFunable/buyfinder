import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import { useQuery } from 'convex/react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUpRightFromSquare, faPen } from '@fortawesome/free-solid-svg-icons'
import { api } from '../convex/_generated/api'
import Listings from '../components/Figure/Listings'
import PriceHistory from '../components/Figure/PriceHistory'
import FigureImage from '../components/_utils/FigureImage'
import Notice from '../components/_utils/Notice'
import PriceDisplay from '../components/_utils/Price'
import { useAuth } from '../store/AuthContext'
import readStoredList from '../lib/readStored'
import NotFound from './404'

function Row ({ label, children }: { label: string, children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="muted">{label}</dt>
      <dd className="min-w-0 break-words text-right">{children}</dd>
    </div>
  )
}

function Skeleton () {
  return (
    <div className="page grid gap-6 py-6 md:grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[20rem_minmax(0,1fr)]" aria-label="Loading the figure">
      <div className="skeleton hidden aspect-[4/5] md:block" />
      <div className="flex flex-col gap-4">
        <div className="skeleton h-10 w-3/4" />
        <div className="skeleton h-24" />
        <div className="skeleton h-12" />
        <div className="skeleton h-24" />
      </div>
    </div>
  )
}

export default function FigurePage () {
  const router = useRouter()
  const id = typeof router.query.id === 'string' ? router.query.id : undefined
  const { session } = useAuth()
  const figure = useQuery(api.figures.get, id ? { id } : 'skip')
  const mayEdit = useQuery(api.figures.mayEdit, id ? { id, session } : 'skip')

  useEffect(() => {
    if (!figure) return

    const history = readStoredList('searchHistory')

    localStorage.setItem('searchHistory', JSON.stringify([figure._id, ...history.filter(other => other !== figure._id)].slice(0, 5)))
  }, [figure?._id])

  if (figure === null || (router.isReady && !id)) return <NotFound />
  if (figure === undefined) return <Skeleton />

  const release = figure.releases.findLast(release => !!release.date)
  const listPrice = figure.releases.findLast(release => !!release.price)
  const jans = [...new Set(figure.releases.flatMap(release => release.jan ? [release.jan] : []))]
  const summary = [figure.origin, figure.classification, figure.version, figure.scale, figure.manufacturer].filter(Boolean).join(' · ')
  const hasDetails = !!(release || listPrice || figure.priceData || figure.char || figure.sculptor || jans.length || figure.mfcLink)

  return (
    <>
      <Head>
        <title>{`${figure.name} - buyfinder`}</title>
      </Head>

      <div className="page grid gap-x-6 gap-y-4 py-6 md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-[auto_1fr] lg:grid-cols-[20rem_minmax(0,1fr)]">
        <header className="flex items-center gap-4 md:col-start-2">
          <FigureImage figure={figure} size="small" className="h-24 w-20 shrink-0 rounded-lg object-cover shadow-md md:hidden" />
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-2xl font-bold leading-tight md:text-3xl">{figure.name}</h1>
            {!!summary && <p className="muted mt-1">{summary}</p>}
          </div>
          {
            mayEdit && (
              <Link href={`/edit?id=${figure._id}`} title="Edit this figure" className="card pressable flex h-10 shrink-0 items-center self-start px-3 text-black dark:text-white">
                <FontAwesomeIcon icon={faPen} className="text-sm" />
                <span className="ml-2 hidden sm:inline">Edit</span>
              </Link>
            )
          }
        </header>

        <div className="flex min-w-0 flex-col gap-4 md:col-start-2">
          {
            !jans.length && (
              <Notice type="info-light" fullWidth>
                This figure has no barcode, so results may be inaccurate.
              </Notice>
            )
          }
          <Listings key={figure._id} figure={figure} mayHide={!!mayEdit} />
        </div>

        <aside className="flex min-w-0 flex-col gap-4 md:col-start-1 md:row-span-2 md:row-start-1">
          <FigureImage figure={figure} size="large" className="hidden aspect-[4/5] w-full rounded-lg bg-white object-contain shadow-md dark:bg-zinc-800 md:flex" />
          <PriceHistory figure={figure} />
          {
            hasDetails && (
              <section className="card px-4 py-3">
                <h2 className="font-bold">Details</h2>
                <dl className="mt-1 divide-y divide-zinc-200 text-sm dark:divide-zinc-700">
                  {!!figure.priceData && <Row label="Average price now"><PriceDisplay price={figure.priceData.averagePrice} /></Row>}
                  {!!listPrice?.price && <Row label="Original list price"><PriceDisplay price={listPrice.price} currencyFrom={listPrice.currency} /></Row>}
                  {!!release?.date && <Row label="Earliest release">{release.date}</Row>}
                  {!!figure.char && <Row label="Character">{figure.char}</Row>}
                  {!!figure.sculptor && <Row label="Sculptor">{figure.sculptor}</Row>}
                  {jans.length > 0 && <Row label="Barcode (JAN)">{jans.join(', ')}</Row>}
                </dl>
                {
                  !!figure.mfcLink && (
                    <a className="mt-2 inline-block text-sm" href={figure.mfcLink} rel="nofollow noreferrer" target="_blank">
                      See on MyFigureCollection
                      <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="ml-2" />
                    </a>
                  )
                }
              </section>
            )
          }
          <Link href="/figures" className="text-sm">Browse all figures</Link>
        </aside>
      </div>
    </>
  )
}
