import '@fontsource-variable/nunito'
import '../styles/globals.scss'
import React, { useEffect } from 'react'
import type { AppProps } from 'next/app'
import Head from 'next/head'
import Router from 'next/router'
import { ConvexProvider, ConvexReactClient } from 'convex/react'
import { config } from '@fortawesome/fontawesome-svg-core'
import '@fortawesome/fontawesome-svg-core/styles.css'
import { StoreProvider } from '../store/StoreProvider'
import Layout from '../components/_misc/layout'
import Loading from '../components/_misc/loading'
import TimeAgo from 'javascript-time-ago'
import en from 'javascript-time-ago/locale/en.json'

TimeAgo.addDefaultLocale(en)

config.autoAddCss = false

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null

function App({ Component, pageProps }: AppProps) {
  const [loading, setLoading] = React.useState(false)

  useEffect(() => {
    const start = () => {
      setLoading(true)
    }

    const end = () => {
      setLoading(false)
    }

    Router.events.on("routeChangeStart", start)
    Router.events.on("routeChangeComplete", end)
    Router.events.on("routeChangeError", end)

    return () => {
      Router.events.off("routeChangeStart", start)
      Router.events.off("routeChangeComplete", end)
      Router.events.off("routeChangeError", end)
    }
  }, [])

  if (!convex) return <p className="p-4">Set NEXT_PUBLIC_CONVEX_URL first. The README explains how.</p>

  return (
    <React.StrictMode>
      <Head>
        <meta name="description" content="Search several anime figure shops at once and compare their prices." />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="manifest" href="/site.webmanifest" />
      </Head>

      <ConvexProvider client={convex}>
        <StoreProvider>
          <Layout>
            {
              loading && (
                <Loading />
              )
            }
            <Component {...pageProps} />
          </Layout>
        </StoreProvider>
      </ConvexProvider>
    </React.StrictMode>
  )
}

export default App
