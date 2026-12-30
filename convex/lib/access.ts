import { ConvexError, v } from 'convex/values'
import type { Doc } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { ONE_DAY } from '../../data/limits'

// Every public function that changes something takes this and asks who is calling here.
export const session = v.optional(v.string())

export const SESSION_LENGTH = ONE_DAY * 60

export type Actor = { user: Doc<'users'> | null, isAdmin: boolean }

export async function hash (text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))

  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

// For a copy that runs on your own computer, where nobody else can call it. A cloud deployment
// always has a region, so there this setting does nothing.
async function isOpenLocalCopy (ctx: QueryCtx) {
  return process.env.LOCAL_OPEN_ACCESS === 'true' && (await ctx.meta.getDeploymentMetadata()).region === null
}

export async function getActor (ctx: QueryCtx, token?: string): Promise<Actor | null> {
  if (await isOpenLocalCopy(ctx)) return { user: null, isAdmin: true }
  if (!token) return null

  const tokenHash = await hash(token)
  const row = await ctx.db.query('sessions').withIndex('by_token', q => q.eq('tokenHash', tokenHash)).unique()

  if (!row || row.expiresAt < Date.now()) return null

  const user = await ctx.db.get(row.userId)

  return user && !user.isBlocked ? { user, isAdmin: user.isAdmin } : null
}

export async function requireActor (ctx: QueryCtx, token?: string) {
  const actor = await getActor(ctx, token)

  if (!actor) throw new ConvexError('Sign in first.')

  return actor
}

export const canEdit = (actor: Actor | null, figure: Doc<'figures'>) => {
  return !!actor && (actor.isAdmin || (!!actor.user && figure.addedBy === actor.user._id))
}

// Adds to a counter that starts again after `period`, and refuses to go over `max`.
// Refusing throws, which also undoes everything else the call did.
export async function spend (ctx: MutationCtx, key: string, amount: number, max: number, message: string, period = ONE_DAY) {
  const now = Date.now()
  const row = await ctx.db.query('counters').withIndex('by_key', q => q.eq('key', key)).unique()
  const used = row && row.endsAt > now ? row.count : 0

  if (used + amount > max) throw new ConvexError(message)

  if (row) {
    await ctx.db.patch(row._id, used ? { count: used + amount } : { count: amount, endsAt: now + period })
  } else {
    await ctx.db.insert('counters', { key, count: amount, endsAt: now + period })
  }
}

export async function used (ctx: QueryCtx, key: string) {
  const row = await ctx.db.query('counters').withIndex('by_key', q => q.eq('key', key)).unique()

  return row && row.endsAt > Date.now() ? row.count : 0
}

// The Google id, so that a new account for the same person keeps the same counter
export const personKey = (user: Doc<'users'>, what: string) => `${what}:person:${user.googleId}`

// An IPv6 connection gets billions of addresses, so only the part that names the network counts.
// The address is stored scrambled, because it is personal data.
export async function addressKey (ctx: MutationCtx, what: string) {
  const { ip } = await ctx.meta.getRequestMetadata()

  if (!ip) return `${what}:address:unknown`

  let network = ip

  if (ip.includes(':') && !ip.includes('.')) {
    const [start, end = ''] = ip.split('::')
    const groups = start.split(':').filter(Boolean)
    const rest = end.split(':').filter(Boolean)
    const full = ip.includes('::') ? [...groups, ...Array(8 - groups.length - rest.length).fill('0'), ...rest] : groups

    network = full.slice(0, 4).map(group => parseInt(group, 16).toString(16)).join(':')
  }

  return `${what}:address:${await hash(`${process.env.CRAWLER_SECRET} ${network}`)}`
}
