import { useState, useRef, useCallback, createContext, useContext } from "react"

export interface ToastAction {
  label: string
  run: () => void
}

const useToastController = () => {
  const [text, setText] = useState('')
  const [type, setType] = useState('info')
  const [action, setAction] = useState<ToastAction | null>(null)
  const [hidden, setHidden] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const hideToast = useCallback(() => {
    clearTimeout(timer.current)
    setHidden(true)
  }, [])

  const updateToast = useCallback((newText: string, newType: 'info' | 'success' | 'error', newAction?: ToastAction) => {
    clearTimeout(timer.current)
    setText(newText)
    setType(newType)
    setAction(newAction || null)
    setHidden(false)

    timer.current = setTimeout(() => setHidden(true), newAction ? 8000 : 5000)
  }, [])

  return { text, type, action, hidden, updateToast, hideToast }
}

const ToastContext = createContext<ReturnType<typeof useToastController>>({
  text: '',
  type: '',
  action: null,
  hidden: true,
  updateToast: () => {},
  hideToast: () => {}
})

export const ToastProvider = ({ children }: { children: React.ReactNode }) => (
  <ToastContext.Provider value={useToastController()}>
    {children}
  </ToastContext.Provider>
)

export const useToast = () => useContext(ToastContext)
