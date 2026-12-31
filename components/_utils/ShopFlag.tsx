import { shops } from '../../data/shopsClient'
import CountryFlag from './CountryFlag'

export { countryName } from './CountryFlag'

export default function ShopFlag ({ shop }: { shop: string }) {
  return <CountryFlag country={shops[shop].country} />
}
