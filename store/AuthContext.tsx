import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { ConvexError } from 'convex/values'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../convex/_generated/api'
import SignIn from '../components/_misc/SignIn'

const STORAGE_KEY = 'session'

type Me = typeof api.users.me['_returnType']

interface Auth {
  // undefined while it loads, null when nobody is signed in
  user: Me | undefined
  // Goes with every call that changes something
  session: string | undefined
  // True when signed in. Otherwise it opens the sign-in window.
  checkSignedIn: () => boolean
  signOut: () => void
}

const AuthContext = createContext<Auth>({ user: undefined, session: undefined, checkSignedIn: () => false, signOut: () => undefined })

export const useAuth = () => useContext(AuthContext)

// What went wrong, when the server says it in words meant for people
export const errorText = (error: unknown, fallback: string) => error instanceof ConvexError ? String(error.data) : fallback

export function AuthProvider ({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<string | null | undefined>(undefined)
  const [isOpen, setIsOpen] = useState(false)
  const user = useQuery(api.users.me, session === undefined ? 'skip' : { session: session || undefined })
  const endSession = useMutation(api.users.signOut)

  useEffect(() => setSession(localStorage.getItem(STORAGE_KEY)), [])

  const save = useCallback((value: string | null) => {
    if (value) localStorage.setItem(STORAGE_KEY, value)
    else localStorage.removeItem(STORAGE_KEY)

    setSession(value)
  }, [])

  // The session expired or was ended elsewhere
  useEffect(() => {
    if (session && user === null) save(null)
  }, [session, user, save])

  function checkSignedIn () {
    if (user) return true
    if (user === null) setIsOpen(true)

    return false
  }

  function signOut () {
    if (session) endSession({ session }).catch(() => undefined)

    save(null)
  }

  return (
    <AuthContext.Provider value={{ user, session: session || undefined, checkSignedIn, signOut }}>
      {children}
      {isOpen && <SignIn onClose={() => setIsOpen(false)} onSignedIn={value => { save(value); setIsOpen(false) }} />}
    </AuthContext.Provider>
  )
}
