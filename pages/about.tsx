import Head from 'next/head'
import { shops } from '../data/shopsClient'

export default function About () {
  return (
    <>
      <Head>
        <title>About - buyfinder</title>
      </Head>

      <div className="container max-w-lg w-full mx-auto p-4 leading-7">
        <h1 className="mt-4 mb-8 text-4xl">About</h1>
        <p>
          This is a fork of <a href="https://github.com/Alheak/buyfinder">buyfinder by Alheak</a>. It searches {Object.keys(shops).length} figure shops at once and compares their prices.
        </p>
        <br />
        <p>
          Searches run only when you ask for one, on the computer where the crawler is running.
        </p>
        <br />
        <p>
          Prices come straight from the shops. They may leave out shipping, fees and taxes, and a result can be the wrong item. Check the shop&apos;s page before you buy.
        </p>
      </div>
    </>
  )
}
