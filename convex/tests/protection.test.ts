import { convexTest } from 'convex-test'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import schema from '../schema'
import { ENABLED_SHOPS } from '../../data/enabledShops'
import { isKnownImageHost } from '../../data/imageHosts'
import { BUSY, ShopError, UNAVAILABLE } from '../../crawler/shopError'
import { CLOUD_TIMEOUT, DAILY, DAILY_PER_ADDRESS, DAILY_PER_SITE, MAX_LISTINGS, MAX_PAGE, ONE_DAY, RECHECK, RETRY_AFTER, SHOPIFY_SPACING, SPACING, SIGN_INS_PER_HOUR } from '../../data/limits'
import { verifyGoogleToken } from '../lib/googleToken'

const search = vi.hoisted(() => vi.fn())

vi.mock('../../crawler/shopSearch', () => ({ searchShop: search }))
// A fixed list, so that switching a shop on or off doesn't change the sums below
vi.mock('../../data/enabledShops', () => ({
  ENABLED_SHOPS: ['solarisjapan', 'hobbygenki', 'ixudeviance', 'akibahobby', 'plazajapan', 'figuya', 'achoonya', 'kappahobby', 'goodsmileshop', 'goodsmileshopeu'],
  SHOPIFY_SHOPS: ['achoonya', 'kappahobby']
}))

// convex-test loads the functions through these
const modules = {
  '../_generated/api.js': () => import('../_generated/api'),
  '../cloud.ts': () => import('../cloud'),
  '../crawler.ts': () => import('../crawler'),
  '../figures.ts': () => import('../figures'),
  '../listings.ts': () => import('../listings'),
  '../status.ts': () => import('../status'),
  '../users.ts': () => import('../users')
}
const CLIENT_ID = '1234.apps.googleusercontent.com'
const SECRET = 'crawler-secret'

type Backend = ReturnType<typeof convexTest>

let t: Backend

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubEnv('CRAWLER_SECRET', SECRET)
  vi.stubEnv('ADMIN_EMAILS', 'owner@example.com')
  vi.stubEnv('GOOGLE_CLIENT_ID', CLIENT_ID)
  vi.stubEnv('CLOUD_CHECKS_PER_DAY', '0')
  search.mockReset().mockResolvedValue([])
  t = convexTest(schema, modules)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

async function signIn (sub: string, email = `${sub}@example.com`) {
  const result = await t.mutation(internal.users.startSession, { sub, email, name: sub })

  if (!result.ok) throw new Error(result.error)

  return result.session
}

const addFigure = (session: string, name = 'Miku') => t.mutation(api.figures.add, { session, name })
const ask = (session: string | undefined, figureId: Id<'figures'>, shops = ENABLED_SHOPS) => t.mutation(api.listings.requestSearch, { session, figureId, shops })
// What the cloud does right away, before its deadline
async function runCloud () {
  vi.advanceTimersByTime(SHOPIFY_SPACING + 1)
  await t.finishInProgressScheduledFunctions()
}

const jobs = () => t.run(ctx => ctx.db.query('jobs').collect())
const clearCounters = (part: string) => t.run(async ctx => {
  for (const row of await ctx.db.query('counters').collect()) if (row.key.includes(part)) await ctx.db.delete(row._id)
})

describe('the search box', () => {
  it('only lists figures that have every word', async () => {
    const session = await signIn('owner')

    await addFigure(session, 'figma Hatsune Miku')
    await addFigure(session, 'figma Pokémon Trainer')

    const names = async (text: string) => (await t.query(api.figures.search, { text })).map(figure => figure.name)

    expect(await names('figma')).toHaveLength(2)
    expect(await names('miku FIGMA')).toEqual(['figma Hatsune Miku'])
    expect(await names('figma Miku NT')).toEqual([])
    expect(await names('figma pokemon')).toEqual(['figma Pokémon Trainer'])
  })
})

describe('without signing in', () => {
  it('refuses every change', async () => {
    const owner = await signIn('owner')
    const figureId = await addFigure(owner)
    const listingId = await t.run(ctx => ctx.db.insert('listings', {
      figureId, shop: 'plazajapan', title: 'x', price: 1, currency: 'JPY', url: 'https://x', condition: 'new', isDomesticShippingOnly: false, isActive: true, lastSeen: 0
    }))

    for (const session of [undefined, '', 'made-up']) {
      await expect(t.mutation(api.figures.add, { session, name: 'x' })).rejects.toThrow('Sign in')
      await expect(t.mutation(api.figures.update, { session, figureId, name: 'x' })).rejects.toThrow('Sign in')
      await expect(t.mutation(api.figures.remove, { session, figureId })).rejects.toThrow('Sign in')
      await expect(ask(session, figureId)).rejects.toThrow('Sign in')
      await expect(t.mutation(api.listings.markWrong, { session, listingId })).rejects.toThrow('Sign in')
      expect(await t.mutation(api.figures.find, { session, input: '4580590123456' })).toEqual({ figureId: null, jobId: null, needsSignIn: true })
      expect(await t.query(api.users.me, { session })).toBeNull()
    }

    expect(await jobs()).toEqual([])
  })

  it('refuses the crawler functions without the secret', async () => {
    await expect(t.query(api.crawler.nextJob, { secret: 'guess' })).rejects.toThrow('CRAWLER_SECRET')
    await expect(t.mutation(api.crawler.claim, { secret: '' })).rejects.toThrow('CRAWLER_SECRET')
  })

  it('caps the page size and never says who added a figure', async () => {
    const owner = await signIn('admin', 'owner@example.com')

    for (let i = 0; i < MAX_PAGE + 5; i++) await addFigure(owner, `Figure ${i}`)

    const { page } = await t.query(api.figures.list, { paginationOpts: { numItems: 100000, cursor: null } })

    expect(page).toHaveLength(MAX_PAGE)
    expect(page.some(figure => 'addedBy' in figure)).toBe(false)
    expect(await t.query(api.figures.get, { id: page[0]._id })).not.toHaveProperty('addedBy')
    expect((await t.query(api.figures.search, { text: 'Figure' })).some(figure => 'addedBy' in figure)).toBe(false)
  })
})

describe('sessions', () => {
  it('end when signing out, when they expire and when the person is blocked', async () => {
    const first = await signIn('a')
    const second = await signIn('a')

    await t.mutation(api.users.signOut, { session: first })
    expect(await t.query(api.users.me, { session: first })).toBeNull()
    expect(await t.query(api.users.me, { session: second })).toMatchObject({ name: 'a', isAdmin: false })

    const userId = await t.run(async ctx => (await ctx.db.query('users').first())!._id)

    await t.mutation(internal.users.setBlocked, { userId, isBlocked: true })
    expect(await t.query(api.users.me, { session: second })).toBeNull()
    await expect(signIn('a')).rejects.toThrow('can\'t sign in')

    const other = await signIn('b')

    vi.advanceTimersByTime(ONE_DAY * 61)
    expect(await t.query(api.users.me, { session: other })).toBeNull()
  })

  it('stores neither the session nor the email address', async () => {
    const session = await signIn('a', 'private@example.com')
    const stored = await t.run(async ctx => JSON.stringify([await ctx.db.query('users').collect(), await ctx.db.query('sessions').collect()]))

    expect(stored).not.toContain(session)
    expect(stored).not.toContain('private@example.com')
  })

  it('only makes the listed address an admin', async () => {
    expect(await t.query(api.users.me, { session: await signIn('a', 'owner@example.com') })).toMatchObject({ isAdmin: true })
    expect(await t.query(api.users.me, { session: await signIn('b', 'notowner@example.com') })).toMatchObject({ isAdmin: false })

    vi.stubEnv('ADMIN_EMAILS', '')
    expect(await t.query(api.users.me, { session: await signIn('a', 'owner@example.com') })).toMatchObject({ isAdmin: false })
  })

  it('limits sign-ins and new accounts per network', async () => {
    for (let i = 0; i < SIGN_INS_PER_HOUR; i++) await t.mutation(internal.users.countSignIn)

    await expect(t.mutation(internal.users.countSignIn)).rejects.toThrow('Too many sign-ins')

    for (let i = 0; i < DAILY_PER_ADDRESS.accounts; i++) await signIn(`person${i}`)

    await expect(signIn('one more')).rejects.toThrow('Too many new accounts')
    await signIn('person0')
  })
})

describe('members', () => {
  it('can only change their own figures', async () => {
    const [a, b, admin] = [await signIn('a'), await signIn('b'), await signIn('admin', 'owner@example.com')]
    const figureId = await addFigure(a)

    await expect(t.mutation(api.figures.update, { session: b, figureId, name: 'spam' })).rejects.toThrow('Only the person who added')
    await expect(t.mutation(api.figures.remove, { session: a, figureId })).rejects.toThrow('Only an admin')
    await t.mutation(api.figures.update, { session: a, figureId, name: 'Miku 2' })
    expect(await t.query(api.figures.mayEdit, { session: a, id: figureId })).toBe(true)
    expect(await t.query(api.figures.mayEdit, { session: b, id: figureId })).toBe(false)
    await t.mutation(api.figures.remove, { session: admin, figureId })
    expect(await t.query(api.figures.get, { id: figureId })).toBeNull()
  })

  it('can only hide results of their own figures', async () => {
    const [a, b] = [await signIn('a'), await signIn('b')]
    const figureId = await addFigure(a)
    const listingId = await t.run(ctx => ctx.db.insert('listings', {
      figureId, shop: 'plazajapan', title: 'x', price: 1, currency: 'JPY', url: 'https://x', condition: 'new', isDomesticShippingOnly: false, isActive: true, lastSeen: 0
    }))

    await expect(t.mutation(api.listings.markWrong, { session: b, listingId })).rejects.toThrow('Only the person who added')
    await t.mutation(api.listings.markWrong, { session: a, listingId })
  })

  it('can\'t send huge texts or pictures from unknown sites', async () => {
    const session = await signIn('a')

    await expect(addFigure(session, 'x'.repeat(201))).rejects.toThrow('too long')
    await expect(t.mutation(api.figures.add, { session, name: 'x', jp: { char: 'x'.repeat(201) }, char: 'x' })).rejects.toThrow('too long')
    await expect(t.mutation(api.figures.add, { session, name: 'x', image: 'https://evil.example/a.jpg' })).rejects.toThrow('MyFigureCollection')
    expect(isKnownImageHost('https://static.myfigurecollection.net/a.jpg')).toBe(true)
    expect(isKnownImageHost('https://myfigurecollection.net.evil.example/a.jpg')).toBe(false)
    expect(isKnownImageHost('https://evilmyfigurecollection.net/a.jpg')).toBe(false)
    expect(isKnownImageHost('https://myfigurecollection.net@evil.example/a.jpg')).toBe(false)
    expect(isKnownImageHost('http://myfigurecollection.net/a.jpg')).toBe(false)
  })

  it('can add a limited number of figures a day, even with a new account on the same network', async () => {
    const session = await signIn('a')

    for (let i = 0; i < DAILY.figures; i++) await addFigure(session, `Figure ${i}`)

    await expect(addFigure(session)).rejects.toThrow('as many figures')

    for (const name of ['b', 'c']) {
      const other = await signIn(name)

      for (let i = 0; i < DAILY.figures && name === 'b'; i++) await addFigure(other)
      if (name === 'c') for (let i = 0; i < DAILY_PER_ADDRESS.figures - DAILY.figures * 2; i++) await addFigure(other)
      if (name === 'c') await expect(addFigure(other)).rejects.toThrow('Your network')
    }

    vi.advanceTimersByTime(ONE_DAY + 1)
    await addFigure(session)
  })
})

describe('search limits', () => {
  it('stop a person, a network and then the whole site', async () => {
    const admin = await signIn('admin', 'owner@example.com')
    const figures: Id<'figures'>[] = []

    for (let i = 0; i < 80; i++) figures.push(await addFigure(admin, `Figure ${i}`))

    let next = 0
    const askNew = (session: string) => ask(session, figures[next++])
    const perPerson = DAILY.shopChecks / ENABLED_SHOPS.length
    const a = await signIn('a')

    for (let i = 0; i < perPerson; i++) expect(await askNew(a)).toBe(ENABLED_SHOPS.length)

    await expect(askNew(a)).rejects.toThrow('used your shop checks')
    expect(await t.query(api.users.me, { session: a })).toMatchObject({ checksLeft: 0 })
    // A refused request leaves nothing behind
    expect(await jobs()).toHaveLength(DAILY.shopChecks)

    // Signing in again doesn't start the count again
    await expect(askNew(await signIn('a'))).rejects.toThrow('used your shop checks')

    const b = await signIn('b')
    const c = await signIn('c')

    for (let i = 0; i < perPerson; i++) await askNew(b)
    for (let i = 0; i < (DAILY_PER_ADDRESS.shopChecks - DAILY.shopChecks * 2) / ENABLED_SHOPS.length; i++) await askNew(c)

    await expect(askNew(c)).rejects.toThrow('Your network')

    // As if from other networks, up to the limit of the site
    await t.run(async ctx => {
      const row = (await ctx.db.query('counters').collect()).find(row => row.key === 'shopChecks:site')!

      await ctx.db.patch(row._id, { count: DAILY_PER_SITE.shopChecks - 1 })
    })
    await clearCounters('shopChecks:address')
    await expect(askNew(c)).rejects.toThrow('The site has used')
  })

  it('don\'t ask the same shop again too soon, and ignore unknown shops', async () => {
    const a = await signIn('a')
    const figureId = await addFigure(a)

    expect(await ask(a, figureId, ['nope', 'plazajapan', 'plazajapan'])).toBe(1)
    expect(await ask(a, figureId, ['plazajapan'])).toBe(0)

    const job = await t.mutation(api.crawler.claim, { secret: SECRET })

    await t.mutation(api.crawler.completeShop, { secret: SECRET, jobId: (job as { jobId: Id<'jobs'> }).jobId, listings: [] })
    expect(await ask(a, figureId, ['plazajapan'])).toBe(0)
    vi.advanceTimersByTime(RECHECK.member + 1)
    expect(await ask(a, figureId, ['plazajapan'])).toBe(1)

    const again = await t.mutation(api.crawler.claim, { secret: SECRET })

    await t.mutation(api.crawler.fail, { secret: SECRET, jobId: (again as { jobId: Id<'jobs'> }).jobId, error: 'blocked' })
    expect(await ask(a, figureId, ['plazajapan'])).toBe(0)
    vi.advanceTimersByTime(RECHECK.memberAfterFailure + 1)
    expect(await ask(a, figureId, ['plazajapan'])).toBe(1)
  })
})

describe('checks in the cloud', () => {
  const listing = { title: 'Miku', price: 5000, currency: 'JPY', url: 'https://shop/1', condition: 'new' as const, isDomesticShippingOnly: false }
  const ALL = ENABLED_SHOPS.length

  // Lets that much time pass, and whatever was planned for it
  async function wait (time: number) {
    vi.advanceTimersByTime(time)
    await t.finishInProgressScheduledFunctions()
  }

  beforeEach(() => {
    vi.stubEnv('CLOUD_CHECKS_PER_DAY', '100')
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  it('do every shop for anyone who is signed in', async () => {
    search.mockResolvedValue([listing])

    const a = await signIn('a')
    const figureId = await addFigure(a)

    await ask(a, figureId)
    await runCloud()

    expect((await jobs()).every(job => job.status === 'done')).toBe(true)
    expect(search).toHaveBeenCalledTimes(ALL)
    expect((await t.query(api.listings.forFigure, { figureId })).listings).toHaveLength(ALL)
    expect(await t.query(api.status.isWaitingForCrawler, {})).toBe(false)
  })

  it('go on the next day once the cap is reached, and count for that day', async () => {
    vi.stubEnv('CLOUD_CHECKS_PER_DAY', String(ALL + 3))

    const [a, b] = [await signIn('a'), await signIn('b')]

    await ask(a, await addFigure(a))
    await ask(b, await addFigure(b))
    await runCloud()
    expect(search).toHaveBeenCalledTimes(ALL + 3)
    expect((await jobs()).filter(job => job.status === 'queued' && job.inCloud && job.retryAt! > Date.now())).toHaveLength(ALL - 3)

    await wait(ONE_DAY + SPACING * ALL * 3)
    expect(search).toHaveBeenCalledTimes(ALL * 2)
    expect((await jobs()).every(job => job.status === 'done')).toBe(true)
    expect(await t.run(async ctx => (await ctx.db.query('counters').collect()).find(row => row.key === 'cloud')?.count)).toBe(ALL - 3)
  })

  it('ask a busy shop again later, and give up in the end', async () => {
    search.mockRejectedValue(new ShopError(BUSY, 'HTTP 429', true))

    const a = await signIn('a')
    const figureId = await addFigure(a)

    await ask(a, figureId, ['plazajapan'])
    await runCloud()

    for (const [index, delay] of RETRY_AFTER.entries()) {
      expect(search).toHaveBeenCalledTimes(index + 1)
      expect(await jobs()).toMatchObject([{ status: 'queued', inCloud: true, retryAt: expect.any(Number) }])
      expect(await ask(a, figureId, ['plazajapan'])).toBe(0)
      await wait(delay + 1)
    }

    expect(search).toHaveBeenCalledTimes(RETRY_AFTER.length + 1)
    expect(await jobs()).toMatchObject([{ status: 'failed', error: BUSY }])
  })

  it('don\'t ask a shop again that refuses, and don\'t tell visitors the technical reason', async () => {
    const a = await signIn('a')

    for (const [error, name] of [[new ShopError(UNAVAILABLE, 'HTTP 403'), 'x'], [new TypeError('x is undefined'), 'y']] as const) {
      search.mockReset().mockRejectedValue(error)

      const figureId = await addFigure(a, name)

      await ask(a, figureId, ['plazajapan'])
      await runCloud()
      await wait(ONE_DAY)
      expect(search).toHaveBeenCalledTimes(1)
      expect((await t.query(api.listings.forFigure, { figureId })).shops).toMatchObject([{ status: 'failed', error: UNAVAILABLE }])
    }
  })

  it('plan a check again that never finished, and ignore its late answer', async () => {
    const a = await signIn('a')

    await ask(a, await addFigure(a), ['plazajapan'])

    const [{ _id: jobId, run }] = await jobs()

    await t.mutation(internal.crawler.startCloudJob, { jobId, run: run! })
    await t.mutation(internal.crawler.failCloudJob, { jobId, run: run! - 1, error: BUSY, mayRetry: true })
    expect((await jobs())[0]).toMatchObject({ status: 'running', run })

    vi.advanceTimersByTime(CLOUD_TIMEOUT - 1)
    await t.mutation(internal.crawler.failCloudJob, { jobId, run: run!, error: BUSY, mayRetry: true })
    await t.mutation(internal.crawler.finishCloudJob, { jobId, run: run!, listings: [listing] })
    expect((await jobs())[0]).toMatchObject({ status: 'queued', run: run! + 1 })
    expect(await t.run(ctx => ctx.db.query('listings').collect())).toEqual([])
  })

  it('leave unknown barcodes to the add form', async () => {
    expect(await t.mutation(api.figures.find, { session: await signIn('a'), input: '4580590123456' })).toEqual({ figureId: null, jobId: null, needsSignIn: false })
    expect(await jobs()).toEqual([])
  })

  it('leaves everything to the computer in a local copy, which can be open', async () => {
    vi.stubEnv('CLOUD_CHECKS_PER_DAY', '')
    vi.stubEnv('LOCAL_OPEN_ACCESS', 'true')

    const figureId = await t.mutation(api.figures.add, { name: 'Miku' })

    expect(await ask(undefined, figureId)).toBe(ENABLED_SHOPS.length)
    expect((await jobs()).every(job => !job.inCloud)).toBe(true)
  })
})

describe('robustness', () => {
  const listing = { title: 'Miku', price: 5000, currency: 'JPY', url: 'https://shop/1', condition: 'new' as const, isDomesticShippingOnly: false }

  beforeEach(() => vi.stubEnv('CLOUD_CHECKS_PER_DAY', '100'))

  it('keeps links that could run code, impossible prices and floods out of the results', async () => {
    search.mockResolvedValue([
      listing,
      { ...listing, url: 'javascript:alert("https://shop")' },
      { ...listing, url: 'data:text/html,http://x' },
      { ...listing, url: 'https://shop/2', price: Infinity },
      { ...listing, url: 'https://shop/3', price: -1 },
      ...Array.from({ length: 200 }, (_, i) => ({ ...listing, url: `https://shop/many/${i}`, title: 'x'.repeat(5000) }))
    ])

    const a = await signIn('a')
    const figureId = await addFigure(a)

    await ask(a, figureId, ['plazajapan'])
    await runCloud()

    const { listings } = await t.query(api.listings.forFigure, { figureId })

    expect(listings).toHaveLength(MAX_LISTINGS)
    expect(listings.every(({ url, price, title }) => url.startsWith('https://shop/') && price === 5000 && title.length <= 300)).toBe(true)
  })

  it('never asks a shop that was switched off while the search waited', async () => {
    const figureId = await addFigure(await signIn('a'))
    const jobId = await t.run(ctx => ctx.db.insert('jobs', { type: 'shop', status: 'queued', figureId, shop: 'off', requestedAt: 0, inCloud: true, run: 1 }))

    expect(await t.mutation(internal.crawler.startCloudJob, { jobId, run: 1 })).toEqual({ type: 'gone' })
    expect(await jobs()).toEqual([])
  })

  it('takes over searches that were left for a crawler', async () => {
    const a = await signIn('a')

    vi.stubEnv('CLOUD_CHECKS_PER_DAY', '0')
    await ask(a, await addFigure(a), ['plazajapan'])
    await t.mutation(internal.crawler.adoptWaiting)
    expect(await jobs()).toMatchObject([{ status: 'queued' }])
    expect((await jobs())[0].inCloud).toBeUndefined()

    vi.stubEnv('CLOUD_CHECKS_PER_DAY', '100')
    await t.mutation(internal.crawler.adoptWaiting)
    await runCloud()
    expect(await jobs()).toMatchObject([{ status: 'done', inCloud: true }])
  })

  it('doesn\'t let the end of a page get around its size', async () => {
    const owner = await signIn('admin', 'owner@example.com')

    for (let i = 0; i < 6; i++) await addFigure(owner, `Figure ${i}`)

    const { continueCursor: endCursor } = await t.query(api.figures.list, { paginationOpts: { numItems: 6, cursor: null } })
    const { page } = await t.query(api.figures.list, { paginationOpts: { numItems: 1, cursor: null, endCursor } })

    expect(page).toHaveLength(1)
  })

  it('deletes a figure with a long price history completely', async () => {
    const owner = await signIn('admin', 'owner@example.com')
    const figureId = await addFigure(owner)

    await t.run(async ctx => {
      const listingId = await ctx.db.insert('listings', { ...listing, figureId, shop: 'plazajapan', isActive: true, lastSeen: 0 })

      for (let i = 0; i < 1500; i++) await ctx.db.insert('prices', { figureId, listingId, shop: 'plazajapan', condition: 'new', price: i + 1, currency: 'JPY', at: i })
    })
    await t.mutation(api.figures.remove, { session: owner, figureId })
    await t.finishAllScheduledFunctions(vi.runAllTimers)
    expect(await t.run(ctx => ctx.db.query('prices').collect())).toEqual([])
  })

  it('removes every old counter, and signs someone out everywhere', async () => {
    const sessions = [await signIn('a'), await signIn('a')]

    await t.run(async ctx => { for (let i = 0; i < 1100; i++) await ctx.db.insert('counters', { key: `old${i}`, count: 1, endsAt: 1 }) })
    await t.mutation(internal.users.cleanUp)
    await t.finishAllScheduledFunctions(vi.runAllTimers)
    expect((await t.run(ctx => ctx.db.query('counters').collect())).filter(row => row.key.startsWith('old'))).toEqual([])

    const userId = await t.run(async ctx => (await ctx.db.query('users').first())!._id)

    await t.mutation(internal.users.signOutEverywhere, { userId })
    for (const session of sessions) expect(await t.query(api.users.me, { session })).toBeNull()
  })
})

describe('Google token', () => {
  const encode = (data: object | ArrayBuffer) => Buffer.from(data instanceof ArrayBuffer ? new Uint8Array(data) : JSON.stringify(data)).toString('base64url')
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
  let keys: CryptoKeyPair
  let fetchKeys: () => Promise<{ ok: boolean, json: () => Promise<unknown> }>

  beforeAll(async () => {
    keys = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']) as CryptoKeyPair

    const jwk = await crypto.subtle.exportKey('jwk', keys.publicKey)

    fetchKeys = async () => ({ ok: true, json: async () => ({ keys: [{ ...jwk, kid: 'k' }] }) })
  })

  async function token (claims: object = {}, header: object = {}, key = keys.privateKey) {
    const now = Math.floor(Date.now() / 1000)
    const text = `${encode({ alg: 'RS256', kid: 'k', ...header })}.${encode({
      iss: 'https://accounts.google.com', aud: CLIENT_ID, sub: '1', email: 'A@example.com', email_verified: true, given_name: 'A', iat: now, exp: now + 3600, ...claims
    })}`

    return `${text}.${encode(await crypto.subtle.sign(algorithm.name, key, new TextEncoder().encode(text)))}`
  }

  const check = async (value: string, clientId: string | undefined = CLIENT_ID) => await verifyGoogleToken(value, clientId, fetchKeys as never)

  it('accepts a real one', async () => {
    expect(await check(await token())).toEqual({ ok: true, identity: { sub: '1', email: 'a@example.com', name: 'A' } })
  })

  it('refuses anything else', async () => {
    const other = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']) as CryptoKeyPair
    const [head, , signature] = (await token()).split('.')
    const now = Date.now() / 1000

    for (const bad of [
      await token({ aud: 'another-site' }),
      await token({ iss: 'https://evil.example' }),
      await token({ exp: now - 120 }),
      await token({ iat: now + 600 }),
      await token({ email_verified: false }),
      await token({}, { alg: 'none' }),
      await token({}, { alg: 'HS256' }),
      await token({}, { kid: 'unknown' }),
      await token({}, {}, other.privateKey),
      `${head}.${encode({ iss: 'https://accounts.google.com', aud: CLIENT_ID, sub: '2', email: 'b@example.com', email_verified: true, exp: now + 600 })}.${signature}`,
      'nonsense', 'a.b.c', ''
    ]) expect(await check(bad)).toMatchObject({ ok: false })
  })

  it('is off without a client id', async () => {
    expect(await verifyGoogleToken(await token(), undefined, fetchKeys as never)).toMatchObject({ ok: false })
  })
})
