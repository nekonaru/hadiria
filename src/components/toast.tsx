'use client'

import { createContext, useCallback, useContext, useRef, useState } from 'react'

export interface ToastOptions {
  actionLabel?: string
  onAction?: () => void
  duration?: number
}

interface ToastItem {
  id: number
  message: string
  actionLabel?: string
  onAction?: () => void
}

const ToastContext = createContext<(message: string, options?: ToastOptions) => void>(() => {})

export function useToast(): (message: string, options?: ToastOptions) => void {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const id = nextId.current++
      setToasts((current) => [...current.slice(-2), { id, message, actionLabel: options.actionLabel, onAction: options.onAction }])
      window.setTimeout(() => dismiss(id), options.duration ?? (options.actionLabel ? 8000 : 5000))
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div key={toast.id} className="toast toast-item" role="status">
            <span>{toast.message}</span>
            {toast.actionLabel ? (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  toast.onAction?.()
                  dismiss(toast.id)
                }}
              >
                {toast.actionLabel}
              </button>
            ) : null}
            <button
              type="button"
              className="toast-close"
              aria-label="Tutup notifikasi"
              onClick={() => dismiss(toast.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
