import Head from 'next/head'

export default function Privacy () {
  return (
    <>
      <Head>
        <title>Privacy - buyfinder</title>
      </Head>

      <div className="page max-w-3xl py-8 leading-7">
        <h1 className="mb-6 text-3xl font-bold">Privacy</h1>
        <div className="flex max-w-prose flex-col gap-4">
          <p>You can browse figures and prices without an account. This site has no ads and no analytics.</p>
          <h2 className="mt-4 text-xl font-bold">When you sign in with Google</h2>
          <p>
            Google sends us your name, email address and account id number. We keep your first name and the id number, so that the site knows you the next time. We only look at the email address to see if it belongs to the site&apos;s admin, and don&apos;t keep it. We never see your password.
          </p>
          <p>The figures you add are public. Your name isn&apos;t shown with them.</p>
          <h2 className="mt-4 text-xl font-bold">To stop abuse</h2>
          <p>
            We count searches and other actions per account and per internet address. The address is stored in a scrambled form, and the counts are deleted about a day after they end.
          </p>
          <h2 className="mt-4 text-xl font-bold">In your browser</h2>
          <p>Your browser remembers your settings, your last searches and your sign-in. Signing out removes the sign-in. It ends by itself after 60 days.</p>
          <h2 className="mt-4 text-xl font-bold">Who else is involved</h2>
          <p>
            GitHub hosts the pages and Convex the database, and both see your internet address when you visit. Google&apos;s code only loads when you open the sign-in window. Pictures of figures may load from the shops&apos; and other sites&apos; servers. We don&apos;t sell your data or share it with anyone else.
          </p>
          <h2 className="mt-4 text-xl font-bold">Delete your data</h2>
          <p>
            Write to the contact address that Google shows when you sign in, or open an issue on <a className="underline" href="https://github.com/MisterFunable/buyfinder/issues">GitHub</a>. Issues are public, so don&apos;t put personal details there.
          </p>
        </div>
      </div>
    </>
  )
}
