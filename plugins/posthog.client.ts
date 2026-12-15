import { defineNuxtPlugin, useRuntimeConfig } from '#imports'
import posthog from 'posthog-js'
import type { PostHog, PostHogInterface } from 'posthog-js'

export default defineNuxtPlugin((nuxtApp) => {
  const runtimeConfig = useRuntimeConfig()
  const rawKey = runtimeConfig.public.posthog?.publicKey
  const publicKey = typeof rawKey === 'string' && rawKey.trim() ? rawKey.trim() : undefined

  // Leave the client uninitialized when the token is missing instead of passing an empty key, and log an error in development.
  if (!publicKey) {
    if (import.meta.env.DEV) {
      console.error(
        'NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured',
      )
    }
    return { provide: { posthog: undefined as PostHog | undefined } }
  }

  // Skip PostHog in development so local analytics and exceptions don't reach the production project
  if (import.meta.env.DEV) {
    return { provide: { posthog: undefined as PostHog | undefined } }
  }

  const host = String(runtimeConfig.public.posthog.host || 'https://us.i.posthog.com')

  const posthogClient = posthog.init(publicKey, {
    api_host: host,
    // The PostHog app for the region in NUXT_PUBLIC_POSTHOG_HOST
    ui_host: host.includes('eu.') ? 'https://eu.posthog.com' : 'https://us.posthog.com',
    defaults: runtimeConfig.public.posthog.posthogDefaults as any,
    // Capture uncaught window errors and unhandled promise rejections; Vue errors are captured by the vue:error hook below
    capture_exceptions: true,
    // Structured logs sent with posthog.logger; console output is not captured
    logs: {
      serviceName: 'portfolio-web',
      environment: import.meta.env.MODE,
    },
    loaded: (posthog: PostHogInterface) => {
      if (import.meta.env.MODE === 'development') posthog.debug()
    },
  })

  posthogClient.logger.info('app started', { user_agent_mobile: /Mobi/i.test(navigator.userAgent) })

  nuxtApp.hook('vue:error', (error) => {
    posthogClient.captureException(error)
  })

  return {
    provide: {
      posthog: posthogClient as PostHog,
    },
  }
})
