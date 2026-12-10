import type { Bill } from '@ticketsplit/split-core';
import { useEffect, useState } from 'react';

import { toTableRequest, type TableRequestProblem } from '@/domain/table-request';
import { analytics } from '@/features/analytics';
import { t } from '@/i18n';

import { guestLink } from './endpoints';
import type { OpenTable } from './open-table-store';
import { useTableServices } from './services';
import { TableApiError, type TableApiErrorKind } from './table-api';

export type TableState =
  | { status: 'loading' }
  | { status: 'closed' }
  | { status: 'opening' }
  | { status: 'open' | 'closing'; table: OpenTable; link: string };

/**
 * Why the last action did not do what the host asked, or what changed on its own:
 * the bill cannot be sent as it is, the server could not be reached or refused,
 * this build has no server, the server no longer takes our token, or the table expired.
 */
export type TableProblem =
  TableRequestProblem | TableApiErrorKind | 'unavailable' | 'close-rejected' | 'expired';

const labels = {
  untitledBill: t.table.untitledBill,
  untitledLine: t.table.untitledLine,
  unnamedPerson: t.table.unnamedPerson,
};

const kindOf = (error: unknown): TableApiErrorKind =>
  error instanceof TableApiError ? error.kind : 'unexpected';

/**
 * The table of one bill (TSA-20): whether one is open, and opening or closing it. An open table
 * survives leaving the screen and restarting the app; it is forgotten when it expires.
 */
export function useTable(bill: Bill) {
  const { endpoints, api, store, now } = useTableServices();
  const [state, setState] = useState<TableState>({ status: 'loading' });
  const [problem, setProblem] = useState<TableProblem | null>(null);
  const billId = bill.id;

  const shown = (table: OpenTable): TableState =>
    endpoints
      ? { status: 'open', table, link: guestLink(endpoints, table.code) }
      : { status: 'closed' };
  const isLive = (table: OpenTable) => Date.parse(table.expiresAt) > now().getTime();

  useEffect(() => {
    let active = true;
    store.get(billId).then(
      async (table) => {
        if (table && !isLive(table)) await store.remove(billId);
        if (active) setState(table && isLive(table) ? shown(table) : { status: 'closed' });
      },
      () => active && setState({ status: 'closed' }),
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read once per bill
  }, [billId, store]);

  const openTable = state.status === 'open' ? state.table : null;
  useEffect(() => {
    if (!openTable) return;
    const timer = setTimeout(
      () => {
        void store.remove(billId);
        setState({ status: 'closed' });
        setProblem('expired');
      },
      Math.max(0, Date.parse(openTable.expiresAt) - now().getTime()),
    );
    return () => clearTimeout(timer);
  }, [openTable, billId, store, now]);

  const request = toTableRequest(bill, labels);

  async function open() {
    if (!api || !endpoints) return setProblem('unavailable');
    if (!request.ok) return setProblem(request.problem);
    setProblem(null);
    setState({ status: 'opening' });
    try {
      const { code, hostToken, expiresAt } = await api.open(request.request);
      const table = { code, hostToken, expiresAt };
      await store.set(billId, table);
      setState(shown(table));
      analytics.track('session_created', {
        lines: request.request.lines.length,
        people: request.request.people.length,
      });
    } catch (error) {
      setProblem(kindOf(error));
      setState({ status: 'closed' });
    }
  }

  /** Resolves to whether the table is closed now; when not, `problem` says why. */
  async function close(): Promise<boolean> {
    if (state.status !== 'open' || !api) return false;
    const { table } = state;
    setProblem(null);
    setState({ ...state, status: 'closing' });
    try {
      await api.close(table.code, table.hostToken);
    } catch (error) {
      if (kindOf(error) !== 'rejected') {
        setProblem(kindOf(error));
        setState({ ...state, status: 'open' });
        return false;
      }
      // The server no longer takes our token: nothing to close from here; it expires on its own.
      setProblem('close-rejected');
    }
    await store.remove(billId);
    setState({ status: 'closed' });
    return true;
  }

  return {
    state,
    problem,
    /** Why this bill cannot open a table as it stands, before the host tries. */
    billProblem: request.ok ? null : request.problem,
    available: api !== null && endpoints !== null,
    open,
    close,
  };
}
