import { createStore, type StoreApi } from 'zustand/vanilla';

import type { Bill } from '@ticketsplit/split-core';

export interface BillEditorState {
  bill: Bill;
  /** Applies a change from `@/domain/bill-editing` and schedules saving it. */
  apply: (change: (bill: Bill) => Bill) => void;
  /** Saves now whatever is still waiting; call when leaving the bill. */
  flush: () => Promise<void>;
}

export type BillEditorStore = StoreApi<BillEditorState>;

/**
 * The bill being edited, in memory, written through to the repository. Writes are debounced so a
 * burst of keystrokes is one transaction, and never lost: `flush` saves the last version.
 */
export function createBillEditorStore(
  initial: Bill,
  persist: (bill: Bill) => Promise<void>,
  delayMs = 300,
): BillEditorStore {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Bill | undefined;
  let saving: Promise<void> = Promise.resolve();

  const save = (): Promise<void> => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    const bill = pending;
    pending = undefined;
    if (!bill) return saving;
    // Saves run one after another, so an older version never lands after a newer one.
    saving = saving
      .then(() => persist(bill))
      .catch((error: unknown) => {
        console.error('Saving the bill failed', error);
      });
    return saving;
  };

  return createStore<BillEditorState>()((set, get) => ({
    bill: initial,
    apply: (change) => {
      const next = change(get().bill);
      if (next === get().bill) return;
      set({ bill: next });
      pending = next;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void save(), delayMs);
    },
    flush: save,
  }));
}
