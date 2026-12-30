export interface PricePoint {
  listingId: string
  at: number
  // When the listing was last for sale, or null if it still is
  until: number | null
  value: number
}

export const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10)

// The lowest price on each of the given days, by default those with a new price. A price is only stored when it changes,
// so a listing keeps its last price on later days, for as long as it is for sale.
export default function lowestPerDay (points: PricePoint[], days = [...new Set(points.map(point => dayOf(point.at)))].sort()) {
  const sorted = [...points].sort((a, b) => a.at - b.at)

  return days.flatMap(day => {
    const current = new Map<string, number>()

    for (const { listingId, at, until, value } of sorted) {
      const pointDay = dayOf(at)

      if (pointDay > day || (until !== null && dayOf(until) < day)) continue

      // Several prices on the day itself: the lowest counts
      const known = pointDay === day && sorted.some(other => other.listingId === listingId && other.at < at && dayOf(other.at) === day) ? current.get(listingId) : undefined

      current.set(listingId, Math.min(value, known ?? Infinity))
    }

    return current.size ? [{ x: day, y: Math.min(...current.values()) }] : []
  })
}
