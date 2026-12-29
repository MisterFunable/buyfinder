import { faCog, faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import NavbarDropdown from './NavbarDropdown'
import Search from './Search'
import { useClick } from '../../store/ClickContext'

const ITEM = 'flex items-center justify-center h-full px-3 text-sm text-black dark:text-white transition-colors hover:no-underline hover:bg-slate-200 hover:dark:bg-gray-600'
const OPEN = 'shadow-inner bg-zinc-50 dark:bg-zinc-800'

export default function Navbar () {
  const { clickTarget } = useClick()
  const router = useRouter()
  const [currDropdown, setCurrDropdown] = useState<null | 'options' | 'search'>(null)

  const isHomePage = router.pathname === '/'

  useEffect(() => {
    if (clickTarget && !clickTarget.closest('#Navbar')) setCurrDropdown(null)
  }, [clickTarget])

  return (
    <nav id="Navbar" className="fixed w-full bg-white dark:bg-zinc-700 z-20">
      <div className="shadow-md">
        <div className="container flex justify-between items-center h-14 mx-auto px-0 md:px-3">
          <h1 className="h-full mr-2 text-xl">
            <Link title="Home page" className="flex items-center h-full pl-4 md:pl-0 hover:no-underline" href="/">
              <span className="text-black dark:text-white">
                buy<span className="font-bold">finder</span>
              </span>
            </Link>
          </h1>
          <Link className={ITEM} href="/figures">Browse</Link>
          {
            !isHomePage && (
              <>
                <button
                  title="Search"
                  className={`${ITEM} sm:hidden ${currDropdown === 'search' ? OPEN : ''}`}
                  onClick={() => setCurrDropdown(prev => prev === 'search' ? null : 'search')}
                >
                  <FontAwesomeIcon icon={faMagnifyingGlass} />
                </button>
                <div className={`${currDropdown === 'search' ? 'block' : 'hidden'} absolute sm:block top-14 right-0 left-0 sm:relative sm:top-auto sm:right-auto sm:left-auto w-full p-2 sm:py-0 bg-zinc-50 dark:bg-zinc-800 sm:bg-white sm:dark:bg-zinc-700`}>
                  <div className="max-w-lg m-auto">
                    <Search />
                  </div>
                </div>
              </>
            )
          }
          <div className="flex-grow" />
          <Link className={ITEM} href="/add" title="Add a figure by hand">
            <FontAwesomeIcon icon={faPlus} />
            <span className="ml-2 hidden sm:inline">Add</span>
          </Link>
          <button
            title="Settings"
            className={`${ITEM} ${currDropdown === 'options' ? OPEN : ''}`}
            onClick={() => setCurrDropdown(prev => prev === 'options' ? null : 'options')}
          >
            <FontAwesomeIcon icon={faCog} />
          </button>
        </div>
      </div>
      <NavbarDropdown isShowing={currDropdown === 'options'} />
    </nav>
  )
}
