import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import Button from '../components/ui/Button'
import { IconCheck } from '../components/icons'

type ConfirmOptions = {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
}

type SuccessOptions = {
  title?: string
  message: string
}

type FeedbackContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>
  success: (options: SuccessOptions | string) => void
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { open: boolean }) | null>(
    null,
  )
  const [successState, setSuccessState] = useState<(SuccessOptions & { open: boolean }) | null>(
    null,
  )
  const resolverRef = useRef<((value: boolean) => void) | null>(null)
  const successTimer = useRef<number | null>(null)

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve
      setConfirmState({ ...options, open: true })
    })
  }, [])

  const success = useCallback((options: SuccessOptions | string) => {
    const payload = typeof options === 'string' ? { message: options } : options
    if (successTimer.current) {
      window.clearTimeout(successTimer.current)
    }
    setSuccessState({ title: payload.title ?? 'Success', message: payload.message, open: true })
    successTimer.current = window.setTimeout(() => {
      setSuccessState(null)
    }, 2800)
  }, [])

  function closeConfirm(result: boolean) {
    setConfirmState(null)
    resolverRef.current?.(result)
    resolverRef.current = null
  }

  const value = useMemo(() => ({ confirm, success }), [confirm, success])

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      {confirmState?.open ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold tracking-tight text-[#0F172A]">{confirmState.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">{confirmState.message}</p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => closeConfirm(false)}>
                {confirmState.cancelLabel ?? 'Cancel'}
              </Button>
              <Button
                variant={confirmState.tone === 'danger' ? 'danger' : 'primary'}
                onClick={() => closeConfirm(true)}
              >
                {confirmState.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {successState?.open ? (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-[#0F172A]/35 p-4">
          <div className="w-full max-w-sm animate-[fadeUp_0.25s_ease] rounded-2xl border border-[#D1FAE5] bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#D1FAE5] text-[#065F46]">
              <IconCheck className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0F172A]">{successState.title}</h3>
            <p className="mt-2 text-sm text-[#64748B]">{successState.message}</p>
            <div className="mt-5">
              <Button
                variant="primary"
                onClick={() => {
                  if (successTimer.current) window.clearTimeout(successTimer.current)
                  setSuccessState(null)
                }}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </FeedbackContext.Provider>
  )
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext)
  if (!ctx) {
    throw new Error('useFeedback must be used within FeedbackProvider')
  }
  return ctx
}
