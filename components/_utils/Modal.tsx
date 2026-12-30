import { useEffect, useRef } from "react"
import { faClose } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"

export default function Modal ({ children, title, onClose }: { children: React.ReactNode, title: string, onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)

  // The browser handles the focus and the Escape key
  useEffect(() => {
    const element = dialog.current

    element?.showModal()

    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className="m-auto w-full max-w-2xl rounded-lg bg-zinc-50 p-0 text-black shadow-xl backdrop:bg-zinc-900/75 dark:bg-zinc-800 dark:text-white"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === dialog.current) onClose() }}
    >
      <div className="flex max-h-[calc(100dvh-4rem)] flex-col">
        <h2 className="flex items-center justify-between bg-white py-2 pl-4 pr-2 text-lg font-bold shadow-md dark:bg-zinc-700">
          {title}
          <button title="Close the window" className="pressable h-10 w-10 rounded-md" onClick={onClose}>
            <FontAwesomeIcon icon={faClose} />
          </button>
        </h2>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </dialog>
  )
}
