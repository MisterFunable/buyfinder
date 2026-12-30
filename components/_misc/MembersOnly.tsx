import { useAuth } from '../../store/AuthContext'
import Button from '../_utils/Button'

// For pages that are no use without an account
export default function MembersOnly ({ children }: { children: React.ReactNode }) {
  const { user, checkSignedIn } = useAuth()

  if (user === undefined) return <div className="page py-8"><div className="skeleton h-96" /></div>
  if (user) return <>{children}</>

  return (
    <div className="page py-8">
      <div className="card flex flex-col items-center gap-4 px-4 py-12 text-center">
        <p className="max-w-md text-lg">Sign in to add a figure or change one you added.</p>
        <Button action={checkSignedIn}>Sign in</Button>
      </div>
    </div>
  )
}
