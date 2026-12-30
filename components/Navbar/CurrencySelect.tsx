import cc from 'currency-codes'
import { useCurrency } from "../../store/CurrencyContext"

const COMMON = ['JPY', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CLP']

const Options = ({ codes }: { codes: string[] }) => (
  <>{codes.map(code => <option key={code} className="bg-white dark:bg-zinc-800" value={code}>{code}</option>)}</>
)

export default function CurrencySelect ({ id = 'CurrencySelect', standalone }: { id?: string, standalone?: boolean }) {
  const { currency, updateCurrency } = useCurrency()

  return (
    <select
      name="currency"
      id={id}
      aria-label="Currency"
      className={`h-10 cursor-pointer rounded-md px-2 transition-colors hover:bg-slate-200 dark:hover:bg-gray-600 ${standalone ? 'bg-white shadow-md dark:bg-zinc-700' : 'bg-transparent'}`}
      onChange={(e) => updateCurrency(e.target.value)}
      value={currency}
    >
      <optgroup label="Common"><Options codes={COMMON} /></optgroup>
      <optgroup label="All"><Options codes={cc.codes().filter(code => !COMMON.includes(code))} /></optgroup>
    </select>
  )
}
