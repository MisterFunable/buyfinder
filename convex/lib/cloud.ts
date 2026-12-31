import type { QueryCtx } from '../_generated/server'
import { CLOUD_CHECKS_PER_DAY, ONE_DAY } from '../../data/limits'

// A copy on your own computer has no cloud, so there the crawler does everything. 0 does the same.
export async function cloudChecksPerDay (ctx: QueryCtx) {
  const setting = process.env.CLOUD_CHECKS_PER_DAY

  if (setting) return Number(setting) || 0

  return (await ctx.meta.getDeploymentMetadata()).region === null ? 0 : CLOUD_CHECKS_PER_DAY
}

export async function cloudBudget (ctx: QueryCtx) {
  const row = await ctx.db.query('counters').withIndex('by_key', q => q.eq('key', 'cloud')).unique()
  const isCounting = !!row && row.endsAt > Date.now()

  return {
    left: Math.max(0, await cloudChecksPerDay(ctx) - (isCounting ? row.count : 0)),
    resetsAt: isCounting ? row.endsAt : Date.now() + ONE_DAY
  }
}
