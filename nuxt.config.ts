import { execSync } from 'node:child_process'

// Read the project token without an empty-string fallback so unconfigured environments stay uninitialized cleanly.
const rawPosthogToken = process.env.NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN
const posthogToken = rawPosthogToken?.trim() ? rawPosthogToken.trim() : undefined

if (!posthogToken && process.env.NODE_ENV !== 'production') {
  console.warn('NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NUXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured')
}

// Source map upload to PostHog Error Tracking runs only when POSTHOG_PROJECT_ID is set, so builds without a hog login still pass.
const uploadSourceMaps = Boolean(process.env.POSTHOG_PROJECT_ID?.trim())

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },
  ...(uploadSourceMaps ? { sourcemap: { client: 'hidden' as const } } : {}),

  hooks: {
    // Runs hog on the public assets while Nitro builds them. Never run it on .output after the build finishes:
    // Nitro records each public file's size during the build and would serve the changed files cut short.
    'nitro:build:public-assets': (nitro) => {
      if (!uploadSourceMaps) return
      console.log('Running PostHog source map injection and upload...')
      try {
        execSync(`hog error-tracking process "${nitro.options.output.publicDir}" --delete-after --no-fail`, {
          stdio: 'inherit',
        })
      } catch (error) {
        console.error('PostHog source map upload failed:', error)
      }
    },
  },
  modules: ["@nuxtjs/tailwindcss", '@vueuse/nuxt', 'nuxt-icon', '@nuxtjs/i18n', '@nuxtjs/robots', 'nuxt-gtag'],
  css: ["~/assets/css/main.css"],

  i18n: {
    defaultLocale: 'en',
    baseUrl: process.env.BASE_URL,
    locales: [
      {
        language: 'en-US',
        code: 'en',
        name: 'EN',
        file: 'en-US.ts',
      },
      {
        language: 'pt-BR',
        code: 'pt',
        name: 'PT',
        file: 'pt-BR.ts',
      }
    ],
    langDir: 'i18n',
    strategy: 'no_prefix',
    compilation: {
      strictMessage: false,
    },
  },

  routeRules: {
    '/hellos/**': { proxy: 'https://hellos-kappa.vercel.app' },
    '/': { prerender: true }
  },

  runtimeConfig: {
    public: {
      posthog: {
        publicKey: posthogToken,
        host: process.env.NUXT_PUBLIC_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com',
        posthogDefaults: '2025-05-24',
      },
    },
  },

  gtag: {
    enabled: process.env.NODE_ENV === 'production',
    id: 'G-9SPFP9JER1'
  },

  compatibilityDate: '2025-02-24'
});