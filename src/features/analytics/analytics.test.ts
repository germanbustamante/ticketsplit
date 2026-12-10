import {
  analyticsConfig,
  createAnalytics,
  DEFAULT_HOST,
  DEFERRED_QUEUE_LIMIT,
  deferredClient,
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

  it('is a live facade in a build with a key, without loading PostHog up front', () => {
    process.env.EXPO_PUBLIC_POSTHOG_KEY = 'phc_test';
    const { analytics, noop, PostHog } = load();

    expect(analytics).not.toBe(noop);
    expect(PostHog).not.toHaveBeenCalled();
  });
});

describe('createPostHogClient', () => {
  afterEach(() => jest.resetModules());

  it('starts PostHog anonymous, without GeoIP and capturing nothing but crashes', () => {
    const PostHog = jest.fn(() => fakeClient());
    jest.doMock('posthog-react-native', () => ({ __esModule: true, default: PostHog }));
    jest.isolateModules(() => {
      jest
        .requireActual<typeof import('./posthog-client')>('./posthog-client')
        .createPostHogClient({ apiKey: 'phc_test', host: DEFAULT_HOST });
    });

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

describe('deferredClient', () => {
  function loader() {
    let resolve!: (client: AnalyticsClient) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<AnalyticsClient>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { load: () => promise, resolve, reject };
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('replays what was sent before the client loaded, in order, then sends straight away', async () => {
    const { load, resolve } = loader();
    const client = fakeClient();
    const deferred = deferredClient(load);

    deferred.capture('guest_opened', {});
    deferred.captureException('boom', { source: 'uncaught' });
    expect(client.capture).not.toHaveBeenCalled();

    resolve(client);
    await settle();
    expect(client.capture).toHaveBeenCalledWith('guest_opened', {});
    expect(client.captureException).toHaveBeenCalledWith('boom', { source: 'uncaught' });
    expect(client.capture.mock.invocationCallOrder[0]).toBeLessThan(
      client.captureException.mock.invocationCallOrder[0]!,
    );

    deferred.capture('guest_finished', { claimedLines: 1 });
    expect(client.capture).toHaveBeenLastCalledWith('guest_finished', { claimedLines: 1 });
  });

  it('keeps only the newest calls while it waits', async () => {
    const { load, resolve } = loader();
    const client = fakeClient();
    const deferred = deferredClient(load);

    for (let n = 0; n < DEFERRED_QUEUE_LIMIT + 5; n++) deferred.capture(`event-${n}`);
    resolve(client);
    await settle();

    expect(client.capture).toHaveBeenCalledTimes(DEFERRED_QUEUE_LIMIT);
    expect(client.capture.mock.calls[0]?.[0]).toBe('event-5');
  });

  it('drops everything when the client never loads', async () => {
    const { load, reject } = loader();
    const deferred = deferredClient(load);
    deferred.capture('guest_opened', {});

    reject(new Error('offline'));
    await settle();

    expect(() => deferred.capture('guest_finished', { claimedLines: 1 })).not.toThrow();
  });
});
