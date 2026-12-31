export type StoreKind = 'resin' | 'used' | 'proxy'

export interface Store {
  name: string
  url: string
  country: string | null
  // all: its own table covers every country but `notTo`. worldwide: only says it ships everywhere.
  // listed: only to the countries in `to`.
  // unclear: its pages don't settle it, beyond any countries in `to`
  reach: 'all' | 'worldwide' | 'listed' | 'unclear'
  to?: string[] // country codes, or 'EU' for all of the European Union
  notTo?: string[]
  note?: string
  source?: string // the store's own page that says where it ships
  kinds?: StoreKind[]
  mfcPartner?: boolean // on MyFigureCollection's partners page
  goodSmilePartner?: boolean // on Good Smile Company's list of partner shops
}
