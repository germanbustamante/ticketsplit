import {
  REALTIME_NAMESPACE,
  SESSION_EVENTS,
  apiErrorSchema,
  realtimeAckSchema,
  sessionClosedSchema,
  sessionViewSchema,
  type ApiError,
  type ClaimLineRequest,
  type RealtimeAck,
  type RealtimeAuth,
  type SessionClosed,
  type SessionView,
  type UnclaimLineRequest,
} from '@ticketsplit/contract';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { io } from 'socket.io-client';

/** The part of a Socket.IO client this hook uses. The app's is `socket.io-client`; tests fake it. */
export interface LiveSocket {
  /** False once the client has given up: the server refused the handshake, or we disconnected. */
  readonly active: boolean;
  on(event: string, listener: (...args: never[]) => void): unknown;
  timeout(ms: number): {
    emit(
      event: string,
      payload: unknown,
      ack: (error: Error | null, response: unknown) => void,
    ): unknown;
  };
  disconnect(): unknown;
}

export type ConnectLive = (apiUrl: string, auth: RealtimeAuth) => LiveSocket;

/**
 * WebSocket first, polling if a network blocks it: on mobile data that saves the round trips of
 * the polling handshake. Socket.IO reconnects on its own after a drop, with backoff.
 */
export const connectLive: ConnectLive = (apiUrl, auth) =>
  io(`${apiUrl}${REALTIME_NAMESPACE}`, {
    auth,
    transports: ['websocket', 'polling'],
    tryAllTransports: true,
  });

/**
 * - `connecting`: the first connection is on its way;
 * - `live`: connected; `view` is the table as it stands;
 * - `reconnecting`: the connection dropped and Socket.IO is trying again (`view` may be stale);
 * - `refused`: the server refused the token (`refusal`); it will not try again;
 * - `closed`: the table is gone (`closedReason` says why, when the server said).
 */
export type LiveConnection = 'connecting' | 'live' | 'reconnecting' | 'refused' | 'closed';

export interface LiveTableState {
  connection: LiveConnection;
  view: SessionView | null;
  refusal: ApiError | null;
  closedReason: SessionClosed['reason'] | null;
}

export type LiveTableEvent =
  | { type: 'connected' }
  | { type: 'dropped' }
  | { type: 'hung-up' }
  | { type: 'refused'; error: ApiError }
  | { type: 'updated'; view: SessionView }
  | { type: 'closed'; reason: SessionClosed['reason'] };

export const initialLiveTable: LiveTableState = {
  connection: 'connecting',
  view: null,
  refusal: null,
  closedReason: null,
};

const isFinal = (state: LiveTableState) =>
  state.connection === 'refused' || state.connection === 'closed';

/**
 * Pure, so the rules are tested on their own: of two views the higher `version` wins (a late
 * broadcast never undoes a newer one), and a refused or closed table stays that way.
 */
export function liveTableReducer(state: LiveTableState, event: LiveTableEvent): LiveTableState {
  if (isFinal(state)) return state;
  switch (event.type) {
    case 'connected':
      return { ...state, connection: 'live' };
    case 'dropped':
      return { ...state, connection: 'reconnecting' };
    case 'hung-up':
      // The server disconnected us without a reason: the table is gone for this connection.
      return { ...state, connection: 'closed' };
    case 'refused':
      return { ...state, connection: 'refused', refusal: event.error };
    case 'updated':
      if (state.view && event.view.version <= state.view.version) return state;
      return { ...state, view: event.view };
    case 'closed':
      return { ...state, connection: 'closed', closedReason: event.reason };
  }
}

const ACK_TIMEOUT_MS = 10_000;

const failedAck = (message: string): RealtimeAck => ({
  ok: false,
  error: { statusCode: 0, message },
});

function refusalOf(error: Error & { data?: unknown }): ApiError {
  const parsed = apiErrorSchema.safeParse(error.data);
  return parsed.success ? parsed.data : { statusCode: 0, message: error.message };
}

/**
 * One phone's live connection to a table (ADR 0007 in ticketsplit-server), for the guest page
 * (`TSA-21`) and the host's phone (`TSA-22`): the table as the server last sent it, and claims
 * acknowledged by the server. The new state never comes from the acknowledgement: it arrives as
 * `session:updated`, to everyone at once. To switch tables or tokens, remount (a `key`).
 */
export function useLiveTable({
  apiUrl,
  code,
  token,
  connect = connectLive,
}: {
  apiUrl: string;
  code: string;
  token: string;
  connect?: ConnectLive;
}) {
  const [state, dispatch] = useReducer(liveTableReducer, initialLiveTable);
  const socket = useRef<LiveSocket | null>(null);

  useEffect(() => {
    const live = connect(apiUrl, { code, token });
    socket.current = live;
    live.on('connect', () => dispatch({ type: 'connected' }));
    live.on('disconnect', (reason: string) =>
      dispatch(reason === 'io server disconnect' ? { type: 'hung-up' } : { type: 'dropped' }),
    );
    live.on('connect_error', (error: Error & { data?: unknown }) =>
      // Still active: a network problem, Socket.IO retries. Not active: the server said no.
      dispatch(live.active ? { type: 'dropped' } : { type: 'refused', error: refusalOf(error) }),
    );
    live.on(SESSION_EVENTS.updated, (payload: unknown) => {
      const view = sessionViewSchema.safeParse(payload);
      if (view.success) dispatch({ type: 'updated', view: view.data });
    });
    live.on(SESSION_EVENTS.closed, (payload: unknown) => {
      const closed = sessionClosedSchema.safeParse(payload);
      if (closed.success) dispatch({ type: 'closed', reason: closed.data.reason });
    });
    return () => {
      socket.current = null;
      live.disconnect();
    };
  }, [apiUrl, code, token, connect]);

  const send = useCallback(
    (event: string, payload: unknown) =>
      new Promise<RealtimeAck>((resolve) => {
        const live = socket.current;
        if (!live) return resolve(failedAck('Not connected'));
        live.timeout(ACK_TIMEOUT_MS).emit(event, payload, (error, response) => {
          if (error) return resolve(failedAck('The server took too long'));
          const ack = realtimeAckSchema.safeParse(response);
          resolve(ack.success ? ack.data : failedAck('The server answered something unexpected'));
        });
      }),
    [],
  );

  const claim = useCallback(
    (request: ClaimLineRequest) => send(SESSION_EVENTS.claim, request),
    [send],
  );
  const unclaim = useCallback(
    (request: UnclaimLineRequest) => send(SESSION_EVENTS.unclaim, request),
    [send],
  );

  return { ...state, claim, unclaim };
}
