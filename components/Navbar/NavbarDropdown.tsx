import { useNsfw } from "../../store/NsfwContext"
import Toggle from "../_utils/Toggle"
import CurrencySelect from "./CurrencySelect"
import SearchedShops from "./SearchedShops"

export default function NavbarDropdown () {
  const { allowNsfw, updateNsfw } = useNsfw()

  return (
    <div className="absolute inset-x-0 top-14 max-h-[calc(100svh-3.5rem)] overflow-y-auto bg-zinc-50 shadow-lg dark:bg-zinc-800">
      <div className="page grid gap-x-10 gap-y-6 py-6 md:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <div>
            <h2 className="mb-2 text-lg font-bold">Currency</h2>
            <CurrencySelect id="SettingsCurrency" standalone />
          </div>
          <div>
            <h2 className="mb-2 text-lg font-bold">Pictures</h2>
            <Toggle checked={allowNsfw} action={() => updateNsfw(!allowNsfw)}>Show NSFW images</Toggle>
          </div>
        </div>
        <div>
          <h2 className="mb-2 text-lg font-bold">Searched shops</h2>
          <SearchedShops className="" />
        </div>
      </div>
    </div>
  )
}
