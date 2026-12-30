import axios from 'axios'

export async function fetchRates (): Promise<Record<string, number>> {
  const { data } = await axios.get(process.env.RATES_URL || 'https://open.er-api.com/v6/latest/JPY', { timeout: 10_000 })

  if (!data.rates?.JPY) throw new Error('unexpected answer')

  return data.rates
}
