import { useAuth } from '../../store/AuthContext'
import Notice from '../_utils/Notice'
import useCrawlerIsOn from '../_utils/useCrawlerIsOn'

// Only the owner can do something about it
export default function CrawlerNotice () {
  const { user } = useAuth()
  const isOn = useCrawlerIsOn()

  if (isOn || !user?.isAdmin) return null

  return (
    <div className="page pt-4">
      <Notice type="warning" fullWidth>
        The crawler isn&apos;t running on your computer, so the searches that need it will wait. Start it with <code>npm run crawler</code>.
      </Notice>
    </div>
  )
}
