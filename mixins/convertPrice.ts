// How much of each currency 1 JPY buys, as Convex stores it
export type Rates = Record<string, number> | null

export default function convertPrice (price: number, currencyFrom: string, currencyTo: string, rates: Rates) {
  const from = currencyFrom.toUpperCase()
  const to = currencyTo.toUpperCase()

  if (from === to) return price
  if (!rates?.[from] || !rates[to]) return null

  return price / rates[from] * rates[to]
}
