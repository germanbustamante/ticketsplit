import { sessionCodeSchema } from '@ticketsplit/contract';
import { useCallback, useEffect, useRef } from 'react';

import { analytics } from '@/features/analytics';

import { useGuestServices } from '@/features/guest/services';
import { useGuestTable } from '@/features/guest/use-guest-table';
import { t } from '@/i18n';

import { ChooseSeat } from './choose-seat';
import { LiveGuestTable } from './live-guest-table';
import { Loading, Message, Page } from './page';

/**
 * A friend's page for one table (`TSA-21`), opened from the QR in any browser: no account, nothing
 * to install. They take a seat, tick what they had, and see what they owe as the server splits it.
 */
export function GuestScreen({ code }: { code: string }) {
  if (!sessionCodeSchema.safeParse(code).success) return <Missing />;
  return <GuestTable code={code} />;
}

function Missing() {
  return (
    <Page>
      <Message title={t.guest.missingTitle} body={t.guest.missingBody} testID="guest-missing" />
    </Page>
  );
}

function GuestTable({ code }: { code: string }) {
  const { endpoints } = useGuestServices();
  const { state, available, joining, joinProblem, join, leaveSeat, tableGone, retry } =
    useGuestTable(code);

  // The go-to-store metric (TSA-27): once per page load, as soon as the guest sees the table.
  const opened = useRef(false);
  const tableLoaded = useCallback(() => {
    if (opened.current) return;
    opened.current = true;
    analytics.track('guest_opened', {});
  }, []);
  const choosing = state.stage === 'choosing';
  useEffect(() => {
    if (choosing) tableLoaded();
  }, [choosing, tableLoaded]);

  if (!available || !endpoints) {
    return (
      <Page>
        <Message title={t.appName} body={t.guest.unavailable} />
      </Page>
    );
  }
  switch (state.stage) {
    case 'loading':
      return (
        <Page>
          <Loading label={t.guest.loading} />
        </Page>
      );
    case 'missing':
      return <Missing />;
    case 'failed':
      return (
        <Page>
          <Message
            title={t.appName}
            body={t.guest.problems[state.kind]}
            action={{ title: t.guest.retry, onPress: retry }}
            testID="guest-failed"
          />
        </Page>
      );
    case 'choosing':
      return (
        <Page>
          <ChooseSeat view={state.view} joining={joining} problem={joinProblem} onJoin={join} />
        </Page>
      );
    case 'seated':
      return (
        <LiveGuestTable
          key={state.seat.guestToken}
          apiUrl={endpoints.api}
          code={code}
          seat={state.seat}
          onRefused={leaveSeat}
          onGone={tableGone}
          onLoaded={tableLoaded}
        />
      );
  }
}
