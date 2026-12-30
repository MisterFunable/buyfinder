import { CurrencyProvider } from '../store/CurrencyContext'
import { ToastProvider } from '../store/ToastContext'
import { ShopsProvider } from "../store/ShopsContext"
import { ClickProvider } from './ClickContext'
import { NsfwProvider } from './NsfwContext'
import { AuthProvider } from './AuthContext'

export const StoreProvider = ({ children }: { children: React.ReactNode }) => (
  <ClickProvider>
    <NsfwProvider>
      <CurrencyProvider>
        <ToastProvider>
          <ShopsProvider>
            <AuthProvider>
              {children}
            </AuthProvider>
          </ShopsProvider>
        </ToastProvider>
      </CurrencyProvider>
    </NsfwProvider>
  </ClickProvider>
)
