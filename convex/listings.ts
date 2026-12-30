import { ConvexError, v } from 'convex/values'
import { mutation, query, MutationCtx } from './_generated/server'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import { updatePriceData } from './crawler'
import { ENABLED_SHOPS, HARD_SHOPS } from '../data/enabledShops'
import { CLOUD_CHECKS_PER_DAY, CLOUD_TIMEOUT, DAILY, DAILY_PER_ADDRESS, DAILY_PER_SITE, MAX_QUEUE, canCheckAgain } from '../data/limits'
import { addressKey, canEdit, personKey, requireActor, session, spend, used } from './lib/access'

export const forFigure = query({
  args: { figureId: v.id('figures') },
  handler: async (ctx, { figureId }) => {
    const listings = await ctx.db.query('listings').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()
    const jobs = await ctx.db.query('jobs').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()

    return {
      listings: listings.filter(listing => listing.isActive && !listing.isWrong),
      shops: jobs.flatMap(({ shop, status, error, requestedAt, lastSuccess, inCloud }) => shop ? [{ shop, status, error, requestedAt, lastSuccess, inCloud: !!inCloud }] : [])
    }
  }
})

// A copy on your own computer has no cloud, so there the crawler does everything
async function cloudChecksPerDay (ctx: MutationCtx) {
  const setting = process.env.CLOUD_CHECKS_PER_DAY

  if (setting) return Number(setting) || 0

  return (await ctx.meta.getDeploymentMetadata()).region === null ? 0 : CLOUD_CHECKS_PER_DAY
}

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

    // Easy shops go to the cloud until its checks for the day are used up. The rest wait for the owner's computer.
    const cloudLeft = Math.max(0, await cloudChecksPerDay(ctx) - await used(ctx, 'cloud'))
    const inCloud = due.filter(({ shop }) => !HARD_SHOPS.includes(shop)).slice(0, cloudLeft)

    if (inCloud.length) await spend(ctx, 'cloud', inCloud.length, Infinity, '')

    const waitingLonger = due.length - inCloud.length

    if (waitingLonger && !isAdmin) {
      const waiting = await ctx.db.query('jobs').withIndex('by_status', q => q.eq('inCloud', undefined).eq('status', 'queued')).take(MAX_QUEUE)

      if (waiting.length + waitingLonger > MAX_QUEUE) throw new ConvexError('Too many searches are waiting. Try again later.')
    }

    const cloudJobs: Id<'jobs'>[] = []

    for (const entry of due) {
      const { shop, job } = entry
      const data = { status: 'queued' as const, error: undefined, requestedAt: now, inCloud: inCloud.includes(entry) || undefined }
      const jobId = job?._id ?? await ctx.db.insert('jobs', { type: 'shop', figureId, shop, ...data })

      if (job) await ctx.db.patch(jobId, data)
      if (!data.inCloud) continue

      cloudJobs.push(jobId)
      await ctx.scheduler.runAfter(0, internal.cloud.check, { jobId })
    }

    if (cloudJobs.length) await ctx.scheduler.runAfter(CLOUD_TIMEOUT, internal.crawler.giveToOwner, { jobIds: cloudJobs, requestedAt: now })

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
