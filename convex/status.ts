import { query } from './_generated/server'

export const rates = query({
  args: {},
  handler: async ctx => (await ctx.db.query('rates').first())?.perJpy ?? null
})

// Something waits for the crawler on the owner's computer
export const isWaitingForCrawler = query({
  args: {},
  handler: async ctx => !!await ctx.db.query('jobs').withIndex('by_status', q => q.eq('inCloud', undefined).eq('status', 'queued')).first()
})

export const crawlerLastSeen = query({
  args: {},
  handler: async ctx => (await ctx.db.query('crawler').first())?.lastSeen ?? null
})
