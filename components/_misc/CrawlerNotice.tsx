import { useQuery } from "convex/react"
import { useEffect, useState } from "react"
import { api } from "../../convex/_generated/api"
import Notice from "../_utils/Notice"

// The crawler reports every minute while it runs
const OFFLINE_AFTER = 1000 * 60 * 2.5

export default function CrawlerNotice () {
  const lastSeen = useQuery(api.status.crawlerLastSeen)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    setNow(Date.now())

    const timer = setInterval(() => setNow(Date.now()), 1000 * 30)

    return () => clearInterval(timer)
  }, [lastSeen])

  if (lastSeen === undefined || (lastSeen !== null && lastSeen + OFFLINE_AFTER > now)) return null

  return (
    <div className="container mx-auto px-3 pt-4">
      <Notice type="warning" fullWidth>
        The crawler isn&apos;t running, so new searches will wait. Start it on your computer with <code>npm run crawler</code>.
      </Notice>
    </div>
  )
}
