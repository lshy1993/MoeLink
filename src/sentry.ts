import * as Sentry from '@sentry/vue'
import type { App } from 'vue'

const dsn = import.meta.env.VITE_SENTRY_DSN?.trim()

// DSN 为空时完全跳过初始化，本地开发默认不上报。
export function initSentry(app: App) {
  if (!dsn) return

  Sentry.init({
    app,
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_BUILD_VERSION || undefined,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
  })
}
