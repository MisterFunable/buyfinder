import { ConvexError, v } from 'convex/values'
import { mutation, query, MutationCtx } from './_generated/server'
import type { Doc } from './_generated/dataModel'
import { planCloudCheck, updatePriceData } from './crawler'
import { cloudBudget, cloudChecksPerDay } from './lib/cloud'
import { ENABLED_SHOPS, SHOPIFY_SHOPS } from '../data/enabledShops'
import { DAILY, DAILY_PER_ADDRESS, DAILY_PER_SITE, MAX_QUEUE, SHOPIFY_SPACING, SPACING, canCheckAgain } from '../data/limits'
import { addressKey, canEdit, personKey, requireActor, session, spend, used } from './lib/access'

export const forFigure = query({
  args: { figureId: v.id('figures') },
  handler: async (ctx, { figureId }) => {
    const listings = await ctx.db.query('listings').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()
    const jobs = await ctx.db.query('jobs').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()

    return {
      listings: listings.filter(listing => listing.isActive && !listing.isWrong),
      shops: jobs.flatMap(({ shop, status, error, requestedAt, lastSuccess, inCloud, retryAt }) => shop ? [{ shop, status, error, requestedAt, lastSuccess, inCloud: !!inCloud, retryAt }] : [])
    }
  }
})

// Queues one search per shop. Nothing is crawled unless this is called.
export const requestSearch = mutation({
  args: { session, figureId: v.id('figures'), shops: v.array(v.string()) },
  handler: async (ctx, { session, figureId, shops }) => {
    const { user, isAdmin } = await requireActor(ctx, session)

    if (!await ctx.db.get(figureId)) return 0

    const now = Date.now()
    const wanted = ENABLED_SHOPS.filter(shop => shops.includes(shop))
    const jobs = await ctx.db.query('jobs').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()
    const due = wanted.flatMap(shop => {
      const job = jobs.find(job => job.shop === shop)

      return !job || canCheckAgain(job, isAdmin, now) ? [{ shop, job }] : []
    })

    if (!due.length) return 0

    if (user && !isAdmin) {
      const left = DAILY.shopChecks - await used(ctx, personKey(user, 'shopChecks'))

      await spend(ctx, personKey(user, 'shopChecks'), due.length, DAILY.shopChecks, left > 0 ? `You have ${left} shop checks left today. Select fewer shops, or come back tomorrow.` : 'You\'ve used your shop checks for today. Come back tomorrow.')
      await spend(ctx, await addressKey(ctx, 'shopChecks'), due.length, DAILY_PER_ADDRESS.shopChecks, 'Your network has used its shop checks for today. Come back tomorrow.')
      await spend(ctx, 'shopChecks:site', due.length, DAILY_PER_SITE.shopChecks, 'The site has used its shop checks for today. Come back tomorrow.')
    }

    const inCloud = await cloudChecksPerDay(ctx) > 0
    const { left, resetsAt } = await cloudBudget(ctx)
    const today = inCloud ? due.slice(0, left) : []
    const later = due.slice(today.length)
    // Its own row may still be among the waiting ones, which only makes the count a little stricter
    const waiting = later.length ? (await ctx.db.query('jobs').withIndex('by_status', q => q.eq('inCloud', inCloud || undefined).eq('status', 'queued')).take(MAX_QUEUE)).length : 0

    if (waiting + later.length > MAX_QUEUE && !isAdmin) throw new ConvexError('Too many searches are waiting. Try again later.')
    if (today.length) await spend(ctx, 'cloud', today.length, Infinity, '')

    const shopify = due.map(({ shop }) => shop).filter(shop => SHOPIFY_SHOPS.includes(shop))

    for (const [index, { shop, job }] of due.entries()) {
      const data = { status: 'queued' as const, error: undefined, requestedAt: now, inCloud: undefined, retries: undefined, retryAt: undefined }
      const jobId = job?._id ?? await ctx.db.insert('jobs', { type: 'shop', figureId, shop, ...data })

      if (job) await ctx.db.patch(jobId, data)
      if (inCloud) await planCloudCheck(ctx, jobId, index < today.length ? undefined : resetsAt + (waiting + index - today.length) * SPACING, Math.max(0, shopify.indexOf(shop)) * SHOPIFY_SPACING)
    }

    return due.length
  }
})

// Hides a wrong result, now and in later searches, or brings it back
export const markWrong = mutation({
  args: { session, listingId: v.id('listings'), isWrong: v.optional(v.boolean()) },
  handler: async (ctx, { session, listingId, isWrong = true }) => {
    const actor = await requireActor(ctx, session)
    const listing = await ctx.db.get(listingId)

    if (!listing) return

    // It changes the page for everyone, so it isn't open to every member
    const figure = await ctx.db.get(listing.figureId)

    if (!figure || !canEdit(actor, figure)) throw new ConvexError('Only the person who added this figure can hide its results.')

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
