"use client"

import type { ReactNode } from "react"
import { useEffect } from "react"
import { ThemeProvider } from "@/components/theme-provider"
import { LanguageProvider } from "@/app/context/LanguageContext"
import { AuthProvider } from "@/app/context/AuthContext"
import { CartProvider } from "@/app/context/CartContext"
import { NotificationProvider } from "@/app/context/NotificationContext"
import ErrorBoundary from "@/components/error-boundary"
import { ServiceWorkerRegistration, OfflineIndicator } from "@/components/pwa/service-worker-registration"
import { Toaster } from "@/components/ui/sonner"
import api from "@/app/lib/api"
import { reportClientError } from "@/app/lib/error-telemetry"

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'test') return

    // Preload CSRF token cookie + header token so all POST/PUT/DELETE calls work.
    api.ensureCsrfToken().catch(() => {
      // If CSRF endpoint is down, requests will fail and be shown to the user.
    })
  }, [])

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return

    const onWindowError = (event: ErrorEvent) => {
      const fallback = new Error(event.message || 'Unhandled window error')
      reportClientError(event.error ?? fallback, {
        source: 'window-error',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      })
    }

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      reportClientError(event.reason, {
        source: 'unhandledrejection',
      })
    }

    window.addEventListener('error', onWindowError)
    window.addEventListener('unhandledrejection', onUnhandledRejection)

    return () => {
      window.removeEventListener('error', onWindowError)
      window.removeEventListener('unhandledrejection', onUnhandledRejection)
    }
  }, [])

  return (
    <ErrorBoundary>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        <LanguageProvider>
          <AuthProvider>
            <CartProvider>
              <NotificationProvider>
                {children}
                <Toaster />
                <ServiceWorkerRegistration />
                <OfflineIndicator />
              </NotificationProvider>
            </CartProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
