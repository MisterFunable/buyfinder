import { useEffect, useMemo, useState } from "react"
import { useQuery } from "convex/react"
import { Line } from "react-chartjs-2"
import 'chart.js/auto'
import 'chartjs-adapter-moment'
import { api } from "../../convex/_generated/api"
import type { Figure } from "../../types/Figure"
import { useCurrency } from "../../store/CurrencyContext"
import lowestPerDay, { dayOf } from "../../lib/lowestPerDay"
import formatPrice from "../../lib/formatPrice"

const COLORS = { new: 'rgb(2, 132, 199)', used: 'rgb(202, 138, 4)' }
const LABELS = { new: 'New', used: 'Used' }

function useIsDark () {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setIsDark(media.matches)

    update()
    media.addEventListener('change', update)

    return () => media.removeEventListener('change', update)
  }, [])

  return isDark
}

export default function PriceHistory ({ figure }: { figure: Figure }) {
  const prices = useQuery(api.listings.priceHistory, { figureId: figure._id })
  const { currency, convert } = useCurrency()
  const isDark = useIsDark()

  // The lowest price of each day
  const datasets = useMemo(() => {
    // Both lines get the same days
    const allDays = [...new Set((prices || []).map(price => dayOf(price.at)))].sort()

    return (['new', 'used'] as const).map(condition => {
    const points = (prices || []).flatMap(({ listingId, at, until, ...price }) => {
      const value = price.condition === condition ? convert(price.price, price.currency) : null

      return value === null ? [] : [{ listingId, at, until, value }]
    })

    return {
      label: LABELS[condition],
      data: lowestPerDay(points, allDays),
      borderColor: COLORS[condition],
      backgroundColor: COLORS[condition],
      borderWidth: 2,
      pointRadius: 3,
      tension: .2
    }
  }).filter(dataset => dataset.data.length)
  }, [prices, convert])
  const values = datasets.flatMap(dataset => dataset.data.map(({ y }) => y))

  const days = new Set(datasets.flatMap(dataset => dataset.data.map(({ x }) => x))).size
  const text = isDark ? 'rgb(161, 161, 170)' : 'rgb(82, 82, 91)'
  const grid = isDark ? 'rgb(63, 63, 70)' : 'rgb(228, 228, 231)'
  const font = { family: '"Nunito Variable", sans-serif' }

  return (
    <section className="card p-4">
      <h2 className="font-bold">Lowest price per day</h2>
      {
        !prices ? (
          <div className="skeleton mt-2 h-10" />
        ) : days < 2 ? (
          <p className="muted mt-1 text-sm">{days ? 'One day so far. The chart starts when you search again another day.' : 'The history starts with your first search.'}</p>
        ) : (
          <div className="mt-2 h-52">
            <Line
              data={{ datasets: datasets as any }}
              options={{
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                  legend: { display: datasets.length > 1, align: 'end', labels: { color: text, font, usePointStyle: true, boxHeight: 6 } },
                  tooltip: { titleFont: font, bodyFont: font, callbacks: { label: ({ dataset, parsed }) => `${dataset.label}: ${formatPrice(parsed.y, currency)}` } }
                },
                scales: {
                  x: { type: 'time', time: { unit: 'day', tooltipFormat: 'll' }, grid: { display: false }, ticks: { color: text, font, maxTicksLimit: 5, maxRotation: 0 } },
                  y: { suggestedMin: Math.min(...values) * .95, suggestedMax: Math.max(...values) * 1.05, grid: { color: grid, drawBorder: false }, ticks: { color: text, font, maxTicksLimit: 5, callback: value => formatPrice(Number(value), currency) } }
                }
              }}
            />
          </div>
        )
      }
    </section>
  )
}
