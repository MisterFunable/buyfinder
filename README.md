# buyfinder

Compares prices of anime figures across shops. This is a rework of [Alheak/buyfinder](https://github.com/Alheak/buyfinder). It runs on [Convex](https://convex.dev) instead of MongoDB, Redis and ElasticSearch, and the site itself is plain files that any static host can serve.

Nothing is crawled on a schedule. A shop is only visited when someone who signed in presses Search or Refresh on a figure. The checks run in the cloud, for anyone who is signed in. If a shop is busy, it's asked again after a while, up to three times. When the daily cap is used up, the rest runs by itself the next day. A copy on your own computer uses the crawler instead.

## Set it up

You need Node.js 22.12 or later. Importing from MyFigureCollection also needs Google Chrome.

1. Install and create a Convex database on your computer. It needs no Convex account and uses no quota:

   ```sh
   npm install
   CONVEX_AGENT_MODE=anonymous npx convex dev --once
   ```

   To use Convex's cloud instead, run `npx convex dev --once` and leave out `CONVEX_AGENT_MODE=anonymous` in the steps below too. Either way the command writes `.env.local`.

2. Pick any long random text as the crawler's secret and add it to `.env.local`:

   ```
   CRAWLER_SECRET=your-random-text
   ```

3. Start the site and leave it running. It opens on http://localhost:3000.

   ```sh
   CONVEX_AGENT_MODE=anonymous npm run dev
   ```

4. In a second terminal, give Convex the same secret (once), then start the crawler:

   ```sh
   CONVEX_AGENT_MODE=anonymous npx convex env set CRAWLER_SECRET your-random-text
   CONVEX_AGENT_MODE=anonymous npx convex env set LOCAL_OPEN_ACCESS true
   CONVEX_AGENT_MODE=anonymous npx convex env set CLOUD_CHECKS_PER_DAY 0
   npm run crawler
   ```

   `LOCAL_OPEN_ACCESS` lets you use your own copy without signing in. It does nothing on Convex's cloud. With `CLOUD_CHECKS_PER_DAY` at 0, every search goes to the crawler.

Paste a barcode (JAN) or a MyFigureCollection link in the search bar, or add a figure by hand, then press Search on its page. Without the crawler, searches wait in the queue until you start it. Run one crawler at a time.

On 2026-12-29 MyFigureCollection refused the import (HTTP 403), so expect to add figures by hand. Fill in the Japanese names too, because Good Smile Shop (Japan) needs them.

`env.example` lists every setting, including the optional Cloudinary one.

## Shops

The enabled shops are in `data/enabledShops.ts`. They were picked because their settings need no browser or proxy. Before you add one, read its `robots.txt`: only shops that don't forbid the search we use belong there. Our requests carry the name Buyfinder and a link to the site. `data/shops.ts` still has the settings of all the original shops, but many of the others block bots or need a browser, which this crawler doesn't have.

Hobby Genki and Figuya are switched off, because they refuse our requests and their `robots.txt` forbids the search. Nin-Nin-Game's forbids it too. On 2026-12-29 Kappa Hobby, Akiba Hobby and Achoon-ya had no match for the test figures.

When a shop changes its pages, its search fails or finds nothing. Update its selectors in `data/shops.ts`.

## Put it online

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create an OAuth client of the type "Web application". Add the site's address and `http://localhost:3000` as authorized JavaScript origins. It needs no redirect address, and the client secret isn't used.

2. Create the production database and its settings:

   ```sh
   npx convex deploy
   npx convex env set CRAWLER_SECRET your-random-text --prod
   npx convex env set GOOGLE_CLIENT_ID your-client-id --prod
   npx convex env set ADMIN_EMAILS you@example.com --prod
   npx convex run cloud:updateRates --prod
   ```

   Admins have no personal limits, and can edit and delete every figure. Separate several addresses with commas.

3. In the Convex dashboard, set usage limits on the deployment, so that it switches itself off before it costs too much.

4. In `.github/workflows/pages.yml`, fill in your own repository, Convex address and client id. None of them is a secret. In the repository's settings, choose "GitHub Actions" as the source under Pages. Every push to `master` then publishes the site. Fill in the custom domain on the same Pages screen before you create its DNS record.

Run `npx convex deploy` again whenever something in `convex`, `crawler` or `data` changes.

## Accounts and limits

Anyone can look at figures and prices. Adding, searching and editing need a Google account. The site keeps a first name and Google's id number, not the email address.

`data/limits.ts` has the limits per person, per internet address and for the whole site. The cloud's daily cap can change without a release:

```sh
npx convex env set CLOUD_CHECKS_PER_DAY 100 --prod
```

People can change the figures they added. Only admins can change or delete the rest. To block someone, find their id in the `users` table and run `npx convex run users:setBlocked '{"userId": "...", "isBlocked": true}' --prod`. After you take an address out of `ADMIN_EMAILS`, run `npx convex run users:signOutEverywhere '{"userId": "..."}' --prod` for that person, because the site only looks up who is an admin when someone signs in.

Google only gives sign-ins to the addresses you listed, so another website can't use this backend to search. Reading the public figures and prices isn't restricted that way, which is what the usage limits in step 3 are for.

## What was left out

Watches and their emails, premium subscriptions, proxies and the Cloudflare browser. The original repository has that code.

## Checks

```sh
npm test
npm run typecheck
npm run lint
```
