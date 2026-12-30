import { useId, useState } from "react"

// Opens on hover, on focus and on touch
export default function Tooltip ({ children, info }: { children: React.ReactNode, info: string }) {
  const id = useId()
  const [isShowing, setIsShowing] = useState(false)

  return (
    <span className="relative inline-flex" onMouseEnter={() => setIsShowing(true)} onMouseLeave={() => setIsShowing(false)}>
      <button
        type="button"
        aria-describedby={id}
        className="cursor-help"
        onFocus={() => setIsShowing(true)}
        onBlur={() => setIsShowing(false)}
        onClick={() => setIsShowing(true)}
      >
        {children}
      </button>
      <span
        id={id}
        role="tooltip"
        className={`absolute left-0 top-full z-20 mt-1 w-max max-w-[16rem] rounded-lg bg-slate-700 px-3 py-2 text-left text-sm text-white shadow-lg ${isShowing ? '' : 'hidden'}`}
      >
        {info}
      </span>
    </span>
  )
}
