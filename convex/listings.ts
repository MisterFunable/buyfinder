import { v } from 'convex/values'
import { mutation, query } from './_generated/server'
import type { Doc } from './_generated/dataModel'
import { updatePriceData } from './crawler'
import { ENABLED_SHOPS } from '../data/enabledShops'

// A shop that was just checked isn't asked again before this delay
export const REFRESH_DELAY = 1000 * 60 * 10

export const forFigure = query({
  args: { figureId: v.id('figures') },
  handler: async (ctx, { figureId }) => {
    const listings = await ctx.db.query('listings').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()
    const jobs = await ctx.db.query('jobs').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()

    return {
      listings: listings.filter(listing => listing.isActive && !listing.isWrong),
      shops: jobs.flatMap(({ shop, status, error, lastSuccess }) => shop ? [{ shop, status, error, lastSuccess }] : [])
    }
  }
})

// Queues one search per shop. Nothing is crawled unless this is called.
export const requestSearch = mutation({
  args: { figureId: v.id('figures'), shops: v.array(v.string()) },
  handler: async (ctx, { figureId, shops }) => {
    if (!await ctx.db.get(figureId)) return 0

    const now = Date.now()
    let queued = 0

    for (const shop of new Set(shops)) {
      if (!ENABLED_SHOPS.includes(shop)) continue

      const job = await ctx.db.query('jobs').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId).eq('shop', shop)).first()

      if (!job) {
        await ctx.db.insert('jobs', { type: 'shop', status: 'queued', figureId, shop, requestedAt: now })
      } else if (
        job.status === 'failed' ||
        (job.status === 'done' && (job.lastSuccess || 0) + REFRESH_DELAY <= now)
      ) {
        await ctx.db.patch(job._id, { status: 'queued', error: undefined, requestedAt: now })
      } else continue

      queued++
    }

    return queued
  }
})

// Hides a wrong result, now and in later searches, or brings it back
export const markWrong = mutation({
  args: { listingId: v.id('listings'), isWrong: v.optional(v.boolean()) },
  handler: async (ctx, { listingId, isWrong = true }) => {
    const listing = await ctx.db.get(listingId)

    if (!listing) return

    await ctx.db.patch(listingId, { isWrong })
    await updatePriceData(ctx, listing.figureId)
  }
})

export const priceHistory = query({
  args: { figureId: v.id('figures') },
  handler: async (ctx, { figureId }) => {
    const prices = await ctx.db.query('prices').withIndex('by_figure', q => q.eq('figureId', figureId)).order('desc').take(500)
    const listings = new Map<string, Doc<'listings'> | null>()

    for (const listingId of new Set(prices.map(price => price.listingId))) listings.set(listingId, await ctx.db.get(listingId))

    return prices.reverse().flatMap(({ listingId, at, price, currency, condition }) => {
      const listing = listings.get(listingId)

      return listing && !listing.isWrong ? [{ listingId, at, price, currency, condition, until: listing.isActive ? null : listing.lastSeen }] : []
    })
  }
})
