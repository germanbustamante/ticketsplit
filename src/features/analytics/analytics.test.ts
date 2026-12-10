import {
  analyticsConfig,
  createAnalytics,
  DEFAULT_HOST,
  noopAnalytics,
  type AnalyticsClient,
} from './analytics';

function fakeClient() {
  return {
    capture: jest.fn<void, Parameters<AnalyticsClient['capture']>>(),
    captureException: jest.fn<void, Parameters<AnalyticsClient['captureException']>>(),
  };
}

describe('analyticsConfig', () => {
  it('is off without a key', () => {
    expect(analyticsConfig({ apiKey: undefined, host: undefined })).toBeNull();
    expect(analyticsConfig({ apiKey: '  ', host: 'https://example.com' })).toBeNull();
  });

  it('defaults to the EU cloud', () => {
    expect(analyticsConfig({ apiKey: 'phc_test', host: undefined })).toEqual({
      apiKey: 'phc_test',
      host: DEFAULT_HOST,
    });
    expect(DEFAULT_HOST).toBe('https://eu.i.posthog.com');
  });

  it('takes another host', () => {
    expect(analyticsConfig({ apiKey: ' phc_test ', host: 'https://ph.example.com' })).toEqual({
      apiKey: 'phc_test',
      host: 'https://ph.example.com',
    });
  });
});

describe('createAnalytics', () => {
  it('sends an event with its properties as they are', () => {
    const client = fakeClient();
    createAnalytics(client).track('session_created', { lines: 4, people: 3 });

    expect(client.capture).toHaveBeenCalledWith('session_created', { lines: 4, people: 3 });
  });

  it('sends an error with where it was caught', () => {
    const client = fakeClient();
    const error = new Error('boom');
    createAnalytics(client).captureError(error, 'render');

    expect(client.captureException).toHaveBeenCalledWith(error, { source: 'render' });
  });
});

describe('noopAnalytics', () => {
  it('accepts every call and sends nothing', () => {
    expect(() => {
      noopAnalytics.track('guest_opened', {});
      noopAnalytics.track('guest_finished', { claimedLines: 2 });
      noopAnalytics.captureError(new Error('boom'), 'handled');
    }).not.toThrow();
  });
});

describe('analytics', () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
    jest.resetModules();
  });

  /** The module as a fresh build would load it, with the environment as the test left it. */
  function load() {
    const PostHog = jest.fn(() => fakeClient());
    jest.doMock('posthog-react-native', () => ({ __esModule: true, default: PostHog }));
    let loaded!: { analytics: unknown; noop: unknown };
    jest.isolateModules(() => {
      loaded = {
        analytics: jest.requireActual<typeof import('./index')>('./index').analytics,
        noop: jest.requireActual<typeof import('./analytics')>('./analytics').noopAnalytics,
      };
    });
    return { ...loaded, PostHog };
  }

  it('is the no-op in a build without a key', () => {
    delete process.env.EXPO_PUBLIC_POSTHOG_KEY;
    const { analytics, noop, PostHog } = load();

    expect(analytics).toBe(noop);
    expect(PostHog).not.toHaveBeenCalled();
  });

  it('starts PostHog anonymous, without GeoIP and capturing nothing but crashes', () => {
    process.env.EXPO_PUBLIC_POSTHOG_KEY = 'phc_test';
    const { PostHog } = load();

    expect(PostHog).toHaveBeenCalledWith('phc_test', {
      host: DEFAULT_HOST,
      personProfiles: 'never',
      disableGeoip: true,
      captureAppLifecycleEvents: false,
      enableSessionReplay: false,
      errorTracking: {
        autocapture: { uncaughtExceptions: true, unhandledRejections: true, console: false },
      },
    });
  });
});
