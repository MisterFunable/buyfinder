import type { Doc } from '../convex/_generated/dataModel'

export type Figure = Doc<'figures'>

export interface Release {
  date?: string
  price?: number
  currency?: string
  jan?: string
}

export interface Character {
  mfcId?: string
  name: string
  originalName?: string
  altNames?: string[]
}

export interface FigureData {
  char?: string
  manufacturer?: string
  distributor?: string
  sculptor?: string
  title?: string
  version?: string
  origin?: string
  classification?: string
  numbering?: string
}
