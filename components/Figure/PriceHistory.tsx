import { useMemo } from "react"
import { useQuery } from "convex/react"
import { Line } from "react-chartjs-2"
import 'chart.js/auto'
import 'chartjs-adapter-moment'
import { api } from "../../convex/_generated/api"
import type { Figure } from "../../types/Figure"
import { useCurrency } from "../../store/CurrencyContext"

const COLORS = { new: 'rgb(2, 132, 199)', used: 'rgb(202, 138, 4)' }

export default function PriceHistory ({ figure }: { figure: Figure }) {
  const prices = useQuery(api.listings.priceHistory, { figureId: figure._id })
  const { currency, convert } = useCurrency()

  // The lowest price of each day
  const datasets = useMemo(() => (['new', 'used'] as const).map(condition => {
    const days = new Map<string, number>()

    for (const price of prices || []) {
      if (price.condition !== condition) continue

      const day = new Date(price.at).toISOString().slice(0, 10)
      const value = convert(price.price, price.currency)

      if (value !== null) days.set(day, Math.min(value, days.get(day) ?? Infinity))
    }

    return {
      label: `Lowest ${condition}`,
      data: [...days].map(([x, y]) => ({ x, y: Math.round(y) })),
      borderColor: COLORS[condition],
      backgroundColor: COLORS[condition]
    }
  }).filter(dataset => dataset.data.length), [prices, convert])

  if (!datasets.length) return <p className="py-4 text-center text-zinc-500">The price history starts with your first search.</p>

  return (
    <div className="py-2">
      <Line
        data={{ datasets: datasets as any }}
        options={{
          plugins: { title: { display: true, text: currency, align: 'start' } },
          scales: { x: { type: 'time', time: { unit: 'day', tooltipFormat: 'll' } }, y: { beginAtZero: true } }
        }}
      />
    </div>
  )
}
