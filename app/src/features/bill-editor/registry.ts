import type { BillRepository } from '@/data/bill-repository';
import { isBlank } from '@/domain/bill-editing';

import { createBillEditorStore, type BillEditorStore } from './store';

type Entry = { users: number; ready: Promise<BillEditorStore | null> };

/**
 * One editor store per open bill, shared by every screen of that bill (editor, line sheet, assign,
 * summary), alive while at least one of them is mounted. When the last one goes, the bill is saved
 * and, if nobody ever started it, removed from the history.
 */
export function createBillEditorRegistry(repository: BillRepository) {
  const entries = new Map<string, Entry>();
  // The last close of each bill; reopening waits for it, so it never reads a half-saved bill.
  const closing = new Map<string, Promise<void>>();

  async function load(id: string): Promise<BillEditorStore | null> {
    await closing.get(id);
    const bill = await repository.get(id);
    return bill ? createBillEditorStore(bill, (next) => repository.save(next)) : null;
  }

  return {
    acquire(id: string): Promise<BillEditorStore | null> {
      let entry = entries.get(id);
      if (!entry) {
        entry = { users: 0, ready: load(id) };
        entries.set(id, entry);
      }
      entry.users += 1;
      return entry.ready;
    },

    release(id: string): void {
      const entry = entries.get(id);
      if (!entry) return;
      entry.users -= 1;
      if (entry.users > 0) return;
      entries.delete(id);
      const close = entry.ready.then(async (store) => {
        if (!store) return;
        await store.getState().flush();
        if (isBlank(store.getState().bill)) await repository.remove(id);
      });
      closing.set(id, close);
      void close.finally(() => {
        if (closing.get(id) === close) closing.delete(id);
      });
    },

    /** Saves every open bill now (the app is going to the background). */
    async flushAll(): Promise<void> {
      const stores = await Promise.all([...entries.values()].map((e) => e.ready));
      await Promise.all(stores.map((s) => s?.getState().flush()));
    },
  };
}

export type BillEditorRegistry = ReturnType<typeof createBillEditorRegistry>;
