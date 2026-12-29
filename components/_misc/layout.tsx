import Link from "next/link"
import Navbar from "../Navbar"
import Toast from "./Toast"
import CrawlerNotice from "./CrawlerNotice"
import { useClick } from "../../store/ClickContext"

export default function Layout ({ children }: { children: React.ReactNode }) {
  const { updateClickTarget } = useClick()

  return (
    <div className="relative flex flex-col min-h-s-screen h-full bg-zinc-100 dark:bg-zinc-900" onClick={updateClickTarget}>
      <Navbar />
      <main className="flex-grow flex flex-col min-h-[calc(100vh-6.5rem)] min-h-[calc(100svh-6.5rem)] h-full mt-14">
        <CrawlerNotice />
        {children}
      </main>
      <footer className="w-full h-max shadow-md text-sm bg-white dark:bg-zinc-800 z-10">
        <ul className="container flex flex-wrap justify-center items-center h-full m-auto p-2 gap-4 text-center">
          <li><Link href="/about">About</Link></li>
          <li><a href="https://github.com/Alheak/buyfinder" target="_blank" rel="noreferrer">Based on buyfinder by Alheak</a></li>
          <li><a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a></li>
        </ul>
      </footer>
      <Toast />
    </div>
  )
}
