import type { JoinSessionRequest, SessionView } from '@ticketsplit/contract';
import { useCallback, useEffect, useState } from 'react';

import { TableApiError, type TableApiErrorKind } from '@/features/table/http';

import type { Seat } from './seat-store';
import { useGuestServices } from './services';

/**
 * Where the guest is on the way to their lines:
 * - `loading`: reading the table to pick a seat from;
 * - `choosing`: the table is open; pick a listed seat or type a name;
 * - `seated`: joined; from here the live connection takes over;
 * - `missing`: no open table with this code (closed, expired, or a mistyped link);
 * - `failed`: the server could not be reached or answered wrong; trying again may work.
 */
export type GuestStage =
  | { stage: 'loading' }
  | { stage: 'choosing'; view: SessionView }
  | { stage: 'seated'; seat: Seat }
  | { stage: 'missing' }
  | { stage: 'failed'; kind: TableApiErrorKind };

const kindOf = (error: unknown): TableApiErrorKind =>
  error instanceof TableApiError ? error.kind : 'unexpected';

const isGone = (error: unknown) => error instanceof TableApiError && error.status === 404;

/** The guest's way to a seat at one table (`TSA-21`). A seat taken before is reused. */
export function useGuestTable(code: string) {
  const { api, seats } = useGuestServices();
  const [state, setState] = useState<GuestStage>(() => {
    const seat = seats.get(code);
    return seat ? { stage: 'seated', seat } : { stage: 'loading' };
  });
  const [joining, setJoining] = useState(false);
  const [joinProblem, setJoinProblem] = useState<TableApiErrorKind | null>(null);
  const loading = state.stage === 'loading';

  useEffect(() => {
    if (!loading || !api) return;
    let active = true;
    api.view(code).then(
      (view) => active && setState({ stage: 'choosing', view }),
      (error: unknown) =>
        active &&
        setState(isGone(error) ? { stage: 'missing' } : { stage: 'failed', kind: kindOf(error) }),
    );
    return () => {
      active = false;
    };
  }, [loading, api, code]);

  const join = useCallback(
    async (request: JoinSessionRequest) => {
      if (!api) return;
      setJoining(true);
      setJoinProblem(null);
      try {
        const { personId, guestToken } = await api.join(code, request);
        const seat = { personId, guestToken };
        seats.set(code, seat);
        setState({ stage: 'seated', seat });
      } catch (error) {
        if (isGone(error)) setState({ stage: 'missing' });
        else setJoinProblem(kindOf(error));
      } finally {
        setJoining(false);
      }
    },
    [api, code, seats],
  );

  /** The server no longer takes this seat's token: pick again. */
  const leaveSeat = useCallback(() => {
    seats.remove(code);
    setState({ stage: 'loading' });
  }, [code, seats]);

  /** The table is gone: forget the seat, it will never work again. */
  const tableGone = useCallback(() => {
    seats.remove(code);
    setState({ stage: 'missing' });
  }, [code, seats]);

  const retry = useCallback(() => setState({ stage: 'loading' }), []);

  return {
    state,
    available: api !== null,
    joining,
    joinProblem,
    join,
    leaveSeat,
    tableGone,
    retry,
  };
}
