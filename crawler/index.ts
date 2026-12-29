import axios from 'axios'
import { ConvexClient } from 'convex/browser'
import { api } from '../convex/_generated/api'
import { shops } from '../data/shops'
import { importFigure } from './mfc'
import { searchShop } from './shopSearch'

const ONE_DAY = 1000 * 60 * 60 * 24
const HEARTBEAT = 1000 * 60
const MAX_PARALLEL_JOBS = 3

const url = process.env.NEXT_PUBLIC_CONVEX_URL
const secret = process.env.CRAWLER_SECRET || ''

if (!url || !secret) {
  console.error('Set NEXT_PUBLIC_CONVEX_URL and CRAWLER_SECRET in .env.local. See the README.')
  process.exit(1)
}

const convex = new ConvexClient(url)

let running = 0

async function updateRates () {
  try {
    const { data } = await axios.get(process.env.RATES_URL || 'https://open.er-api.com/v6/latest/JPY', { timeout: 10_000 })

    if (!data.rates?.JPY) throw new Error('unexpected answer')

    await convex.mutation(api.crawler.setRates, { secret, perJpy: data.rates })
    console.log('Exchange rates updated')
  } catch (error) {
    console.warn(`Couldn't update the exchange rates: ${(error as Error).message}`)
  }
}

async function beat (starting = false) {
  const ratesUpdatedAt = await convex.mutation(api.crawler.heartbeat, { secret, starting })

  if (ratesUpdatedAt + ONE_DAY < Date.now()) await updateRates()
}

type Job = Exclude<Awaited<ReturnType<typeof claim>>, null>

const claim = () => convex.mutation(api.crawler.claim, { secret })

async function run (job: Job) {
  if (job.type === 'gone') return

  const label = job.type === 'shop' ? `${shops[job.shop].name}: ${job.figure.name}` : `Import ${job.input}`
  const startedAt = Date.now()
  const took = () => `${((Date.now() - startedAt) / 1000).toFixed(1)}s`

  try {
    if (job.type === 'shop') {
      const listings = await searchShop(job.figure, job.shop, job.perJpy)

      await convex.mutation(api.crawler.completeShop, { secret, jobId: job.jobId, listings })
      console.log(`✓ ${label} (${listings.length} found, ${took()})`)
    } else {
      const figure = await importFigure(job.input)

      await convex.mutation(api.crawler.completeFigure, { secret, jobId: job.jobId, figure })
      console.log(`✓ ${label}: ${figure.name} (${took()})`)
    }
  } catch (error) {
    const message = (error as Error).message

    console.error(`✗ ${label} (${took()}): ${message}`)
    await convex.mutation(api.crawler.fail, { secret, jobId: job.jobId, error: message })
  }
}

// Takes jobs until the queue is empty or enough of them are running
async function pump () {
  while (running < MAX_PARALLEL_JOBS) {
    running++

    const job = await claim().catch(error => {
      console.error(`Couldn't take a job: ${error.message}`)

      return null
    })

    if (!job) {
      running--

      return
    }

    run(job)
      .catch(error => console.error(error.message))
      .finally(() => {
        running--
        pump()
      })
  }
}

async function main () {
  await beat(true)

  setInterval(() => beat().catch(error => console.error(error.message)), HEARTBEAT)
  convex.onUpdate(api.crawler.nextJob, { secret }, jobId => { if (jobId) pump() }, error => {
    console.error(error.message)
    process.exit(1)
  })

  console.log('Crawler ready. It only searches when you ask on the website. Press Ctrl+C to stop.')
}

main().catch(error => {
  console.error(error.message)
  process.exit(1)
})
