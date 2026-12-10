/**
 * What the app tells PostHog (TSA-25, TSA-27): its crashes, and the few events the go-to-store
 * metric counts. Nothing else leaves the phone: no screens, no taps, no person profiles.
 *
 * Properties are counts and kinds only. Never a name, an amount, a bill title or a table code: the
 * code is the table's key (anyone who has it can join), so it must not reach a third party.
 */
export interface AnalyticsEvents {
  /** The host opened a table (TSA-20). */
  session_created: { lines: number; people: number };
  /** A guest opened the table's page (TSA-21: when the page has loaded the table). */
  guest_opened: Record<string, never>;
  /** A guest finished their part (TSA-21: when they confirm what they took). */
  guest_finished: { claimedLines: number };
}
export type AnalyticsEvent = keyof AnalyticsEvents;

/** Where an error was caught, so reports can be told apart without reading the stack. */
export type ErrorSource = 'render' | 'uncaught' | 'unhandled-rejection' | 'handled';

export interface Analytics {
  track<E extends AnalyticsEvent>(event: E, properties: AnalyticsEvents[E]): void;
  captureError(error: unknown, source: ErrorSource): void;
}

/** The part of the PostHog client the facade uses: tests hand in a fake. */
export interface AnalyticsClient {
  capture(event: string, properties?: Record<string, string | number | boolean>): void;
  captureException(error: unknown, properties?: Record<string, string>): void;
}

/** Sends nothing: builds without a key (development, tests, forks of the repository). */
export const noopAnalytics: Analytics = {
  track: () => undefined,
  captureError: () => undefined,
};

export function createAnalytics(client: AnalyticsClient): Analytics {
  return {
    track(event, properties) {
      client.capture(event, properties);
    },
    captureError(error, source) {
      client.captureException(error, { source });
    },
  };
}

/** Calls made before the client has loaded wait in order; past this many, the oldest are dropped. */
export const DEFERRED_QUEUE_LIMIT = 100;

/**
 * A client that loads on demand. PostHog's SDK is about 600 KB of JavaScript before compression,
 * and the guest page should not wait for it: it arrives in its own chunk, after the page. Calls
 * made meanwhile are replayed in order once it is there; if it never loads, they are dropped.
 */
export function deferredClient(load: () => Promise<AnalyticsClient>): AnalyticsClient {
  let client: AnalyticsClient | null = null;
  let waiting: ((client: AnalyticsClient) => void)[] | null = [];

  load().then(
    (loaded) => {
      client = loaded;
      const calls = waiting ?? [];
      waiting = null;
      for (const call of calls) call(loaded);
    },
    () => {
      waiting = null;
    },
  );

  const run = (call: (client: AnalyticsClient) => void) => {
    if (client) return call(client);
    if (!waiting) return;
    if (waiting.length >= DEFERRED_QUEUE_LIMIT) waiting.shift();
    waiting.push(call);
  };

  return {
    capture: (event, properties) => run((c) => c.capture(event, properties)),
    captureException: (error, properties) => run((c) => c.captureException(error, properties)),
  };
}

export interface AnalyticsConfig {
  apiKey: string;
  host: string;
}

/** PostHog's EU cloud: the launch market is Spain, and the data stays in the EU. */
export const DEFAULT_HOST = 'https://eu.i.posthog.com';

/** Null without a key: analytics are off unless a build is given one. */
export function analyticsConfig(env: {
  apiKey: string | undefined;
  host: string | undefined;
}): AnalyticsConfig | null {
  const apiKey = env.apiKey?.trim();
  if (!apiKey) return null;
  return { apiKey, host: env.host?.trim() || DEFAULT_HOST };
}
