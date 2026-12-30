import Head from 'next/head'
import Link from 'next/link'

export default function NotFound() {
  return (
    <>
      <Head>
        <title>404 - buyfinder</title>
      </Head>

      <div className="page flex flex-col items-center gap-6 py-12 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/404.jpg" alt="" className="h-72 rounded-lg shadow-md" />
        <h1 className="text-3xl font-bold">Page not found.</h1>
        <Link className="underline" href="/figures">Browse all figures</Link>
      </div>
    </>
  )
}
