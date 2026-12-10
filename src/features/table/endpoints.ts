import Constants from 'expo-constants';

/** Where the server's API lives, and where the guest web page is served. */
export interface Endpoints {
  api: string;
  web: string;
}

/** The ports `npm start` uses here and in ticketsplit-server, for development without an .env. */
const DEV_API_PORT = 3000;
const DEV_WEB_PORT = 8081;

const withoutTrailingSlash = (url: string) => url.replace(/\/+$/, '');

/**
 * `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL` win (set per EAS profile, or in `.env.local`).
 * In development, without them, both live on the machine running Metro: the host the phone already
 * loads the bundle from. A release build without them has no table to open: `null`.
 */
export function resolveEndpoints({
  apiUrl,
  webUrl,
  devHostUri,
  dev,
}: {
  apiUrl?: string;
  webUrl?: string;
  /** `host:port` of Metro, as `Constants.expoConfig.hostUri` reports it. */
  devHostUri?: string | null;
  dev: boolean;
}): Endpoints | null {
  const host = dev && devHostUri ? devHostUri.split(':')[0] : undefined;
  const api = apiUrl?.trim() || (host ? `http://${host}:${DEV_API_PORT}` : undefined);
  const web = webUrl?.trim() || (host ? `http://${host}:${DEV_WEB_PORT}` : undefined);
  return api && web ? { api: withoutTrailingSlash(api), web: withoutTrailingSlash(web) } : null;
}

/** What the QR carries: the guest page of this table. */
export function guestLink(endpoints: Endpoints, code: string): string {
  return `${endpoints.web}/t/${code}`;
}

export const endpoints: Endpoints | null = resolveEndpoints({
  // Read one by one: Expo inlines EXPO_PUBLIC_* only where they are written out in full.
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  webUrl: process.env.EXPO_PUBLIC_WEB_URL,
  // On the web the page is served by Metro itself: its own host is Metro's.
  devHostUri: Constants.expoConfig?.hostUri ?? globalThis.location?.host,
  dev: __DEV__,
});
