import { useState, createContext, useContext, useEffect } from "react"
import { useQuery } from "convex/react"
import { api } from "../convex/_generated/api"
import convertPrice from "../mixins/convertPrice"

const useCurrencyController = () => {
  const [currency, setCurrency] = useState("JPY")
  const rates = useQuery(api.status.rates)

  useEffect(() => {
    const storedCurrency = localStorage.getItem("currency")

    if (storedCurrency) setCurrency(storedCurrency.toUpperCase())
  }, [])

  const updateCurrency = (newCurrency: string) => {
    localStorage.setItem("currency", newCurrency)

    setCurrency(newCurrency)
  }

  return {
    currency,
    currencyIsLoading: rates === undefined,
    updateCurrency,
    // null when the rate is unknown
    convert: (price: number, from: string, to = currency) => convertPrice(price, from, to, rates || null)
  }
}

const CurrencyContext = createContext<ReturnType<typeof useCurrencyController>>({
  currency: "JPY",
  currencyIsLoading: false,
  updateCurrency: () => {},
  convert: price => price
})

export const CurrencyProvider = ({ children }: { children: React.ReactNode }) => (
  <CurrencyContext.Provider value={useCurrencyController()}>
    {children}
  </CurrencyContext.Provider>
)

export const useCurrency = () => useContext(CurrencyContext)
