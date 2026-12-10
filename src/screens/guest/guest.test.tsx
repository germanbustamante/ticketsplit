import { SESSION_EVENTS, type JoinSessionResponse, type SessionView } from '@ticketsplit/contract';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { analytics } from '@/features/analytics';
import type { GuestApi } from '@/features/guest/guest-api';
import { memorySeatStore } from '@/features/guest/seat-store';
import { GuestServicesProvider, type GuestServices } from '@/features/guest/services';
import { TableApiError } from '@/features/table/http';
import { t } from '@/i18n';
import { fakeConnect, sessionView, tableCode } from '@/test/live-table';

import { GuestScreen } from '.';

function setup({
  view = async () => sessionView(),
  join = async () => ({ personId: 'ana', guestToken: 'ana-token' }),
  withServer = true,
}: {
  view?: () => Promise<SessionView>;
  join?: () => Promise<JoinSessionResponse>;
  withServer?: boolean;
} = {}) {
  const api = {
    view: jest.fn<ReturnType<GuestApi['view']>, Parameters<GuestApi['view']>>(view),
    join: jest.fn<ReturnType<GuestApi['join']>, Parameters<GuestApi['join']>>(join),
  };
  const sockets = fakeConnect();
  const seats = memorySeatStore();
  const services: GuestServices = {
    endpoints: withServer ? { api: 'http://server', web: 'http://web' } : null,
    api: withServer ? api : null,
    seats,
    connect: sockets.connect,
  };
  const show = (code = tableCode) =>
    render(
      <GuestServicesProvider services={services}>
        <GuestScreen code={code} />
      </GuestServicesProvider>,
    );
  return { api, sockets, seats, show };
}

/** What the server sends once Ana has ticked the beer: 5,00 € hers, the croquetas still open. */
const anaTookTheBeer = sessionView({
  version: 2,
  people: [
    { id: 'ana', name: 'Ana', joined: true },
    { id: 'luis', name: 'Luis', joined: true },
  ],
  assignments: { beer: { ana: 1 } },
  split: {
    shares: [
      { personId: 'ana', subtotalCents: 500, tipCents: 0, totalCents: 500 },
      { personId: 'luis', subtotalCents: 0, tipCents: 0, totalCents: 0 },
    ],
    linesTotalCents: 1400,
    unassignedCents: 900,
    unassignedLineIds: ['croquetas'],
    tipCents: 0,
    grandTotalCents: 1400,
  },
});

async function seatedAsAna() {
  const guest = setup();
  guest.seats.set(tableCode, { personId: 'ana', guestToken: 'ana-token' });
  await guest.show();
  await guest.sockets.socket.fire('connect');
  await guest.sockets.socket.fire(SESSION_EVENTS.updated, sessionView());
  return guest;
}

describe('GuestScreen', () => {
  it('says a link that is not a table code is no open table', async () => {
    const { show, api } = setup();
    await show('not-a-code');

    expect(screen.getByText(t.guest.missingTitle)).toBeOnTheScreen();
    expect(api.view).not.toHaveBeenCalled();
  });

  it('explains a page that does not know the server', async () => {
    await setup({ withServer: false }).show();

    expect(screen.getByText(t.guest.unavailable)).toBeOnTheScreen();
  });

  it('offers the seats nobody has taken, and joins as one', async () => {
    const { show, api, sockets, seats } = setup();
    await show();

    expect(await screen.findByText(t.guest.iAm('Ana'))).toBeOnTheScreen();
    expect(screen.queryByText(t.guest.iAm('Luis'))).toBeNull();

    await fireEvent.press(screen.getByTestId('seat-ana'));
    await screen.findByTestId('guest-loading');

    expect(api.join).toHaveBeenCalledWith(tableCode, { personId: 'ana' });
    expect(seats.get(tableCode)).toEqual({ personId: 'ana', guestToken: 'ana-token' });
    expect(sockets.socket.auth).toEqual({ code: tableCode, token: 'ana-token' });
  });

  it('joins under a typed name', async () => {
    const { show, api } = setup();
    await show();

    await fireEvent.changeText(await screen.findByTestId('guest-name'), '  Eva ');
    await fireEvent.press(screen.getByTestId('guest-join'));
    await screen.findByTestId('guest-loading');

    expect(api.join).toHaveBeenCalledWith(tableCode, { displayName: 'Eva' });
  });

  it('keeps the page when joining fails, and says why', async () => {
    const { show } = setup({
      join: async () => {
        throw new TableApiError('offline', 'no network');
      },
    });
    await show();

    await fireEvent.press(await screen.findByTestId('seat-ana'));

    expect(await screen.findByText(t.guest.problems.offline)).toBeOnTheScreen();
    expect(screen.getByTestId('seat-ana')).toBeOnTheScreen();
  });

  it('says a table that is gone', async () => {
    await setup({
      view: async () => {
        throw new TableApiError('rejected', 'gone', 404);
      },
    }).show();

    expect(await screen.findByText(t.guest.missingTitle)).toBeOnTheScreen();
  });

  it('lets the guest try again when the server cannot be reached', async () => {
    const view = jest
      .fn<Promise<SessionView>, []>()
      .mockRejectedValueOnce(new TableApiError('timeout', 'slow'))
      .mockResolvedValue(sessionView());
    await setup({ view }).show();

    await fireEvent.press(await screen.findByTestId('guest-retry'));

    expect(await screen.findByText(t.guest.iAm('Ana'))).toBeOnTheScreen();
  });

  it('goes straight to the table with a seat taken before', async () => {
    const { api, sockets } = await seatedAsAna();

    expect(api.view).not.toHaveBeenCalled();
    expect(sockets.socket.auth.token).toBe('ana-token');
    expect(screen.getByText('Bar La Esquina')).toBeOnTheScreen();
    expect(screen.getByText(/Croquetas/)).toBeOnTheScreen();
    expect(screen.getByTestId('guest-share')).toHaveTextContent(/0[,.]00/);
  });

  it('ticks a line and shows what the server makes of it', async () => {
    const { sockets } = await seatedAsAna();

    await fireEvent.press(screen.getByTestId('line-beer'));
    expect(sockets.socket.sent.at(-1)).toMatchObject({
      event: SESSION_EVENTS.claim,
      payload: { lineId: 'beer', shares: 1 },
    });
    await sockets.socket.answer({ ok: true });
    await sockets.socket.fire(SESSION_EVENTS.updated, anaTookTheBeer);

    expect(screen.getByTestId('line-beer')).toBeChecked();
    expect(screen.getByTestId('guest-share')).toHaveTextContent(/5[,.]00/);
    expect(screen.getByTestId('guest-unassigned')).toHaveTextContent(/9[,.]00/);
  });

  it('takes more shares of a line of several, and gives it back', async () => {
    const { sockets } = await seatedAsAna();
    await sockets.socket.fire(SESSION_EVENTS.updated, anaTookTheBeer);

    await fireEvent.press(screen.getByTestId('more-beer'));
    expect(sockets.socket.sent.at(-1)?.payload).toEqual({ lineId: 'beer', shares: 2 });
    await sockets.socket.answer({ ok: true });

    await fireEvent.press(screen.getByTestId('line-beer'));
    expect(sockets.socket.sent.at(-1)).toMatchObject({
      event: SESSION_EVENTS.unclaim,
      payload: { lineId: 'beer' },
    });
  });

  it('says when a tick was not saved', async () => {
    const { sockets } = await seatedAsAna();

    await fireEvent.press(screen.getByTestId('line-croquetas'));
    await sockets.socket.answer({ ok: false, error: { statusCode: 400, message: 'no' } });

    expect(screen.getByText(t.guest.claimFailed)).toBeOnTheScreen();
  });

  it('shows who else took a line', async () => {
    const { sockets } = await seatedAsAna();
    await sockets.socket.fire(
      SESSION_EVENTS.updated,
      sessionView({ version: 3, assignments: { croquetas: { luis: 2 } } }),
    );

    expect(screen.getByText(t.guest.takenBy('Luis ×2'))).toBeOnTheScreen();
  });

  it('warns while it reconnects', async () => {
    const { sockets } = await seatedAsAna();

    await sockets.socket.fire('disconnect', 'transport close');

    expect(screen.getByTestId('guest-reconnecting')).toBeOnTheScreen();
  });

  it('says the table expired, with what the guest owed', async () => {
    const { sockets } = await seatedAsAna();
    await sockets.socket.fire(SESSION_EVENTS.updated, anaTookTheBeer);

    await sockets.socket.fire(SESSION_EVENTS.closed, { code: tableCode, reason: 'expired' });

    expect(screen.getByText(t.guest.expiredTitle)).toBeOnTheScreen();
    expect(screen.getByTestId('guest-share')).toHaveTextContent(/5[,.]00/);
  });

  it('forgets a seat the server no longer takes and offers the seats again', async () => {
    const { sockets, seats, api } = await seatedAsAna();

    sockets.socket.active = false;
    await sockets.socket.fire(
      'connect_error',
      Object.assign(new Error('refused'), { data: { statusCode: 401, message: 'no' } }),
    );

    expect(await screen.findByText(t.guest.iAm('Ana'))).toBeOnTheScreen();
    expect(seats.get(tableCode)).toBeNull();
    expect(api.view).toHaveBeenCalled();
  });

  describe('the go-to-store metric', () => {
    let track: jest.SpyInstance;
    beforeEach(() => {
      track = jest.spyOn(analytics, 'track');
    });
    afterEach(() => track.mockRestore());

    it('counts the page once the table has loaded, with nothing about it', async () => {
      const { show } = setup();
      await show();
      await screen.findByText(t.guest.iAm('Ana'));

      expect(track).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith('guest_opened', {});
    });

    it('counts a seated guest once, however many updates arrive', async () => {
      const { sockets } = await seatedAsAna();
      await sockets.socket.fire(SESSION_EVENTS.updated, anaTookTheBeer);

      expect(track.mock.calls.filter(([event]) => event === 'guest_opened')).toHaveLength(1);
    });

    it('counts a guest who says they are done, with how many lines they ticked', async () => {
      const { sockets } = await seatedAsAna();
      expect(screen.getByTestId('guest-finish')).toBeDisabled();
      await sockets.socket.fire(SESSION_EVENTS.updated, anaTookTheBeer);

      await fireEvent.press(screen.getByTestId('guest-finish'));

      expect(track).toHaveBeenCalledWith('guest_finished', { claimedLines: 1 });
      expect(screen.getByText(t.guest.doneNote)).toBeOnTheScreen();
    });
  });
});
