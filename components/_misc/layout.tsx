import Link from "next/link"
import Navbar from "../Navbar"
import Toast from "./Toast"
import CrawlerNotice from "./CrawlerNotice"
import { useClick } from "../../store/ClickContext"

export default function Layout ({ children }: { children: React.ReactNode }) {
  const { updateClickTarget } = useClick()

  return (
    <div className="relative flex flex-col min-h-s-screen" onClick={updateClickTarget}>
      <Navbar />
      <main className="mt-14 flex flex-grow flex-col pb-12">
        <CrawlerNotice />
        {children}
      </main>
      <footer className="bg-white text-sm shadow-md dark:bg-zinc-800">
        <ul className="page flex flex-wrap items-center justify-center gap-x-6 gap-y-2 py-4">
          <li><Link href="/stores">Stores</Link></li>
          <li><Link href="/about">About</Link></li>
          <li><Link href="/privacy">Privacy</Link></li>
          <li><a href="https://github.com/Alheak/buyfinder" target="_blank" rel="noreferrer">Based on buyfinder by Alheak</a></li>
          <li><a href="https://github.com/MisterFunable/buyfinder" target="_blank" rel="noreferrer">Source code</a></li>
          <li><a href="https://mechenable.com">Metal Build manuals</a></li>
          <li><a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a></li>
        </ul>
      </footer>
      <Toast />
    </div>
  )
}
