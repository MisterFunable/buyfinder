'use node'

import { v } from 'convex/values'
import { internalAction } from './_generated/server'
import { internal } from './_generated/api'
import { searchShop } from '../crawler/shopSearch'
import { ShopError, UNAVAILABLE, detailOf } from '../crawler/shopError'
import { fetchRates } from '../crawler/rates'

// One shop, for one figure
export const check = internalAction({
  args: { jobId: v.id('jobs'), run: v.number() },
  handler: async (ctx, { jobId, run }) => {
    const job = await ctx.runMutation(internal.crawler.startCloudJob, { jobId, run })

    if (job?.type !== 'shop') return

    try {
      const listings = await searchShop(job.figure, job.shop, job.perJpy)

      await ctx.runMutation(internal.crawler.finishCloudJob, { jobId, run, listings })
    } catch (error) {
      const known = error instanceof ShopError ? error : null

      console.warn(`${job.shop}: ${detailOf(error)}`)
      await ctx.runMutation(internal.crawler.failCloudJob, { jobId, run, error: known?.message ?? UNAVAILABLE, mayRetry: !!known?.mayRetry })
    }
  }
})

export const updateRates = internalAction({
  args: {},
  handler: async ctx => {
    await ctx.runMutation(internal.crawler.setCloudRates, { perJpy: await fetchRates() })
  }
})
