import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { PlatformSettings } from '@/types'
import { getPlatformSettings } from '@/lib/demo-store'
import { OWNER_EMAIL } from '@/lib/config'
import { readStorage, writeStorage } from '@/lib/storage'

interface SettingsContextValue extends PlatformSettings {
  setRegistrationOpen: (open: boolean) => void
  setPlatformToggle: (
    key: 'announcementBroadcast' | 'commentNotifications' | 'reactionNotifications' | 'requirePostApproval',
    value: boolean,
  ) => void
  /** Merge an arbitrary subset of settings (used by §25 / §31 pages). */
  setFields: (patch: Partial<PlatformSettings>) => void
}

interface StoredAccount {
  id: string
  email: string
}

function isOwnerSession() {
  const sessionId = readStorage<string | null>('session', null)
  const accounts = readStorage<StoredAccount[]>('accounts', [])
  const current = accounts.find((account) => account.id === sessionId)
  return current?.email.trim().toLowerCase() === OWNER_EMAIL
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PlatformSettings>(() =>
    getPlatformSettings(),
  )

  const updateSettings = useCallback((patch: Partial<PlatformSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch }
      writeStorage('settings', next)
      return next
    })
  }, [])

  const setRegistrationOpen = useCallback(
    (open: boolean) => {
      if (!isOwnerSession()) {
        throw new Error('Owner-only: রেজিস্ট্রেশন তালা শুধু Owner বদলাতে পারবেন।')
      }
      updateSettings({ registrationOpen: open })
    },
    [updateSettings],
  )

  const setPlatformToggle = useCallback(
    (
      key: 'announcementBroadcast' | 'commentNotifications' | 'reactionNotifications' | 'requirePostApproval',
      value: boolean,
    ) => {
      updateSettings({ [key]: value })
    },
    [updateSettings],
  )

  const setFields = useCallback(
    (patch: Partial<PlatformSettings>) => {
      updateSettings(patch)
    },
    [updateSettings],
  )

  const value = useMemo<SettingsContextValue>(
    () => ({ ...settings, setRegistrationOpen, setPlatformToggle, setFields }),
    [settings, setRegistrationOpen, setPlatformToggle, setFields],
  )

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) {
    throw new Error('useSettings must be used inside <SettingsProvider>')
  }
  return context
}
