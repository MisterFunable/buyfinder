import { ConvexError, ObjectType, v } from 'convex/values'
import { paginationOptsValidator } from 'convex/server'
import { internalMutation, mutation, query, MutationCtx } from './_generated/server'
import { internal } from './_generated/api'
import type { Doc, Id } from './_generated/dataModel'
import { barcodeRegex } from '../mixins/barcodeRegex'
import { mfcLinkRegex } from '../mixins/mfcLinkRegex'
import type { FigureInfos, Release } from '../crawler/types'
import { DAILY, DAILY_PER_ADDRESS, DAILY_PER_SITE, MAX_PAGE, MAX_QUEUE } from '../data/limits'
import { isKnownImageHost } from '../data/imageHosts'
import { cloudChecksPerDay } from './lib/cloud'
import { Actor, addressKey, canEdit, getActor, personKey, requireActor, session, spend } from './lib/access'

const PRICES_AT_ONCE = 1000

export function mfcIdFromLink (link?: string) {
  return (mfcLinkRegex.exec(link || '') || [])[1] as string | undefined
}

function searchTextFor (figure: FigureInfos) {
  return [
    figure.name, figure.char, figure.title, figure.origin, figure.version, figure.manufacturer,
    figure.classification, figure.jp.char, figure.jp.title, figure.jp.origin,
    ...(figure.chars || []).flatMap(char => [char.name, ...(char.altNames || [])]),
    ...figure.releases.map(release => release.jan)
  ].filter(Boolean).join(' ')
}

// Without capitals and accents
const plain = (text: string) => text.normalize('NFD').replaceAll(/[\u0300-\u036f]/g, '').toLowerCase()

async function saveJans (ctx: MutationCtx, figureId: Id<'figures'>, releases: Release[]) {
  const jans = new Set(releases.flatMap(release => release.jan ? [release.jan] : []))
  const known = await ctx.db.query('jans').withIndex('by_figure', q => q.eq('figureId', figureId)).collect()

  for (const row of known) {
    if (!jans.has(row.jan)) await ctx.db.delete(row._id)
  }

  for (const jan of jans) {
    if (!known.some(row => row.jan === jan)) await ctx.db.insert('jans', { jan, figureId })
  }
}

// Creates the figure, or refreshes the one that has the same MFC page or barcode.
export async function saveFigure (ctx: MutationCtx, infos: FigureInfos, addedBy?: Id<'users'>): Promise<Id<'figures'>> {
  const mfcId = mfcIdFromLink(infos.mfcLink)
  const newJans = [...new Set(infos.releases.flatMap(release => release.jan ? [release.jan] : []))]
  const data = { ...infos, mfcId, searchText: searchTextFor(infos) }

  let figureId: Id<'figures'> | undefined

  if (mfcId) {
    figureId = (await ctx.db.query('figures').withIndex('by_mfcId', q => q.eq('mfcId', mfcId)).first())?._id
  }

  for (const jan of newJans) {
    if (figureId) break

    const match = await ctx.db.query('jans').withIndex('by_jan', q => q.eq('jan', jan)).first()
    const figure = match && await ctx.db.get(match.figureId)

    // Two different MFC pages can share a barcode. They stay two figures.
    if (figure && (!figure.mfcId || !mfcId || figure.mfcId === mfcId)) figureId = figure._id
  }

  if (figureId) {
    await ctx.db.patch(figureId, data)
  } else {
    figureId = await ctx.db.insert('figures', { ...data, addedBy })
  }

  await saveJans(ctx, figureId, infos.releases)

  return figureId
}

function publicFigure ({ addedBy, ...figure }: Doc<'figures'>) {
  return figure
}

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const figureId = ctx.db.normalizeId('figures', id)

    const figure = figureId && await ctx.db.get(figureId)

    return figure ? publicFigure(figure) : null
  }
})

export const search = query({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    if (!text.trim()) return []

    const wanted = text.slice(0, 200)
    const figures = await ctx.db.query('figures').withSearchIndex('search_text', q => q.search('searchText', wanted)).take(MAX_PAGE)
    // The index is happy with one word, so "figma Miku" would list every figma
    const words = plain(wanted).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

    return figures.filter(figure => words.every(word => plain(figure.searchText).includes(word))).slice(0, 8).map(publicFigure)
  }
})

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    // The caller chooses the page, so it needs a ceiling. The other options are left out on purpose:
    // with an endCursor, numItems doesn't count and one call could read every figure.
    const { numItems, cursor } = paginationOpts
    const result = await ctx.db.query('figures').order('desc').paginate({ numItems: Math.min(numItems, MAX_PAGE), cursor })

    return { ...result, page: result.page.map(publicFigure) }
  }
})

export const mayEdit = query({
  args: { session, id: v.string() },
  handler: async (ctx, { session, id }) => {
    const figureId = ctx.db.normalizeId('figures', id)
    const figure = figureId && await ctx.db.get(figureId)

    return !!figure && canEdit(await getActor(ctx, session), figure)
  }
})

// Finds a figure by barcode or MFC item number. If it is unknown, asks the crawler to import it.
export const find = mutation({
  args: { session, input: v.string() },
  handler: async (ctx, args) => {
    const jan = (barcodeRegex.exec(args.input) || [])[0]
    const input = jan || mfcIdFromLink(args.input)

    if (!input) throw new ConvexError('Enter a barcode (JAN) or a MyFigureCollection item link.')

    const known = jan ?
      (await ctx.db.query('jans').withIndex('by_jan', q => q.eq('jan', jan)).first())?.figureId :
      (await ctx.db.query('figures').withIndex('by_mfcId', q => q.eq('mfcId', input)).first())?._id

    if (known) return { figureId: known, jobId: null, needsSignIn: false }

    const actor = await getActor(ctx, args.session)

    if (!actor) return { figureId: null, jobId: null, needsSignIn: true }
    // Only the crawler of a copy on your own computer can import. Elsewhere, people add it by hand.
    if (await cloudChecksPerDay(ctx) > 0) return { figureId: null, jobId: null, needsSignIn: false }

    const previous = await ctx.db.query('jobs').withIndex('by_input', q => q.eq('input', input)).first()

    if (previous?.status === 'queued' || previous?.status === 'running') return { figureId: null, jobId: previous._id, needsSignIn: false }

    if (actor.user && !actor.isAdmin) {
      await spend(ctx, personKey(actor.user, 'imports'), 1, DAILY.imports, 'You\'ve looked up as many new figures as you can today. Come back tomorrow.')
      await spend(ctx, 'imports:site', 1, DAILY_PER_SITE.imports, 'The site can\'t look up more new figures today. Come back tomorrow.')

      const waiting = await ctx.db.query('jobs').withIndex('by_status', q => q.eq('inCloud', undefined).eq('status', 'queued')).take(MAX_QUEUE)

      if (waiting.length === MAX_QUEUE) throw new ConvexError('Too many searches are waiting. Try again later.')
    }

    if (previous) {
      if (previous.status === 'done' || previous.status === 'failed') {
        await ctx.db.patch(previous._id, { status: 'queued', error: undefined, requestedAt: Date.now() })
      }

      return { figureId: null, jobId: previous._id, needsSignIn: false }
    }

    const jobId = await ctx.db.insert('jobs', { type: 'figure', status: 'queued', input, requestedAt: Date.now() })

    return { figureId: null, jobId, needsSignIn: false }
  }
})

export const importStatus = query({
  args: { jobId: v.id('jobs') },
  handler: async (ctx, { jobId }) => {
    const job = await ctx.db.get(jobId)

    return job && { status: job.status, error: job.error, figureId: job.figureId }
  }
})

// What the add and edit forms send
const formArgs = {
  name: v.string(),
  jan: v.optional(v.string()),
  char: v.optional(v.string()),
  origin: v.optional(v.string()),
  version: v.optional(v.string()),
  manufacturer: v.optional(v.string()),
  classification: v.optional(v.string()),
  image: v.optional(v.string()),
  // Japanese names, for the shops that are searched in Japanese
  jp: v.optional(v.object({
    char: v.optional(v.string()),
    origin: v.optional(v.string()),
    version: v.optional(v.string()),
    classification: v.optional(v.string())
  }))
}

function checkForm (args: ObjectType<typeof formArgs>, actor: Actor, currentImage?: string) {
  const { name, jan, char, origin, image, jp } = args
  const { image: link = '', jp: names = {}, ...texts } = args

  if (link.length > 500 || Object.values({ ...texts, ...Object.fromEntries(Object.entries(names).map(([key, value]) => [`jp.${key}`, value])) }).some(text => (text || '').length > 200)) throw new ConvexError('One of the fields is too long.')
  if (!name.trim()) throw new ConvexError('Enter a name.')
  // The crawler only looks at the Japanese name of something that has an English one
  if (jp?.char && !char) throw new ConvexError('Enter the character in English too.')
  if (jp?.origin && !origin) throw new ConvexError('Enter the series in English too.')
  if (jan && !new RegExp(`^${barcodeRegex.source}$`).test(jan)) throw new ConvexError('That barcode doesn\'t look like a JAN.')
  if (image && !/^https:\/\//.test(image)) throw new ConvexError('The picture must be an https link.')
  if (image && image !== currentImage && !actor.isAdmin && !isKnownImageHost(image)) throw new ConvexError('Use a picture from MyFigureCollection or from one of the shops.')
}

// Adds a figure by hand, for when MyFigureCollection can't be read.
export const add = mutation({
  args: { session, ...formArgs },
  handler: async (ctx, { session, ...args }) => {
    const actor = await requireActor(ctx, session)

    checkForm(args, actor)

    const { jan, jp = {}, ...infos } = args

    if (jan) {
      const known = await ctx.db.query('jans').withIndex('by_jan', q => q.eq('jan', jan)).first()

      if (known) return known.figureId
    }

    if (actor.user && !actor.isAdmin) {
      await spend(ctx, personKey(actor.user, 'figures'), 1, DAILY.figures, 'You\'ve added as many figures as you can today. Come back tomorrow.')
      await spend(ctx, await addressKey(ctx, 'figures'), 1, DAILY_PER_ADDRESS.figures, 'Your network has added as many figures as it can today.')
      await spend(ctx, 'figures:site', 1, DAILY_PER_SITE.figures, 'The site can\'t take more new figures today. Come back tomorrow.')
    }

    return await saveFigure(ctx, { ...infos, releases: jan ? [{ jan }] : [], jp }, actor.user?._id)
  }
})

// Changes what the form shows and keeps the rest. A field that is left out is cleared.
export const update = mutation({
  args: { session, figureId: v.id('figures'), ...formArgs },
  handler: async (ctx, { session, figureId, ...args }) => {
    const actor = await requireActor(ctx, session)
    const figure = await ctx.db.get(figureId)

    if (!figure) throw new ConvexError('That figure doesn\'t exist anymore.')
    if (!canEdit(actor, figure)) throw new ConvexError('Only the person who added this figure can edit it.')

    checkForm(args, actor, figure.image)

    if (actor.user && !actor.isAdmin) await spend(ctx, personKey(actor.user, 'edits'), 1, DAILY.edits, 'You\'ve made as many edits as you can today. Come back tomorrow.')

    const { name, jan, char, origin, version, manufacturer, classification, image, jp = {} } = args
    const oldJan = figure.releases.find(release => release.jan)?.jan

    if (jan && jan !== oldJan) {
      const known = await ctx.db.query('jans').withIndex('by_jan', q => q.eq('jan', jan)).first()

      if (known && known.figureId !== figureId) throw new ConvexError('Another figure already has that barcode.')
    }

    // The form shows the first barcode. Releases without one keep their date and price.
    const releases = oldJan ?
      figure.releases.map(release => release.jan === oldJan ? { ...release, jan } : release).filter(release => Object.values(release).some(Boolean)) :
      jan ? [...figure.releases, { jan }] : figure.releases

    const { _id, _creationTime, searchText, mfcId, priceData, ...infos } = figure
    const data = {
      ...infos, name, char, origin, version, manufacturer, classification, image, releases,
      jp: { ...infos.jp, char: jp.char, origin: jp.origin, version: jp.version, classification: jp.classification }
    }

    await ctx.db.patch(figureId, { ...data, searchText: searchTextFor(data) })
    await saveJans(ctx, figureId, releases)

    // The results may belong to the old details, so every shop can be asked again right away
    const jobs = await ctx.db.query('jobs').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()

    for (const job of jobs) {
      if (job.status === 'done') await ctx.db.patch(job._id, { lastSuccess: undefined })
    }
  }
})

// Removes a figure and everything found for it
export const remove = mutation({
  args: { session, figureId: v.id('figures') },
  handler: async (ctx, { session, figureId }) => {
    const { isAdmin } = await requireActor(ctx, session)

    if (!isAdmin) throw new ConvexError('Only an admin can delete a figure.')

    const rows = [
      ...await ctx.db.query('jans').withIndex('by_figure', q => q.eq('figureId', figureId)).collect(),
      ...await ctx.db.query('listings').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect(),
      ...await ctx.db.query('jobs').withIndex('by_figure_and_shop', q => q.eq('figureId', figureId)).collect()
    ]

    for (const row of rows) await ctx.db.delete(row._id)

    await ctx.db.delete(figureId)
    await ctx.scheduler.runAfter(0, internal.figures.removePrices, { figureId })
  }
})

// In parts, because years of prices don't fit in one call
export const removePrices = internalMutation({
  args: { figureId: v.id('figures') },
  handler: async (ctx, { figureId }) => {
    const prices = await ctx.db.query('prices').withIndex('by_figure', q => q.eq('figureId', figureId)).take(PRICES_AT_ONCE)

    for (const price of prices) await ctx.db.delete(price._id)

    if (prices.length === PRICES_AT_ONCE) await ctx.scheduler.runAfter(0, internal.figures.removePrices, { figureId })
  }
})
