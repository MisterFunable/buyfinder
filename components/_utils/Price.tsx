import getSymbolFromCurrency from "currency-symbol-map"
import { useCurrency } from "../../store/CurrencyContext"
import LoadingSpinner from "./LoadingSpinner"

export default function PriceDisplay ({ price, currencyFrom = 'JPY' }: { price: number, currencyFrom?: string }) {
  const { currency, currencyIsLoading, convert } = useCurrency()

  if (currencyIsLoading) return <LoadingSpinner />

  const converted = convert(price, currencyFrom)
  const shownCurrency = converted === null ? currencyFrom : currency

  return (
    <span>
      {getSymbolFromCurrency(shownCurrency) || `${shownCurrency} `}{Math.round(converted ?? price)}
    </span>
  )
}
