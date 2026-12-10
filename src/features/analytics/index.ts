import PostHog from 'posthog-react-native';

import {
  analyticsConfig,
  createAnalytics,
  noopAnalytics,
  type Analytics,
  type AnalyticsConfig,
} from './analytics';

export type { Analytics, AnalyticsEvent, AnalyticsEvents, ErrorSource } from './analytics';

/**
 * Privacy first: anonymous events only (no person profiles, no GeoIP), nothing captured on its own
 * except crashes (no taps, screens, app lifecycle, session replay or console logs).
 */
function postHog({ apiKey, host }: AnalyticsConfig): PostHog {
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

// EXPO_PUBLIC_* are inlined at build time; written out in full so Expo can find them.
const config = analyticsConfig({
  apiKey: process.env.EXPO_PUBLIC_POSTHOG_KEY,
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST,
});

/** The app's analytics: PostHog when the build has a key, otherwise nothing is sent. */
export const analytics: Analytics = config ? createAnalytics(postHog(config)) : noopAnalytics;
