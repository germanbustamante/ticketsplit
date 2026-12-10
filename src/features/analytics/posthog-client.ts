import PostHog from 'posthog-react-native';

import type { AnalyticsClient, AnalyticsConfig } from './analytics';

/**
 * Privacy first: anonymous events only (no person profiles, no GeoIP), nothing captured on its own
 * except crashes (no taps, screens, app lifecycle, session replay or console logs).
 *
 * Only `index.ts` imports this module, and only with `import()`: on the web, PostHog's SDK is then
 * a chunk of its own that the guest page never waits for (TSA-31).
 */
export function createPostHogClient({ apiKey, host }: AnalyticsConfig): AnalyticsClient {
  return new PostHog(apiKey, {
    host,
    personProfiles: 'never',
    disableGeoip: true,
    captureAppLifecycleEvents: false,
    enableSessionReplay: false,
    errorTracking: {
      autocapture: { uncaughtExceptions: true, unhandledRejections: true, console: false },
    },
  });
}
