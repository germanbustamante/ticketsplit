import { SESSION_EVENTS } from '@ticketsplit/contract';
import { act, renderHook } from '@testing-library/react-native';

import { fakeConnect, sessionView, tableCode } from '@/test/live-table';

import { initialLiveTable, liveTableReducer, useLiveTable } from './live-table';

describe('liveTableReducer', () => {
  const live = liveTableReducer(initialLiveTable, { type: 'connected' });

  it('keeps the view with the highest version', () => {
    const v2 = liveTableReducer(live, { type: 'updated', view: sessionView({ version: 2 }) });
    const late = liveTableReducer(v2, { type: 'updated', view: sessionView({ version: 1 }) });
    const same = liveTableReducer(v2, { type: 'updated', view: sessionView({ version: 2 }) });

    expect(late).toBe(v2);
    expect(same).toBe(v2);
    expect(
      liveTableReducer(v2, { type: 'updated', view: sessionView({ version: 3 }) }).view?.version,
    ).toBe(3);
  });

  it('keeps the view while it reconnects', () => {
    const withView = liveTableReducer(live, { type: 'updated', view: sessionView() });
    const dropped = liveTableReducer(withView, { type: 'dropped' });

    expect(dropped).toMatchObject({ connection: 'reconnecting', view: withView.view });
    expect(liveTableReducer(dropped, { type: 'connected' }).connection).toBe('live');
  });

  it('stays closed or refused whatever comes after', () => {
    const closed = liveTableReducer(live, { type: 'closed', reason: 'expired' });
    const refused = liveTableReducer(live, {
      type: 'refused',
      error: { statusCode: 401, message: 'no' },
    });

    expect(closed).toMatchObject({ connection: 'closed', closedReason: 'expired' });
    expect(liveTableReducer(closed, { type: 'connected' })).toBe(closed);
    expect(liveTableReducer(refused, { type: 'updated', view: sessionView() })).toBe(refused);
  });

  it('calls a hang-up without a reason closed', () => {
    expect(liveTableReducer(live, { type: 'hung-up' })).toMatchObject({
      connection: 'closed',
      closedReason: null,
    });
  });
});

describe('useLiveTable', () => {
  const props = { apiUrl: 'http://server', code: tableCode, token: 'guest-token' };

  async function renderLive() {
    const sockets = fakeConnect();
    const hook = await renderHook(() => useLiveTable({ ...props, connect: sockets.connect }));
    return { ...hook, sockets };
  }

  it('connects to the table with its token and shows what the server sends', async () => {
    const { result, sockets } = await renderLive();

    expect(sockets.socket.url).toBe('http://server');
    expect(sockets.socket.auth).toEqual({ code: tableCode, token: 'guest-token' });
    expect(result.current.connection).toBe('connecting');

    await sockets.socket.fire('connect');
    await sockets.socket.fire(SESSION_EVENTS.updated, sessionView({ version: 4 }));

    expect(result.current.connection).toBe('live');
    expect(result.current.view?.version).toBe(4);
  });

  it('ignores a view the contract does not describe', async () => {
    const { result, sockets } = await renderLive();

    await sockets.socket.fire(SESSION_EVENTS.updated, { version: 'nine' });

    expect(result.current.view).toBeNull();
  });

  it('tells a refused token from a dropped network', async () => {
    const { result, sockets } = await renderLive();
    const socket = sockets.socket;

    await socket.fire('connect_error', new Error('xhr poll error'));
    expect(result.current.connection).toBe('reconnecting');

    socket.active = false;
    await socket.fire(
      'connect_error',
      Object.assign(new Error('refused'), {
        data: { statusCode: 401, message: 'This token does not belong to this table' },
      }),
    );
    expect(result.current).toMatchObject({
      connection: 'refused',
      refusal: { statusCode: 401, message: 'This token does not belong to this table' },
    });
  });

  it('says why the table closed', async () => {
    const { result, sockets } = await renderLive();

    await sockets.socket.fire(SESSION_EVENTS.closed, { code: tableCode, reason: 'closed' });
    await sockets.socket.fire('disconnect', 'io server disconnect');

    expect(result.current).toMatchObject({ connection: 'closed', closedReason: 'closed' });
  });

  it('sends a claim and answers the acknowledgement', async () => {
    const { result, sockets } = await renderLive();

    let ack: unknown;
    await act(async () => {
      void result.current.claim({ lineId: 'beer', shares: 2 }).then((answer) => (ack = answer));
    });
    expect(sockets.socket.sent.at(-1)).toMatchObject({
      event: SESSION_EVENTS.claim,
      payload: { lineId: 'beer', shares: 2 },
    });

    await sockets.socket.answer({ ok: true });
    expect(ack).toEqual({ ok: true });
  });

  it('turns a late or unreadable acknowledgement into a failure', async () => {
    const { result, sockets } = await renderLive();

    let ack: unknown;
    await act(async () => {
      void result.current.unclaim({ lineId: 'beer' }).then((answer) => (ack = answer));
    });
    await act(async () => sockets.socket.sent.at(-1)?.ack(new Error('timeout'), undefined));

    expect(ack).toMatchObject({ ok: false });
  });

  it('disconnects when it goes away', async () => {
    const { unmount, sockets } = await renderLive();

    await unmount();

    expect(sockets.socket.disconnected).toBe(true);
  });
});
