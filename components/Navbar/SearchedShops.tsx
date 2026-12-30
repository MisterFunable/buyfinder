import { useState } from 'react'
import countries from 'i18n-iso-countries'
import { useShops } from "../../store/ShopsContext"
import ShopFlag from '../_utils/ShopFlag'
import { shops } from '../../data/shopsClient'

interface Region {
  name: string
  countries: string[]
}

export default function SearchedShops ({ className = 'p-4' }: { className?: string }) {
  const { disabledShops, updateShops } = useShops()
  const [regionFrom, setRegionFrom] = useState('all')
  const [countryTo, setCountryTo] = useState('all')
  const REGIONS: {[key: string]: Region} = {
    'namerica': {
      name: 'North America',
      countries: ['CA', 'US', 'MX']
    },
    'europe': {
      name: 'Europe',
      countries: ['GB', 'FR', 'BE', 'DE', 'ES', 'IT', 'PT', 'EU']
    },
    'asia': {
      name: 'Asia',
      countries: ['JP', 'CN', 'HK', 'KR']
    },
    'oceania': {
      name: 'Oceania',
      countries: ['AU', 'NZ']
    }
  }

  const countryCodes = countries.getNames('en', { select: 'official' })
  const shopsCountryCodes = Object.keys(shops).map(shop => shops[shop].country).filter((country, index, countriesArray) => countriesArray.indexOf(country) === index).sort()

  function toggleShop (shop: string | null) {
    let newDisabledShops: string[] = []

    if (shop) {
      const index = disabledShops.indexOf(shop)

      newDisabledShops = index > -1 ? disabledShops.filter(disabledShop => disabledShop !== shop) : [...disabledShops, shop]
    } else if (disabledShops.length === 0) {
      newDisabledShops = Object.keys(shops)
    }

    updateShops(newDisabledShops)
  }

  function toggleRegionFrom (region: string) {
    if (region === 'all') {
      toggleShop(null)
    } else {
      const countriesArray = [...(REGIONS[region]?.countries || [region])]
      const shopsNotFromCountries = Object.keys(shops).filter(shop => !countriesArray.includes(shops[shop].country))

      updateShops(shopsNotFromCountries)
    }

    setRegionFrom(region)
  }

  function toggleCountryTo (country: string) {
    if (country === 'all') {
      toggleShop(null)
    } else {
      const shopsNotToCountry = Object.keys(shops).filter(shop => (shops[shop].isDomesticOnly && shops[shop].country !== country) || !(!shops[shop].canShipTo || (shops[shop].canShipTo || []).includes(country)))

      updateShops(shopsNotToCountry)
    }

    setCountryTo(country)
  }

  const select = 'field h-10 w-full cursor-pointer'

  return (
    <div className={className}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm">Shops from</span>
          <select className={select} value={regionFrom} onChange={(e) => toggleRegionFrom(e.target.value)}>
            <option value="all">Anywhere</option>
            <optgroup label="Regions">
              {Object.keys(REGIONS).map(region => <option key={region} value={region}>{REGIONS[region].name}</option>)}
            </optgroup>
            <optgroup label="Countries">
              {shopsCountryCodes.map(code => <option key={code} value={code}>{code === 'global' ? 'Global' : countryCodes[code] || code}</option>)}
            </optgroup>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm">That ship to</span>
          <select className={select} value={countryTo} onChange={(e) => toggleCountryTo(e.target.value)}>
            <option value="all">Anywhere</option>
            {Object.keys(countryCodes).map(code => <option key={code} value={code}>{countryCodes[code]}</option>)}
          </select>
        </label>
      </div>
      <label className="mt-4 flex w-fit cursor-pointer items-center gap-3 py-1.5 font-bold">
        <input type="checkbox" className="h-4 w-4" checked={disabledShops.length === 0} onChange={() => toggleShop(null)} />
        All shops
      </label>
      <ul className="grid border-t border-zinc-300 pt-2 dark:border-zinc-700 sm:grid-cols-2 sm:gap-x-4">
        {
          Object.keys(shops).sort().map(shop => (
            <li key={shop}>
              <label className="pressable -mx-2 flex cursor-pointer items-center gap-3 rounded-md px-2 py-2">
                <input type="checkbox" className="h-4 w-4 shrink-0" checked={!disabledShops.includes(shop)} onChange={() => toggleShop(shop)} />
                <ShopFlag shop={shop} />
                <span className="whitespace-nowrap">{shops[shop].name}</span>
                <span className="muted truncate text-xs">{shops[shop].url.replace(/https?:\/\/(www\.)?/, '')}</span>
              </label>
            </li>
          ))
        }
      </ul>
    </div>
  )
}
