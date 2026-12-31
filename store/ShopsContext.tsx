import { useState, createContext, useContext, useEffect, useMemo } from "react"
import { shops } from "../data/shopsClient"
import readStoredList from "../lib/readStored"
import { shipsTo } from "../lib/storeShipping"
import { storeOf } from "../data/stores"

const useShopsController = () => {
  const [userDisabledShopsHaveLoaded, setHasLoaded] = useState(false)
  const [disabledShops, setDisabledShops] = useState<string[]>([])
  const [country, setCountry] = useState("")

  useEffect(() => {
    setDisabledShops(readStoredList("disabledShops"))
    setCountry(localStorage.getItem("shipTo") || "")
    setHasLoaded(true)
  }, [])

  const updateShops = (newShops: string[]) => {
    localStorage.setItem("disabledShops", JSON.stringify(newShops))

    setDisabledShops(newShops)
  }

  const updateCountry = (newCountry: string) => {
    localStorage.setItem("shipTo", newCountry)

    setCountry(newCountry)
  }

  // Only a clear no leaves a shop out. When we aren't sure, it's still worth a look.
  const deliveringShops = useMemo(() => Object.keys(shops).filter(shop => !country || shipsTo(storeOf(shop), country) !== 'no'), [country])
  const enabledShops = useMemo(() => deliveringShops.filter(shop => !disabledShops.includes(shop)), [deliveringShops, disabledShops])

  return { enabledShops, deliveringShops, disabledShops, userDisabledShopsHaveLoaded, updateShops, country, updateCountry }
}

const ShopsContext = createContext<ReturnType<typeof useShopsController>>({
  enabledShops: [],
  deliveringShops: [],
  disabledShops: [],
  userDisabledShopsHaveLoaded: false,
  updateShops: () => {},
  country: "",
  updateCountry: () => {}
})

export const ShopsProvider = ({ children }: { children: React.ReactNode }) => (
  <ShopsContext.Provider value={useShopsController()}>
    {children}
  </ShopsContext.Provider>
)

export const useShops = () => useContext(ShopsContext)
