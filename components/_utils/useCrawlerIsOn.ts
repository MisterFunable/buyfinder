import { useQuery } from 'convex/react'
import { useEffect, useState } from 'react'
import { api } from '../../convex/_generated/api'

// The crawler reports every minute while it runs
const OFFLINE_AFTER = 1000 * 60 * 2.5

// True while the crawler on the owner's computer runs, and until we know
export default function useCrawlerIsOn () {
  const lastSeen = useQuery(api.status.crawlerLastSeen)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setNow(Date.now())

    const timer = setInterval(() => setNow(Date.now()), 1000 * 30)

    return () => clearInterval(timer)
  }, [lastSeen])

  return lastSeen === undefined || (lastSeen !== null && lastSeen + OFFLINE_AFTER > now)
}
