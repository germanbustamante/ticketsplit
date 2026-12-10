import { act, fireEvent, screen } from '@testing-library/react-native';
import type { CreateSessionResponse } from '@ticketsplit/contract';
import type { Bill } from '@ticketsplit/split-core';
import { Alert, type AlertButton } from 'react-native';

import { emptyBill } from '@/domain/bill-editing';
import { analytics } from '@/features/analytics';
import { memoryOpenTableStore, type OpenTableStore } from '@/features/table/open-table-store';
import { TableServicesProvider, type TableServices } from '@/features/table/services';
import { TableApiError, type TableApi } from '@/features/table/table-api';
import { renderWithBill } from '@/test/bill-editor';

import { TableScreen } from './index';

jest.mock('expo-secure-store', () => ({}));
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
  const services: TableServices = { api, store, endpoints, now: () => NOW };
  const utils = await renderWithBill(
    <TableServicesProvider services={services}>
      <TableScreen />
    </TableServicesProvider>,
    forBill,
  );
  // The open table is read from the store once, asynchronously.
  await act(async () => {});
  return { ...utils, api, store };
}

const confirmLastAlert = async () => {
  const buttons: AlertButton[] = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] ?? [];
  await act(async () => buttons.find((b) => b.style === 'destructive')?.onPress?.());
};

beforeEach(() => {
  network.isConnected = true;
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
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
