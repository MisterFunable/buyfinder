export default function Toggle ({ children, checked, action }: { children: React.ReactNode, checked: boolean, action: () => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2">
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={action} />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full bg-zinc-400 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-sky-700 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 peer-focus-visible:ring-offset-2 dark:bg-zinc-600 dark:ring-offset-zinc-800"
      />
      <span>{children}</span>
    </label>
  )
}
