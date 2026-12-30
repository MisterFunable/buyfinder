import formatPrice from "../../lib/formatPrice"
import { useCurrency } from "../../store/CurrencyContext"

// `showOriginal` adds the shop's own price when it had to be converted
export default function PriceDisplay ({ price, currencyFrom = 'JPY', showOriginal }: { price: number, currencyFrom?: string, showOriginal?: boolean }) {
  const { currency, currencyIsLoading, convert } = useCurrency()

  if (currencyIsLoading) return <span className="skeleton inline-block h-4 w-14" />

  const from = currencyFrom.toUpperCase()
  const converted = from === currency ? null : convert(price, from)

  return (
    <span className="tabular-nums">
      {converted === null ? formatPrice(price, from, true) : formatPrice(converted, currency)}
      {
        showOriginal && converted !== null && (
          <span className="muted block text-xs font-normal">{formatPrice(price, from, true)} {from}</span>
        )
      }
    </span>
  )
}
