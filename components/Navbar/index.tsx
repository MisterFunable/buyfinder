import { faCog, faMagnifyingGlass, faPlus, faStore } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import NavbarDropdown from './NavbarDropdown'
import Search from './Search'
import { useClick } from '../../store/ClickContext'
import { useAuth } from '../../store/AuthContext'

const ITEM = 'flex items-center justify-center h-full px-1.5 text-black dark:text-white transition-colors hover:no-underline hover:bg-slate-200 hover:dark:bg-gray-600 sm:px-3'
const OPEN = 'shadow-inner bg-zinc-50 dark:bg-zinc-800'

export default function Navbar () {
  const { clickTarget } = useClick()
  const router = useRouter()
  const { user, checkSignedIn } = useAuth()
  const [currDropdown, setCurrDropdown] = useState<null | 'options' | 'search'>(null)

  const isHomePage = router.pathname === '/'

  useEffect(() => {
    if (clickTarget && !clickTarget.closest('#Navbar')) setCurrDropdown(null)
  }, [clickTarget])

  useEffect(() => setCurrDropdown(null), [router.asPath])

  const linkClass = (href: string) => `${ITEM} ${router.pathname === href ? 'font-bold' : ''}`
  const toggle = (dropdown: 'options' | 'search') => setCurrDropdown(prev => prev === dropdown ? null : dropdown)

  return (
    <nav id="Navbar" className="fixed z-20 w-full bg-white shadow-md dark:bg-zinc-700" onKeyDown={(e) => { if (e.key === 'Escape') setCurrDropdown(null) }}>
      <div className="page flex h-14 items-center">
        <Link title="Home page" className="mr-1 flex h-full items-center text-xl text-black hover:no-underline dark:text-white sm:mr-3" href="/">
          <span>buy<span className="font-bold">finder</span></span>
        </Link>
        <Link className={linkClass('/figures')} aria-current={router.pathname === '/figures' ? 'page' : undefined} href="/figures">Browse</Link>
        <Link className={linkClass('/stores')} aria-current={router.pathname === '/stores' ? 'page' : undefined} href="/stores" title="Where to buy figures" aria-label="Stores">
          {/* Font Awesome's styles come later and undo "sm:hidden" on the icon itself */}
          <span className="sm:hidden"><FontAwesomeIcon icon={faStore} /></span>
          <span className="hidden sm:inline">Stores</span>
        </Link>
        {
          isHomePage ? <div className="flex-1" /> : (
            <>
              <div className={`${currDropdown === 'search' ? 'block' : 'hidden'} absolute inset-x-0 top-14 bg-zinc-50 p-2 shadow-md dark:bg-zinc-800 sm:static sm:block sm:flex-1 sm:bg-transparent sm:px-4 sm:py-0 sm:shadow-none sm:dark:bg-transparent`}>
                <div className="mx-auto max-w-lg"><Search /></div>
              </div>
              <div className="flex-1 sm:hidden" />
              <button
                title="Search"
                aria-expanded={currDropdown === 'search'}
                className={`${ITEM} sm:hidden ${currDropdown === 'search' ? OPEN : ''}`}
                onClick={() => toggle('search')}
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} />
              </button>
            </>
          )
        }
        <Link className={linkClass('/add')} aria-current={router.pathname === '/add' ? 'page' : undefined} href="/add" title="Add a figure by hand">
          <FontAwesomeIcon icon={faPlus} />
          <span className="ml-2 hidden sm:inline">Add</span>
        </Link>
        {user === null && <button className={`${ITEM} whitespace-nowrap`} onClick={checkSignedIn}>Sign in</button>}
        <button
          title="Settings"
          aria-expanded={currDropdown === 'options'}
          className={`${ITEM} ${currDropdown === 'options' ? OPEN : ''}`}
          onClick={() => toggle('options')}
        >
          <FontAwesomeIcon icon={faCog} />
        </button>
      </div>
      {currDropdown === 'options' && <NavbarDropdown />}
    </nav>
  )
}
