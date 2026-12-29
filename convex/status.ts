import { query } from './_generated/server'

export const rates = query({
  args: {},
  handler: async ctx => (await ctx.db.query('rates').first())?.perJpy ?? null
})

export const crawlerLastSeen = query({
  args: {},
  handler: async ctx => (await ctx.db.query('crawler').first())?.lastSeen ?? null
})
