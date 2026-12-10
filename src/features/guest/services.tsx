import { createContext, use, useMemo, type ReactNode } from 'react';

import { endpoints as configuredEndpoints, type Endpoints } from '@/features/table/endpoints';
import { connectLive, type ConnectLive } from '@/features/table/live-table';

import { createGuestApi, type GuestApi } from './guest-api';
import { browserSeatStore, type SeatStore } from './seat-store';

/** What the guest page talks to. The page's are real; tests hand in their own. */
export interface GuestServices {
  /** Null when this build was not told where the server is. */
  endpoints: Endpoints | null;
  api: GuestApi | null;
  seats: SeatStore;
  connect: ConnectLive;
}

function pageServices(): GuestServices {
  return {
    endpoints: configuredEndpoints,
    api: configuredEndpoints ? createGuestApi(configuredEndpoints.api) : null,
    seats: browserSeatStore(),
    connect: connectLive,
  };
}

const GuestServicesContext = createContext<GuestServices | null>(null);

export function GuestServicesProvider({
  services,
  children,
}: {
  services: GuestServices;
  children: ReactNode;
}) {
  return <GuestServicesContext value={services}>{children}</GuestServicesContext>;
}

let defaults: GuestServices | undefined;

export function useGuestServices(): GuestServices {
  const provided = use(GuestServicesContext);
  return useMemo(() => provided ?? (defaults ??= pageServices()), [provided]);
}
