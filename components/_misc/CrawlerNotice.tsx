import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../../store/AuthContext'
import Notice from '../_utils/Notice'
import useCrawlerIsOn from '../_utils/useCrawlerIsOn'

// Only the owner can do something about it
export default function CrawlerNotice () {
  const { user } = useAuth()
  const isOn = useCrawlerIsOn()
  const isNeeded = useQuery(api.status.isWaitingForCrawler, user?.isAdmin ? {} : 'skip')

  if (isOn || !isNeeded || !user?.isAdmin) return null

  return (
    <div className="page pt-4">
      <Notice type="warning" fullWidth>
        Some searches are waiting for the crawler on your computer. Start it with <code>npm run {process.env.NODE_ENV === 'production' ? 'crawler:live' : 'crawler'}</code>.
      </Notice>
    </div>
  )
}
