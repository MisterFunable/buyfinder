import type { Store } from '../types/Store'

export const EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']

export type Shipping = 'yes' | 'worldwide' | 'ask' | 'no'

const includes = (codes: string[] | undefined, country: string) => !!codes && (codes.includes(country) || (codes.includes('EU') && EU.includes(country)))

// 'worldwide' is weaker than 'yes': the store says it ships everywhere, but doesn't name the country.
// 'ask' means its pages leave the question open, so we never turn a missing answer into a no.
export function shipsTo (store: Store, country: string): Shipping {
  if (includes(store.notTo, country)) return 'no'
  if (store.reach === 'all' || includes(store.to, country)) return 'yes'
  if (store.reach === 'worldwide') return 'worldwide'

  return store.reach === 'listed' ? 'no' : 'ask'
}
