import type { Character, FigureData, Release } from '../types/Figure'

export type { Character, FigureData, Release }

export interface FigureInfos extends FigureData {
  name: string
  category?: string
  scale?: string
  image?: string
  mfcLink?: string
  releases: Release[]
  chars?: Character[]
  originAltNames?: string[]
  jp: FigureData
}

export interface CrawlFigure extends FigureInfos {
  _id: string
  // Barcodes live in `releases`. This is only here because 'jan' is also a search term.
  jan?: undefined
  averagePrice?: number
  wrongUrls?: string[]
  similarFigures?: FigureInfos[]
}

export interface UnparsedListing {
  id: string
  title: string
  price: string
  currency: string
  url: string
  condition: 'new' | 'used'
  seller?: string
  isDomesticShippingOnly: boolean
  isAccurate?: boolean
  searchUsed?: string
  priceIsTBD?: boolean
}

export interface ParsedListing {
  title: string
  price: number
  currency: string
  url: string
  condition: 'new' | 'used'
  seller?: string
  isDomesticShippingOnly: boolean
  isAccurate?: boolean
  priceIsTBD?: boolean
}
