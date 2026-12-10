import { act, fireEvent, screen } from '@testing-library/react-native';
import { SESSION_EVENTS, type CreateSessionResponse } from '@ticketsplit/contract';
import type { Bill } from '@ticketsplit/split-core';
import { Alert, type AlertButton } from 'react-native';

import { emptyBill } from '@/domain/bill-editing';
import { analytics } from '@/features/analytics';
import { memoryOpenTableStore, type OpenTableStore } from '@/features/table/open-table-store';
import { TableServicesProvider, type TableServices } from '@/features/table/services';
import { TableApiError, type TableApi } from '@/features/table/table-api';
import { t } from '@/i18n';
import { renderWithBill } from '@/test/bill-editor';
import { fakeConnect, sessionView } from '@/test/live-table';

import { TableScreen } from './index';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { replace: jest.fn() },
}));
const { router } = jest.requireMock('expo-router') as { router: { replace: jest.Mock } };
jest.mock('react-native-qrcode-svg', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: ({ value }: { value: string }) => <Text>{`QR ${value}`}</Text>,
  };
});
const network = { isConnected: true as boolean | undefined };
jest.mock('expo-network', () => ({ useNetworkState: () => network }));

const NOW = new Date('2026-12-10T20:00:00.000Z');
const code = 'AbC_123-xyzAbC_123-xyz';
const created: CreateSessionResponse = {
  code,
  hostToken: 'host-token',
  expiresAt: '2026-12-11T20:00:00.000Z',
};

const bill: Bill = {
  ...emptyBill('b1', 'Bodeguita', '2026-12-10T21:00:00.000Z'),
  people: [{ id: 'ana', name: 'Ana' }],
  lines: [{ id: 'beer', description: 'Cerveza', quantity: 3, totalCents: 750 }],
  assignments: { beer: { ana: 1 } },
};

function fakeApi(): jest.Mocked<TableApi> {
  return {
    open: jest.fn<Promise<CreateSessionResponse>, Parameters<TableApi['open']>>(
      async () => created,
    ),
    close: jest.fn<Promise<void>, Parameters<TableApi['close']>>(async () => {}),
  };
}

async function renderTable({
  api = fakeApi(),
  store = memoryOpenTableStore(),
  endpoints = { api: 'http://api', web: 'http://web' },
  forBill = bill,
}: {
  api?: jest.Mocked<TableApi>;
  store?: OpenTableStore;
  endpoints?: TableServices['endpoints'];
  forBill?: Bill;
} = {}) {
  const sockets = fakeConnect();
  const services: TableServices = {
    api,
    store,
    endpoints,
    connect: sockets.connect,
    now: () => NOW,
  };
  const utils = await renderWithBill(
    <TableServicesProvider services={services}>
      <TableScreen />
    </TableServicesProvider>,
    forBill,
  );
  // The open table is read from the store once, asynchronously.
  await act(async () => {});
  return { ...utils, editor: utils.store, api, store, sockets };
}

/** The table as the server sends it once Ana took two beers and Marta, a new guest, one. */
const claimed = sessionView({
  code,
  version: 4,
  people: [
    { id: 'ana', name: 'Ana', joined: true },
    { id: 'marta', name: 'Marta', joined: true },
  ],
  lines: bill.lines,
  assignments: { beer: { ana: 2, marta: 1 } },
  split: {
    shares: [
      { personId: 'ana', subtotalCents: 500, tipCents: 0, totalCents: 500 },
      { personId: 'marta', subtotalCents: 250, tipCents: 0, totalCents: 250 },
    ],
    linesTotalCents: 750,
    unassignedCents: 0,
    unassignedLineIds: [],
    tipCents: 0,
    grandTotalCents: 750,
  },
});

async function openTableWithClaims(api = fakeApi()) {
  const store = memoryOpenTableStore();
  await store.set('b1', created);
  const rendered = await renderTable({ api, store });
  await rendered.sockets.socket.fire('connect');
  await rendered.sockets.socket.fire(SESSION_EVENTS.updated, claimed);
  return rendered;
}

const confirmBring = async () => {
  await fireEvent.press(screen.getByTestId('bring-claims'));
  const buttons: AlertButton[] = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] ?? [];
  await act(async () => buttons.find((b) => b.style !== 'cancel')?.onPress?.());
};

const confirmLastAlert = async () => {
  const buttons: AlertButton[] = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] ?? [];
  await act(async () => buttons.find((b) => b.style === 'destructive')?.onPress?.());
};

beforeEach(() => {
  network.isConnected = true;
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  router.replace.mockClear();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('TableScreen', () => {
  it('opens the table with the bill and shows its QR, its link and until when it is open', async () => {
    const { api, store } = await renderTable();
    expect(screen.queryByTestId('table-qr')).toBeNull();

    await fireEvent.press(screen.getByTestId('open-table'));

    expect(api.open).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Bodeguita',
        lines: bill.lines,
        assignments: bill.assignments,
      }),
    );
    expect(screen.getByTestId('table-qr')).toBeOnTheScreen();
    expect(screen.getByText(`QR http://web/t/${code}`)).toBeOnTheScreen();
    expect(screen.getByTestId('table-link')).toHaveTextContent(`http://web/t/${code}`);
    expect(screen.getByTestId('table-expiry')).toHaveTextContent(/\d{1,2}[:.]\d{2}/);
    expect(await store.get('b1')).toEqual(created);
  });

  it('counts the opened table, with no names, amounts, title or code', async () => {
    const track = jest.spyOn(analytics, 'track');
    await renderTable();

    await fireEvent.press(screen.getByTestId('open-table'));

    expect(track).toHaveBeenCalledWith('session_created', {
      lines: bill.lines.length,
      people: bill.people.length,
    });
    track.mockRestore();
  });

  it('shows the table that is already open when the host comes back', async () => {
    const store = memoryOpenTableStore();
    await store.set('b1', created);

    await renderTable({ store });

    expect(screen.getByTestId('table-link')).toHaveTextContent(`http://web/t/${code}`);
    expect(screen.queryByTestId('open-table')).toBeNull();
  });

  it('forgets a table that expired while the app was closed', async () => {
    const store = memoryOpenTableStore();
    await store.set('b1', { ...created, expiresAt: '2026-12-10T19:59:59.000Z' });

    await renderTable({ store });

    expect(screen.getByTestId('open-table')).toBeEnabled();
    expect(await store.get('b1')).toBeNull();
  });

  it('closes the table once the host confirms', async () => {
    const store = memoryOpenTableStore();
    await store.set('b1', created);
    const { api } = await renderTable({ store });

    await fireEvent.press(screen.getByTestId('close-table'));
    expect(api.close).not.toHaveBeenCalled();
    await confirmLastAlert();

    expect(api.close).toHaveBeenCalledWith(code, 'host-token');
    expect(await store.get('b1')).toBeNull();
    expect(screen.getByTestId('open-table')).toBeOnTheScreen();
  });

  it('keeps the table open when closing it fails for want of a connection', async () => {
    const store = memoryOpenTableStore();
    await store.set('b1', created);
    const api = fakeApi();
    api.close.mockRejectedValueOnce(new TableApiError('offline', 'Network request failed'));
    await renderTable({ api, store });

    await fireEvent.press(screen.getByTestId('close-table'));
    await confirmLastAlert();

    expect(screen.getByTestId('table-problem')).toBeOnTheScreen();
    expect(screen.getByTestId('table-qr')).toBeOnTheScreen();
    expect(await store.get('b1')).toEqual(created);
  });

  it('forgets a table whose token the server no longer takes', async () => {
    const store = memoryOpenTableStore();
    await store.set('b1', created);
    const api = fakeApi();
    api.close.mockRejectedValueOnce(new TableApiError('rejected', 'Unauthorized', 401));
    await renderTable({ api, store });

    await fireEvent.press(screen.getByTestId('close-table'));
    await confirmLastAlert();

    expect(screen.getByTestId('table-problem')).toBeOnTheScreen();
    expect(screen.getByTestId('open-table')).toBeOnTheScreen();
    expect(await store.get('b1')).toBeNull();
  });

  it('says why the table did not open, and lets the host try again', async () => {
    const api = fakeApi();
    api.open.mockRejectedValueOnce(new TableApiError('server', 'Service Unavailable', 503));
    await renderTable({ api });

    await fireEvent.press(screen.getByTestId('open-table'));
    expect(screen.getByTestId('table-problem')).toBeOnTheScreen();
    expect(screen.getByTestId('open-table')).toBeEnabled();

    await fireEvent.press(screen.getByTestId('open-table'));
    expect(screen.queryByTestId('table-problem')).toBeNull();
    expect(screen.getByTestId('table-qr')).toBeOnTheScreen();
  });

  it('does not try without a network, and says why', async () => {
    network.isConnected = false;
    const { api } = await renderTable();

    expect(screen.getByTestId('open-table')).toBeDisabled();
    expect(screen.getByTestId('cannot-open')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('open-table'));
    expect(api.open).not.toHaveBeenCalled();
  });

  it('does not offer a bill the server would refuse', async () => {
    await renderTable({ forBill: { ...bill, lines: [], assignments: {} } });

    expect(screen.getByTestId('open-table')).toBeDisabled();
    expect(screen.getByTestId('cannot-open')).toBeOnTheScreen();
  });

  it('does not offer a table in a build that does not know the server', async () => {
    await renderTable({ endpoints: null });

    expect(screen.getByTestId('open-table')).toBeDisabled();
    expect(screen.getByTestId('cannot-open')).toBeOnTheScreen();
  });

  it('closes the QR when the table expires while it is on screen', async () => {
    jest.useFakeTimers({ now: NOW });
    const store = memoryOpenTableStore();
    await store.set('b1', { ...created, expiresAt: '2026-12-10T20:00:05.000Z' });
    await renderTable({ store });
    expect(screen.getByTestId('table-qr')).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(5_000);
    });

    expect(screen.queryByTestId('table-qr')).toBeNull();
    expect(screen.getByTestId('table-problem')).toBeOnTheScreen();
    expect(await store.get('b1')).toBeNull();
  });
});

describe('TableScreen, with the table open', () => {
  it('watches the table as the host, with the host token', async () => {
    const store = memoryOpenTableStore();
    await store.set('b1', created);
    const { sockets } = await renderTable({ store });

    expect(sockets.socket.url).toBe('http://api');
    expect(sockets.socket.auth).toEqual({ code, token: 'host-token' });
    expect(screen.getByTestId('live-connecting')).toBeOnTheScreen();
    expect(screen.getByTestId('bring-claims')).toBeDisabled();
  });

  it('shows who is at the table and what each owes as the claims arrive', async () => {
    await openTableWithClaims();

    expect(screen.getByTestId('diner-ana')).toHaveTextContent(`Ana${t.table.joined}`, {
      exact: false,
    });
    expect(screen.getByTestId('diner-ana-total')).toHaveTextContent(/5[,.]00/);
    expect(screen.getByTestId('diner-marta-total')).toHaveTextContent(/2[,.]50/);
    expect(screen.getByText(t.table.allAssigned)).toBeOnTheScreen();
    expect(screen.getByTestId('bring-claims')).toBeEnabled();
  });

  it('brings the claims into the bill, closes the table and goes to settle the rest', async () => {
    const { api, store, editor, sockets } = await openTableWithClaims();

    await confirmBring();

    expect(editor.getState().bill.assignments).toEqual({ beer: { ana: 2, marta: 1 } });
    expect(api.close).toHaveBeenCalledWith(code, 'host-token');
    expect(await store.get('b1')).toBeNull();
    expect(sockets.socket.disconnected).toBe(true);
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/bill/[id]/assign',
      params: { id: 'b1' },
    });
  });

  it('keeps the claims in the bill and the table open when closing fails', async () => {
    const api = fakeApi();
    api.close.mockRejectedValueOnce(new TableApiError('offline', 'Network request failed'));
    const { editor } = await openTableWithClaims(api);

    await confirmBring();

    expect(editor.getState().bill.people).toEqual([
      { id: 'ana', name: 'Ana' },
      { id: 'marta', name: 'Marta' },
    ]);
    expect(editor.getState().bill.assignments).toEqual({ beer: { ana: 2, marta: 1 } });
    expect(screen.getByTestId('table-problem')).toBeOnTheScreen();
    expect(screen.getByTestId('table-qr')).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('says so while the connection is down, and keeps the last table it saw', async () => {
    const { sockets } = await openTableWithClaims();

    await sockets.socket.fire('disconnect', 'transport close');

    expect(screen.getByTestId('live-reconnecting')).toBeOnTheScreen();
    expect(screen.getByTestId('diner-ana-total')).toHaveTextContent(/5[,.]00/);
  });

  it('says the server no longer has the table, and still lets the host bring what it saw', async () => {
    const { sockets } = await openTableWithClaims();

    await sockets.socket.fire('disconnect', 'io server disconnect');

    expect(screen.getByTestId('live-gone')).toBeOnTheScreen();
    expect(screen.getByTestId('bring-claims')).toBeEnabled();
  });
});
