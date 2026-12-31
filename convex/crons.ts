import { cronJobs } from 'convex/server'
import { internal } from './_generated/api'

const crons = cronJobs()

crons.daily('remove old sessions and counters', { hourUTC: 4, minuteUTC: 0 }, internal.users.cleanUp)

crons.daily('take over searches that nobody runs', { hourUTC: 4, minuteUTC: 30 }, internal.crawler.adoptWaiting)

crons.daily('update the exchange rates', { hourUTC: 5, minuteUTC: 0 }, internal.cloud.updateRates)

export default crons
