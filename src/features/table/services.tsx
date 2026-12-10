import { createContext, use, useMemo, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { endpoints as configuredEndpoints, type Endpoints } from './endpoints';
import { connectLive, type ConnectLive } from './live-table';
import {
  memoryOpenTableStore,
  secureOpenTableStore,
  type OpenTableStore,
} from './open-table-store';
import { createTableApi, type TableApi } from './table-api';

/** What the table feature talks to. The app's are real; tests hand in their own. */
export interface TableServices {
  /** Null when this build was not told where the server is: there is no table to open. */
  endpoints: Endpoints | null;
  api: TableApi | null;
  store: OpenTableStore;
  /** The live connection to an open table, to watch the claims arrive (`TSA-22`). */
  connect: ConnectLive;
  now: () => Date;
}

function appServices(): TableServices {
  return {
    endpoints: configuredEndpoints,
    api: configuredEndpoints ? createTableApi(configuredEndpoints.api) : null,
    store: Platform.OS === 'web' ? memoryOpenTableStore() : secureOpenTableStore,
    connect: connectLive,
    now: () => new Date(),
  };
}

const TableServicesContext = createContext<TableServices | null>(null);

export function TableServicesProvider({
  services,
  children,
}: {
  services: TableServices;
  children: ReactNode;
}) {
  return <TableServicesContext value={services}>{children}</TableServicesContext>;
}

let defaults: TableServices | undefined;

export function useTableServices(): TableServices {
  const provided = use(TableServicesContext);
  return useMemo(() => provided ?? (defaults ??= appServices()), [provided]);
}
