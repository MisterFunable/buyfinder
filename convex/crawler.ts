import { v } from 'convex/values'
import { mutation, query, MutationCtx } from './_generated/server'
import type { Doc, Id } from './_generated/dataModel'
import { figureInfos, parsedListing } from './schema'
import { saveFigure } from './figures'

const ONE_DAY = 1000 * 60 * 60 * 24

// Only the crawler knows this value, so nobody else can write listings or prices.
function checkSecret (secret: string) {
  if (!process.env.CRAWLER_SECRET) throw new Error('Set CRAWLER_SECRET on the Convex deployment.')
  if (secret !== process.env.CRAWLER_SECRET) throw new Error('Wrong CRAWLER_SECRET.')
}

const secret = v.string()

// The crawler subscribes to this and wakes up when a job arrives.
export const nextJob = query({
  args: { secret },
  handler: async (ctx, args) => {
    checkSecret(args.secret)

    return (await ctx.db.query('jobs').withIndex('by_status', q => q.eq('status', 'queued')).first())?._id ?? null
  }
})

export const heartbeat = mutation({
  args: { secret, starting: v.boolean() },
  handler: async (ctx, args) => {
    checkSecret(args.secret)

    const row = await ctx.db.query('crawler').first()

    if (row) {
      await ctx.db.patch(row._id, { lastSeen: Date.now() })
    } else {
      await ctx.db.insert('crawler', { lastSeen: Date.now() })
    }

    // Jobs that a crawler had started when it was closed. There is one crawler at a time.
    if (args.starting) {
      const interrupted = await ctx.db.query('jobs').withIndex('by_status', q => q.eq('status', 'running')).collect()

      for (const job of interrupted) await ctx.db.patch(job._id, { status: 'queued' })
    }

    return (await ctx.db.query('rates').first())?.updatedAt ?? 0
  }
})

export const setRates = mutation({
  args: { secret, perJpy: v.record(v.string(), v.number()) },
  handler: async (ctx, { secret, perJpy }) => {
    checkSecret(secret)

    const row = await ctx.db.query('rates').first()
    const data = { perJpy, updatedAt: Date.now() }

    if (row) {
      await ctx.db.patch(row._id, data)
    } else {
      await ctx.db.insert('rates', data)
    }
  }
})

export const claim = mutation({
  args: { secret },
  handler: async (ctx, args) => {
    checkSecret(args.secret)

    const job = await ctx.db.query('jobs').withIndex('by_status', q => q.eq('status', 'queued')).first()

    if (!job) return null

    await ctx.db.patch(job._id, { status: 'running' })

    if (job.type === 'figure') return { jobId: job._id, type: 'figure' as const, input: job.input! }

    const figure = await ctx.db.get(job.figureId!)

    if (!figure) {
      await ctx.db.delete(job._id)

      return { type: 'gone' as const }
    }

    const listings = await ctx.db.query('listings').withIndex('by_figure_and_shop', q => q.eq('figureId', figure._id).eq('shop', job.shop!)).collect()
    const similar = figure.char ? await ctx.db.query('figures').withIndex('by_char', q => q.eq('char', figure.char)).take(30) : []
    const rates = await ctx.db.query('rates').first()

    return {
      jobId: job._id,
      type: 'shop' as const,
      shop: job.shop!,
      figure: {
        ...infosOf(figure),
        _id: figure._id as string,
        averagePrice: figure.priceData?.averagePrice,
        wrongUrls: listings.filter(listing => listing.isWrong).map(listing => listing.url),
        similarFigures: similar.filter(other => other._id !== figure._id).map(infosOf)
      },
      perJpy: rates?.perJpy ?? null
    }
  }
})

function infosOf (figure: Doc<'figures'>) {
  const { _id, _creationTime, searchText, mfcId, priceData, ...infos } = figure

  return infos
}

export const fail = mutation({
  args: { secret, jobId: v.id('jobs'), error: v.string() },
  handler: async (ctx, { secret, jobId, error }) => {
    checkSecret(secret)

    if ((await ctx.db.get(jobId))?.status === 'running') await ctx.db.patch(jobId, { status: 'failed', error: error.slice(0, 300) })
  }
})

export const completeFigure = mutation({
  args: { secret, jobId: v.id('jobs'), figure: v.object(figureInfos) },
  handler: async (ctx, { secret, jobId, figure }) => {
    checkSecret(secret)

    if ((await ctx.db.get(jobId))?.status !== 'running') return

    await ctx.db.patch(jobId, { status: 'done', error: undefined, lastSuccess: Date.now(), figureId: await saveFigure(ctx, figure) })
  }
})

export const completeShop = mutation({
  args: { secret, jobId: v.id('jobs'), listings: v.array(v.object(parsedListing)) },
  handler: async (ctx, { secret, jobId, listings }) => {
    checkSecret(secret)

    const job = await ctx.db.get(jobId)

    if (!job || job.status !== 'running' || !job.figureId || !job.shop) return

    const { figureId, shop } = job
    const now = Date.now()
    const keyOf = (listing: { url: string, seller?: string, condition: string }) => `${listing.url} ${listing.seller || ''} ${listing.condition}`
    const existing = await ctx.db.query('listings').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId).eq('shop', shop)).collect()
    const seen = new Set<string>()

    for (const listing of listings) {
      const key = keyOf(listing)

      if (seen.has(key)) continue

      seen.add(key)

      const known = existing.find(other => keyOf(other) === key)
      const data = { ...listing, figureId, shop, isActive: true, lastSeen: now }
      const listingId = known?._id ?? await ctx.db.insert('listings', data)

      if (known) await ctx.db.patch(known._id, data)
      if (!listing.priceIsTBD) await recordPrice(ctx, { ...listing, figureId, shop, listingId, now })
    }

    // No longer for sale
    for (const listing of existing) {
      if (listing.isActive && !seen.has(keyOf(listing))) await ctx.db.patch(listing._id, { isActive: false })
    }

    await updatePriceData(ctx, figureId)
    await ctx.db.patch(jobId, { status: 'done', error: undefined, lastSuccess: now })
  }
})

async function recordPrice (ctx: MutationCtx, { figureId, listingId, shop, condition, price, currency, now }: {
  figureId: Id<'figures'>, listingId: Id<'listings'>, shop: string, condition: 'new' | 'used', price: number, currency: string, now: number
}) {
  const last = await ctx.db.query('prices').withIndex('by_listing', q => q.eq('listingId', listingId)).order('desc').first()

  if (last && last.price === price && last.currency === currency && last.at + ONE_DAY > now) return

  await ctx.db.insert('prices', { figureId, listingId, shop, condition, price, currency, at: now })
}

export async function updatePriceData (ctx: MutationCtx, figureId: Id<'figures'>) {
  const perJpy = (await ctx.db.query('rates').first())?.perJpy ?? { JPY: 1 }
  const listings = await ctx.db.query('listings').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()
  const prices = listings
    .filter(listing => listing.isActive && !listing.isWrong && !listing.priceIsTBD && perJpy[listing.currency])
    .map(listing => listing.price / perJpy[listing.currency])

  await ctx.db.patch(figureId, {
    priceData: prices.length ? {
      averagePrice: prices.reduce((sum, price) => sum + price, 0) / prices.length,
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices)
    } : undefined
  })
}
