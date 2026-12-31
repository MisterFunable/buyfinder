import countries from 'i18n-iso-countries'
import { describe, expect, it } from 'vitest'
import { ENABLED_SHOPS } from '../../data/enabledShops'
import { hostOf, isSearched, storeOf, stores } from '../../data/stores'
import { shipsTo } from '../storeShipping'
import type { Store } from '../../types/Store'

const store = (rest: Partial<Store>): Store => ({ name: 'Test', url: 'https://example.com', country: 'JP', reach: 'unclear', ...rest })

describe('shipsTo', () => {
  it('never turns a missing answer into a no', () => {
    expect(shipsTo(store({ to: ['US'] }), 'CL')).toBe('ask')
    expect(shipsTo(store({ to: ['US'] }), 'US')).toBe('yes')
  })

  it('treats a full list as final', () => {
    expect(shipsTo(store({ reach: 'listed', to: ['CL'] }), 'US')).toBe('no')
    expect(shipsTo(store({ reach: 'all', notTo: ['RU'] }), 'CL')).toBe('yes')
  })

  it('lets an exclusion win, also through the EU', () => {
    expect(shipsTo(store({ reach: 'worldwide', to: ['DE'], notTo: ['EU'] }), 'DE')).toBe('no')
    expect(shipsTo(store({ reach: 'worldwide', notTo: ['EU'] }), 'GB')).toBe('worldwide')
    expect(shipsTo(store({ to: ['EU'] }), 'FR')).toBe('yes')
  })
})

describe('the store list', () => {
  it('has every store once, over HTTPS', () => {
    const hosts = stores.map(({ url }) => hostOf(url))

    expect(hosts.filter((host, i) => hosts.indexOf(host) !== i)).toEqual([])
    expect(stores.filter(({ url, source }) => !url.startsWith('https://') || (source && !source.startsWith('https://')))).toEqual([])
  })

  it('only uses real country codes', () => {
    const codes = stores.flatMap(({ country, to, notTo }) => [...(country ? [country] : []), ...(to || []), ...(notTo || [])])

    expect([...new Set(codes)].filter(code => code !== 'EU' && !countries.isValid(code))).toEqual([])
  })

  it('names the countries of every store with a full list', () => {
    expect(stores.filter(({ reach, to }) => reach === 'listed' && !to?.length)).toEqual([])
  })

  it('has no second entry for a searched shop', () => {
    const names = stores.map(({ name }) => name)

    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([])
  })

  it('marks every shop that Buyfinder searches', () => {
    expect(stores.filter(isSearched)).toHaveLength(ENABLED_SHOPS.length)
  })

  it('knows which searched shops deliver somewhere', () => {
    const delivering = ENABLED_SHOPS.filter(shop => shipsTo(storeOf(shop), 'CL') !== 'no')

    expect(delivering).toContain('irion')
    expect(delivering).not.toContain('hubbyte')
    expect(delivering).not.toContain('japanfigure')
  })
})
