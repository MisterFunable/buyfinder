import axios from 'axios'

export async function fetchRates (): Promise<Record<string, number>> {
  const { data } = await axios.get(process.env.RATES_URL || 'https://open.er-api.com/v6/latest/JPY', { timeout: 10_000 })

  if (!data.rates?.JPY) throw new Error('unexpected answer')

  // Prices are divided by these, so one bad value must not get through
  return Object.fromEntries(Object.entries(data.rates as Record<string, unknown>).filter((entry): entry is [string, number] => {
    return /^[A-Z]{3}$/.test(entry[0]) && Number.isFinite(entry[1]) && (entry[1] as number) > 0
  }))
}
