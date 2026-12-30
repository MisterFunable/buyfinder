'use node'

import { v } from 'convex/values'
import { internalAction } from './_generated/server'
import { internal } from './_generated/api'
import { searchShop } from '../crawler/shopSearch'
import { fetchRates } from '../crawler/rates'

// One shop, for one figure. If the shop can't be read from here, the owner's computer tries it.
export const check = internalAction({
  args: { jobId: v.id('jobs') },
  handler: async (ctx, { jobId }) => {
    const job = await ctx.runMutation(internal.crawler.startCloudJob, { jobId })

    if (job?.type !== 'shop') return

    try {
      const listings = await searchShop(job.figure, job.shop, job.perJpy)

      await ctx.runMutation(internal.crawler.finishCloudJob, { jobId, listings })
    } catch (error) {
      console.warn(`${job.shop}: ${(error as Error).message}`)
      await ctx.runMutation(internal.crawler.giveToOwner, { jobIds: [jobId] })
    }
  }
})

export const updateRates = internalAction({
  args: {},
  handler: async ctx => {
    await ctx.runMutation(internal.crawler.setCloudRates, { perJpy: await fetchRates() })
  }
})
