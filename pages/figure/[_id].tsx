import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import { useQuery } from 'convex/react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons'
import { api } from '../../convex/_generated/api'
import Listings from '../../components/Figure/Listings'
import PriceHistory from '../../components/Figure/PriceHistory'
import FigureImage from '../../components/_utils/FigureImage'
import LoadingSpinner from '../../components/_utils/LoadingSpinner'
import Notice from '../../components/_utils/Notice'
import PriceDisplay from '../../components/_utils/Price'
import NotFound from '../404'

function Row ({ label, children }: { label: string, children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <strong>{label}</strong>
      <div className="text-right">{children}</div>
    </div>
  )
}

export default function FigurePage () {
  const router = useRouter()
  const id = router.query._id as string | undefined
  const figure = useQuery(api.figures.get, id ? { id } : 'skip')

  useEffect(() => {
    if (!figure) return

    const history: string[] = JSON.parse(localStorage.getItem('searchHistory') || '[]')

    localStorage.setItem('searchHistory', JSON.stringify([figure._id, ...history.filter(other => other !== figure._id)].slice(0, 5)))
  }, [figure?._id])

  if (figure === undefined) return <div className="flex justify-center p-8"><LoadingSpinner /></div>
  if (figure === null) return <NotFound />

  const release = figure.releases.findLast(release => !!release.date)
  const jans = [...new Set(figure.releases.flatMap(release => release.jan ? [release.jan] : []))]

  return (
    <>
      <Head>
        <title>{`${figure.name} - buyfinder`}</title>
      </Head>

      <div className="container flex-grow flex flex-col md:flex-row gap-4 mx-auto px-3 py-4">
        <h1 className="block md:hidden text-3xl">{figure.name}</h1>
        <div className="w-full md:w-1/2 md:max-w-md h-min rounded-md shadow-md bg-white dark:bg-zinc-800">
          <FigureImage figure={figure} size="large" className="w-full rounded-md shadow-md" />
          <div className="flex flex-col px-3 text-sm divide-y divide-zinc-300 dark:divide-zinc-600">
            <PriceHistory figure={figure} />
            {!!release?.date && <Row label="Earliest release">{release.date}</Row>}
            {!!release?.price && <Row label="Original list price"><PriceDisplay price={release.price} currencyFrom={release.currency} /></Row>}
            {!!figure.priceData && <Row label="Current average price"><PriceDisplay price={figure.priceData.averagePrice} /></Row>}
            {!!figure.manufacturer && <Row label="Manufacturer">{figure.manufacturer}</Row>}
            {jans.length > 0 && <Row label="JAN">{jans.join(', ')}</Row>}
            {
              !!figure.mfcLink && (
                <p className="py-2">
                  <a href={figure.mfcLink} rel="nofollow noreferrer" target="_blank">
                    <span className="mr-2">See on MyFigureCollection</span>
                    <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                  </a>
                </p>
              )
            }
          </div>
        </div>
        <div className="w-full">
          <h1 className="hidden md:block text-3xl mb-4">{figure.name}</h1>
          {
            !jans.length && (
              <div className="mb-4">
                <Notice type="info-light" fullWidth>
                  This figure has no barcode, so results may be inaccurate.
                </Notice>
              </div>
            )
          }
          <Listings key={figure._id} figure={figure} />
        </div>
      </div>
    </>
  )
}
