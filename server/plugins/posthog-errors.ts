import { defineNitroPlugin } from '#imports'
import { useServerPostHog } from '../utils/posthog'

export default defineNitroPlugin((nitroApp) => {
  // Create the client when the server starts so process-level exception autocapture is active before the first request
  const posthog = useServerPostHog()
  if (!posthog) return

  // Nitro catches errors thrown while rendering or handling a request, so the process-level handlers never see them
  nitroApp.hooks.hook('error', async (error, context) => {
    posthog.captureException(error, {
      properties: {
        path: context?.event?.path,
        method: context?.event?.method,
      },
    })
    await posthog.flush().catch(() => {})
  })
})
