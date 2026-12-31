import { v } from 'convex/values'
import { action, internalMutation, mutation, query, MutationCtx } from './_generated/server'
import type { Id } from './_generated/dataModel'
import { internal } from './_generated/api'
import { DAILY, DAILY_PER_ADDRESS, ONE_DAY, SIGN_INS_PER_HOUR } from '../data/limits'
import { SESSION_LENGTH, addressKey, getActor, hash, personKey, session, spend, used } from './lib/access'
import { verifyGoogleToken } from './lib/googleToken'

const MAX_SESSIONS = 10
const CLEANED_AT_ONCE = 500

type SignIn = { ok: true, session: string } | { ok: false, error: string }

export const signIn = action({
  args: { credential: v.string() },
  handler: async (ctx, { credential }): Promise<SignIn> => {
    await ctx.runMutation(internal.users.countSignIn)

    const result = await verifyGoogleToken(credential, process.env.GOOGLE_CLIENT_ID)

    if (!result.ok) return result

    return await ctx.runMutation(internal.users.startSession, result.identity)
  }
})

export const countSignIn = internalMutation({
  args: {},
  handler: async ctx => {
    await spend(ctx, await addressKey(ctx, 'signIns'), 1, SIGN_INS_PER_HOUR, 'Too many sign-ins from your network. Try again in an hour.', ONE_DAY / 24)
  }
})

// Internal, because it trusts what it's given. Only signIn calls it, after Google's signature was checked.
export const startSession = internalMutation({
  args: { sub: v.string(), email: v.string(), name: v.optional(v.string()) },
  handler: async (ctx, { sub, email, name }): Promise<SignIn> => {
    // The email address is only compared, never stored
    const isAdmin = (process.env.ADMIN_EMAILS || '').toLowerCase().split(',').map(admin => admin.trim()).includes(email)
    const known = await ctx.db.query('users').withIndex('by_googleId', q => q.eq('googleId', sub)).unique()

    if (known?.isBlocked) return { ok: false, error: 'This account can\'t sign in here.' }

    const data = { name: (name || 'You').slice(0, 60), isAdmin }

    if (known) {
      await ctx.db.patch(known._id, data)
    } else {
      await spend(ctx, await addressKey(ctx, 'accounts'), 1, DAILY_PER_ADDRESS.accounts, 'Too many new accounts from your network today.')
    }

    const userId = known?._id ?? await ctx.db.insert('users', { ...data, googleId: sub })
    const sessions = await ctx.db.query('sessions').withIndex('by_user', q => q.eq('userId', userId)).order('desc').collect()

    for (const old of sessions.slice(MAX_SESSIONS - 1)) await ctx.db.delete(old._id)

    // Shown once. Only its hash is stored, so reading the table doesn't let anyone in.
    const token = [...crypto.getRandomValues(new Uint8Array(32))].map(byte => byte.toString(16).padStart(2, '0')).join('')

    await ctx.db.insert('sessions', { userId, tokenHash: await hash(token), expiresAt: Date.now() + SESSION_LENGTH })

    return { ok: true, session: token }
  }
})

export const signOut = mutation({
  args: { session: v.string() },
  handler: async (ctx, args) => {
    const tokenHash = await hash(args.session)
    const row = await ctx.db.query('sessions').withIndex('by_token', q => q.eq('tokenHash', tokenHash)).unique()

    if (row) await ctx.db.delete(row._id)
  }
})

export const me = query({
  args: { session },
  handler: async (ctx, args) => {
    const actor = await getActor(ctx, args.session)

    if (!actor) return null

    return {
      name: actor.user?.name ?? null,
      isAdmin: actor.isAdmin,
      checksLeft: actor.isAdmin || !actor.user ? null : Math.max(0, DAILY.shopChecks - await used(ctx, personKey(actor.user, 'shopChecks')))
    }
  }
})

// For the owner, from a terminal: npx convex run users:setBlocked '{"userId": "...", "isBlocked": true}' --prod
export const setBlocked = internalMutation({
  args: { userId: v.id('users'), isBlocked: v.boolean() },
  handler: async (ctx, { userId, isBlocked }) => {
    await ctx.db.patch(userId, { isBlocked })
    if (isBlocked) await endSessions(ctx, userId)
  }
})

async function endSessions (ctx: MutationCtx, userId: Id<'users'>) {
  for (const row of await ctx.db.query('sessions').withIndex('by_user', q => q.eq('userId', userId)).collect()) await ctx.db.delete(row._id)
}

// Signs someone out on every device. Also makes a change of ADMIN_EMAILS count right away,
// because who is an admin is only looked up when signing in.
export const signOutEverywhere = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, { userId }) => await endSessions(ctx, userId)
})

export const cleanUp = internalMutation({
  args: {},
  handler: async ctx => {
    const now = Date.now()

    const sessions = await ctx.db.query('sessions').withIndex('by_expiry', q => q.lt('expiresAt', now)).take(CLEANED_AT_ONCE)
    const counters = await ctx.db.query('counters').withIndex('by_end', q => q.lt('endsAt', now)).take(CLEANED_AT_ONCE)

    for (const row of [...sessions, ...counters]) await ctx.db.delete(row._id)

    // The privacy page promises that they go, however many there are
    if (sessions.length === CLEANED_AT_ONCE || counters.length === CLEANED_AT_ONCE) await ctx.scheduler.runAfter(0, internal.users.cleanUp)
  }
})
