import { useToast } from "../../store/ToastContext"

const COLORS: { [type: string]: string } = {
  info: 'bg-sky-700',
  success: 'bg-green-700',
  error: 'bg-red-700'
}

export default function Toast () {
  const { text, type, action, hidden, hideToast } = useToast()

  return (
    <div
      role="status"
      className={`toast fixed top-16 left-1/2 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-xl px-4 py-3 text-white shadow-xl sm:max-w-md ${COLORS[type] || COLORS.info} ${hidden ? 'toast-hidden' : ''} z-30`}
    >
      <span>{text}</span>
      {
        !!action && (
          <button className="shrink-0 font-bold underline underline-offset-4" onClick={() => { action.run(); hideToast() }}>
            {action.label}
          </button>
        )
      }
    </div>
  )
}
