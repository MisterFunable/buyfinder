# buyfinder on Convex

Compares prices of anime figures across shops. This is a rework of [Alheak/buyfinder](https://github.com/Alheak/buyfinder) that runs on [Convex](https://convex.dev) instead of MongoDB, Redis and ElasticSearch, with a crawler that runs on your own computer.

Nothing is crawled on a schedule. A shop is only visited when someone presses Search or Refresh on a figure, and only while the crawler is running.

## Set it up

You need Node.js 20.6 or later. Importing from MyFigureCollection also needs Google Chrome.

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
   npm run crawler
   ```

Paste a barcode (JAN) or a MyFigureCollection link in the search bar, or add a figure by hand, then press Search on its page. Without the crawler, searches wait in the queue until you start it. Run one crawler at a time.

On 2026-12-29 MyFigureCollection refused the import (HTTP 403), so expect to add figures by hand. Fill in the Japanese names too, because Good Smile Shop (Japan) needs them.

`env.example` lists every setting, including the optional Cloudinary one.

## Shops

The ten enabled shops are in `data/enabledShops.ts`. They were picked because their settings need no browser or proxy. `data/shops.ts` still has the settings of all the original shops, but many of the others block bots or need a browser, which this crawler doesn't have.

On the same date Hobby Genki and Figuya blocked the crawler, and Kappa Hobby, Akiba Hobby and Achoon-ya had no match for the test figures.

When a shop changes its pages, its search fails or finds nothing. Update its selectors in `data/shops.ts`.

## What was left out

Accounts, watches and their emails, premium subscriptions, the admin pages, proxies and the Cloudflare browser. The `master` branch has the original code.

**There is no login.** Anyone who can reach the site can add figures, start searches and hide results. Add accounts or a rate limit before making it public. Only the crawler, with its secret, can write prices.

## Checks

```sh
npm test
npm run typecheck
npm run lint
```
