// Converted prices are estimates, so they are rounded. A shop's own price keeps its decimals.
export default function formatPrice (price: number, currency: string, isExact = false) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      ...(!isExact || Number.isInteger(price) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {})
    }).format(price)
  } catch {
    // Not a currency that the browser knows
    return `${currency} ${Math.round(price)}`
  }
}
