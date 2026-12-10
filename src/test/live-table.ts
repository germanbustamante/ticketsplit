import type { RealtimeAuth, SessionView } from '@ticketsplit/contract';
import { act } from '@testing-library/react-native';

import type { ConnectLive, LiveSocket } from '@/features/table/live-table';

export const tableCode = 'AbCdEfGhIjKlMnOpQrStUv';

/** A table as the server sends it: Ana listed by the host, Luis joined, nothing claimed yet. */
export function sessionView(overrides: Partial<SessionView> = {}): SessionView {
  return {
    code: tableCode,
    title: 'Bar La Esquina',
    currency: 'EUR',
    tip: { kind: 'none' },
    createdAt: '2026-12-10T20:00:00.000Z',
    expiresAt: '2026-12-11T20:00:00.000Z',
    version: 1,
    people: [
      { id: 'ana', name: 'Ana', joined: false },
      { id: 'luis', name: 'Luis', joined: true },
    ],
    lines: [
      { id: 'beer', description: 'Cerveza', quantity: 2, totalCents: 500 },
      { id: 'croquetas', description: 'Croquetas', quantity: 1, totalCents: 900 },
    ],
    assignments: {},
    split: {
      shares: [
        { personId: 'ana', subtotalCents: 0, tipCents: 0, totalCents: 0 },
        { personId: 'luis', subtotalCents: 0, tipCents: 0, totalCents: 0 },
      ],
      linesTotalCents: 1400,
      unassignedCents: 1400,
      unassignedLineIds: ['beer', 'croquetas'],
      tipCents: 0,
      grandTotalCents: 1400,
    },
    ...overrides,
  };
}

type Listener = (...args: unknown[]) => void;

/** A Socket.IO client the test drives: it fires server events and answers acknowledgements. */
export class FakeSocket implements LiveSocket {
  active = true;
  disconnected = false;
  readonly sent: {
    event: string;
    payload: unknown;
    ack: (error: Error | null, response: unknown) => void;
  }[] = [];
  private readonly listeners = new Map<string, Listener[]>();

  constructor(
    readonly url: string,
    readonly auth: RealtimeAuth,
  ) {}

  on(event: string, listener: (...args: never[]) => void) {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener as Listener]);
    return this;
  }

  timeout(_ms: number) {
    return {
      emit: (
        event: string,
        payload: unknown,
        ack: (error: Error | null, response: unknown) => void,
      ) => this.sent.push({ event, payload, ack }),
    };
  }

  disconnect() {
    this.active = false;
    this.disconnected = true;
    return this;
  }

  /** The server sends `event`; React state settles before this returns. */
  async fire(event: string, ...args: unknown[]) {
    await act(async () => {
      for (const listener of this.listeners.get(event) ?? []) listener(...args);
    });
  }

  /** Answers the last acknowledgement the client is waiting for. */
  async answer(response: unknown) {
    const last = this.sent.at(-1);
    if (!last) throw new Error('nothing was sent');
    await act(async () => last.ack(null, response));
  }
}

/** `connect` for tests: every socket the code opens, newest last. */
export function fakeConnect() {
  const sockets: FakeSocket[] = [];
  const connect: ConnectLive = (url, auth) => {
    const socket = new FakeSocket(url, auth);
    sockets.push(socket);
    return socket;
  };
  return {
    connect,
    sockets,
    get socket(): FakeSocket {
      const socket = sockets.at(-1);
      if (!socket) throw new Error('no socket was opened');
      return socket;
    },
  };
}
