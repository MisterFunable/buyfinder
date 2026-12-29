import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export const figureData = {
  char: v.optional(v.string()),
  manufacturer: v.optional(v.string()),
  distributor: v.optional(v.string()),
  sculptor: v.optional(v.string()),
  title: v.optional(v.string()),
  version: v.optional(v.string()),
  origin: v.optional(v.string()),
  classification: v.optional(v.string()),
  numbering: v.optional(v.string())
}

export const figureInfos = {
  ...figureData,
  name: v.string(),
  category: v.optional(v.string()),
  scale: v.optional(v.string()),
  image: v.optional(v.string()),
  mfcLink: v.optional(v.string()),
  releases: v.array(v.object({
    date: v.optional(v.string()),
    price: v.optional(v.number()),
    currency: v.optional(v.string()),
    jan: v.optional(v.string())
  })),
  chars: v.optional(v.array(v.object({
    mfcId: v.optional(v.string()),
    name: v.string(),
    originalName: v.optional(v.string()),
    altNames: v.optional(v.array(v.string()))
  }))),
  originAltNames: v.optional(v.array(v.string())),
  jp: v.object(figureData)
}

export const condition = v.union(v.literal('new'), v.literal('used'))

export const parsedListing = {
  title: v.string(),
  price: v.number(),
  currency: v.string(),
  url: v.string(),
  condition,
  seller: v.optional(v.string()),
  isDomesticShippingOnly: v.boolean(),
  isAccurate: v.optional(v.boolean()),
  priceIsTBD: v.optional(v.boolean())
}

export default defineSchema({
  figures: defineTable({
    ...figureInfos,
    mfcId: v.optional(v.string()),
    // Everything the search box matches against, in one field
    searchText: v.string(),
    // In JPY, from the listings that are currently available
    priceData: v.optional(v.object({
      averagePrice: v.number(),
      minPrice: v.number(),
      maxPrice: v.number()
    }))
  })
    .index('by_mfcId', ['mfcId'])
    .index('by_char', ['char'])
    .searchIndex('search_text', { searchField: 'searchText' }),

  // Barcodes, one row each, because Convex can't index inside an array
  jans: defineTable({ jan: v.string(), figureId: v.id('figures') })
    .index('by_jan', ['jan'])
    .index('by_figure', ['figureId']),

  listings: defineTable({
    ...parsedListing,
    figureId: v.id('figures'),
    shop: v.string(),
    isActive: v.boolean(),
    isWrong: v.optional(v.boolean()),
    lastSeen: v.number()
  }).index('by_figure_and_shop', ['figureId', 'shop']),

  // Price history: a row when a price is new or changed, and at most one a day otherwise
  prices: defineTable({
    figureId: v.id('figures'),
    listingId: v.id('listings'),
    shop: v.string(),
    condition,
    price: v.number(),
    currency: v.string(),
    at: v.number()
  })
    .index('by_figure', ['figureId', 'at'])
    .index('by_listing', ['listingId', 'at']),

  // Work for the crawler. A shop search reuses one row per figure and shop,
  // so this table also says when each shop was last checked.
  jobs: defineTable({
    type: v.union(v.literal('shop'), v.literal('figure')),
    status: v.union(v.literal('queued'), v.literal('running'), v.literal('done'), v.literal('failed')),
    // A shop search has a shop. A figure import has an input: a barcode or a MFC item number.
    figureId: v.optional(v.id('figures')),
    shop: v.optional(v.string()),
    input: v.optional(v.string()),
    error: v.optional(v.string()),
    requestedAt: v.number(),
    lastSuccess: v.optional(v.number())
  })
    .index('by_status', ['status', 'requestedAt'])
    .index('by_figure_and_shop', ['figureId', 'shop'])
    .index('by_input', ['input']),

  // One row each
  crawler: defineTable({ lastSeen: v.number() }),
  rates: defineTable({ perJpy: v.record(v.string(), v.number()), updatedAt: v.number() })
})
