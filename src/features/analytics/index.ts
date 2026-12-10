import {
  analyticsConfig,
  createAnalytics,
  deferredClient,
  noopAnalytics,
  type Analytics,
} from './analytics';

export type { Analytics, AnalyticsEvent, AnalyticsEvents, ErrorSource } from './analytics';

// EXPO_PUBLIC_* are inlined at build time; written out in full so Expo can find them.
const config = analyticsConfig({
  apiKey: process.env.EXPO_PUBLIC_POSTHOG_KEY,
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST,
});

/**
 * The app's analytics: PostHog when the build has a key, otherwise nothing is sent and its SDK is
 * never loaded. An uncaught error in the first moments, before the SDK is there, is not reported.
 */
export const analytics: Analytics = config
  ? createAnalytics(
      deferredClient(() =>
        import('./posthog-client').then(({ createPostHogClient }) => createPostHogClient(config)),
      ),
    )
  : noopAnalytics;
