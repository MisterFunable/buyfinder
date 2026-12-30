import countries from 'i18n-iso-countries'
import en from 'i18n-iso-countries/langs/en.json'
import * as flags from 'country-flag-icons/react/3x2'
import { shops } from '../../data/shopsClient'

countries.registerLocale(en)

export const countryName = (code: string) => code === 'EU' ? 'Europe' : code === 'global' ? 'Global' : countries.getName(code, 'en') || code

export default function ShopFlag ({ shop }: { shop: string }) {
  const { country } = shops[shop]
  const Flag = flags[country.toUpperCase() as keyof typeof flags]

  return Flag ? <Flag title={countryName(country)} className="inline-block h-3 shrink-0 rounded-sm border border-zinc-800" /> : null
}
