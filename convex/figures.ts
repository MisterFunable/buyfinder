import { ConvexError, ObjectType, v } from 'convex/values'
import { paginationOptsValidator } from 'convex/server'
import { mutation, query, MutationCtx } from './_generated/server'
import type { Id } from './_generated/dataModel'
import { barcodeRegex } from '../mixins/barcodeRegex'
import { mfcLinkRegex } from '../mixins/mfcLinkRegex'
import type { FigureInfos, Release } from '../crawler/types'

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
export async function saveFigure (ctx: MutationCtx, infos: FigureInfos): Promise<Id<'figures'>> {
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
    figureId = await ctx.db.insert('figures', data)
  }

  await saveJans(ctx, figureId, infos.releases)

  return figureId
}

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const figureId = ctx.db.normalizeId('figures', id)

    return figureId ? await ctx.db.get(figureId) : null
  }
})

export const search = query({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    if (!text.trim()) return []

    return await ctx.db.query('figures').withSearchIndex('search_text', q => q.search('searchText', text)).take(8)
  }
})

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => await ctx.db.query('figures').order('desc').paginate(paginationOpts)
})

// Finds a figure by barcode or MFC item number. If it is unknown, asks the crawler to import it.
export const find = mutation({
  args: { input: v.string() },
  handler: async (ctx, args) => {
    const jan = (barcodeRegex.exec(args.input) || [])[0]
    const input = jan || mfcIdFromLink(args.input)

    if (!input) throw new ConvexError('Enter a barcode (JAN) or a MyFigureCollection item link.')

    const known = jan ?
      (await ctx.db.query('jans').withIndex('by_jan', q => q.eq('jan', jan)).first())?.figureId :
      (await ctx.db.query('figures').withIndex('by_mfcId', q => q.eq('mfcId', input)).first())?._id

    if (known) return { figureId: known, jobId: null }

    const previous = await ctx.db.query('jobs').withIndex('by_input', q => q.eq('input', input)).first()

    if (previous) {
      if (previous.status === 'done' || previous.status === 'failed') {
        await ctx.db.patch(previous._id, { status: 'queued', error: undefined, requestedAt: Date.now() })
      }

      return { figureId: null, jobId: previous._id }
    }

    const jobId = await ctx.db.insert('jobs', { type: 'figure', status: 'queued', input, requestedAt: Date.now() })

    return { figureId: null, jobId }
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

function checkForm ({ name, jan, char, origin, image, jp }: ObjectType<typeof formArgs>) {
  if (!name.trim()) throw new ConvexError('Enter a name.')
  // The crawler only looks at the Japanese name of something that has an English one
  if (jp?.char && !char) throw new ConvexError('Enter the character in English too.')
  if (jp?.origin && !origin) throw new ConvexError('Enter the series in English too.')
  if (jan && !new RegExp(`^${barcodeRegex.source}$`).test(jan)) throw new ConvexError('That barcode doesn\'t look like a JAN.')
  if (image && !/^https:\/\//.test(image)) throw new ConvexError('The picture must be an https link.')
}

// Adds a figure by hand, for when MyFigureCollection can't be read.
export const add = mutation({
  args: formArgs,
  handler: async (ctx, args) => {
    checkForm(args)

    const { jan, jp = {}, ...infos } = args

    if (jan) {
      const known = await ctx.db.query('jans').withIndex('by_jan', q => q.eq('jan', jan)).first()

      if (known) return known.figureId
    }

    return await saveFigure(ctx, { ...infos, releases: jan ? [{ jan }] : [], jp })
  }
})

// Changes what the form shows and keeps the rest. A field that is left out is cleared.
export const update = mutation({
  args: { figureId: v.id('figures'), ...formArgs },
  handler: async (ctx, { figureId, ...args }) => {
    checkForm(args)

    const figure = await ctx.db.get(figureId)

    if (!figure) throw new ConvexError('That figure doesn\'t exist anymore.')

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
