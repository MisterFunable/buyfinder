import { useEffect, useRef, useState } from 'react'
import { useAction } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { DAILY } from '../../data/limits'
import { errorText } from '../../store/AuthContext'
import LoadingSpinner from '../_utils/LoadingSpinner'
import Modal from '../_utils/Modal'

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

interface GoogleButtons {
  initialize: (options: { client_id: string, callback: (answer: { credential: string }) => void }) => void
  renderButton: (element: HTMLElement, options: Record<string, string | number>) => void
}

const google = () => (window as { google?: { accounts?: { id?: GoogleButtons } } }).google?.accounts?.id

let loading: Promise<void> | null = null

// Only loaded when someone wants to sign in, so other visitors never contact Google
function loadGoogle () {
  if (google()) return Promise.resolve()

  loading ||= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')

    script.src = 'https://accounts.google.com/gsi/client?hl=en'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('blocked'))
    }
    document.head.appendChild(script)
  })

  return loading
}

export default function SignIn ({ onClose, onSignedIn }: { onClose: () => void, onSignedIn: (session: string) => void }) {
  const signIn = useAction(api.users.signIn)
  const button = useRef<HTMLDivElement>(null)
  const done = useRef(onSignedIn)
  const [isChecking, setIsChecking] = useState(false)
  const [error, setError] = useState(CLIENT_ID ? '' : 'Sign-in isn\'t set up on this site yet.')

  useEffect(() => { done.current = onSignedIn })

  useEffect(() => {
    if (!CLIENT_ID) return

    let isClosed = false

    loadGoogle().then(() => {
      if (isClosed || !button.current) return

      google()?.initialize({
        client_id: CLIENT_ID,
        callback: async ({ credential }) => {
          setIsChecking(true)
          setError('')

          try {
            const result = await signIn({ credential })

            if (result.ok) return done.current(result.session)

            setError(result.error)
          } catch (error) {
            setError(errorText(error, 'Couldn\'t sign you in. Try again.'))
          }

          setIsChecking(false)
        }
      })
      google()?.renderButton(button.current, { theme: 'outline', size: 'large', text: 'continue_with', width: 280 })
    }).catch(() => setError('Couldn\'t load Google\'s sign-in. A content blocker may be stopping it.'))

    return () => { isClosed = true }
  }, [signIn])

  return (
    <Modal title="Sign in" onClose={onClose}>
      <div className="flex flex-col items-center gap-5 px-6 py-8 text-center">
        <p className="max-w-sm">Searching the shops and adding figures needs an account, so that nobody can flood them. You get {DAILY.shopChecks} shop checks a day.</p>
        <div ref={button} className={isChecking ? 'hidden' : 'min-h-[44px]'} />
        {isChecking && <p role="status" className="flex items-center gap-3"><LoadingSpinner /> Checking with Google</p>}
        {!!error && <p role="alert" className="text-red-700 dark:text-red-400">{error}</p>}
        <p className="muted max-w-sm text-sm">We keep your first name and your Google account&apos;s id number, not your email address.</p>
      </div>
    </Modal>
  )
}
