import type { BillRepository, BillSummary } from '@/data/bill-repository';
import type { Bill } from '@ticketsplit/split-core';
import { addPerson, emptyBill } from '@/domain/bill-editing';

import { createBillEditorRegistry } from './registry';

function memoryRepository(bills: Bill[]): BillRepository & { stored: Map<string, Bill> } {
  const stored = new Map(bills.map((b) => [b.id, b]));
  return {
    stored,
    list: async () => [] as BillSummary[],
    get: async (id) => stored.get(id) ?? null,
    save: async (bill) => void stored.set(bill.id, bill),
    remove: async (id) => void stored.delete(id),
  };
}

const blank = emptyBill('b1', 'Cena', '2026-12-10T21:00:00.000Z');

describe('createBillEditorRegistry', () => {
  it('gives every screen of a bill the same store', async () => {
    const registry = createBillEditorRegistry(memoryRepository([blank]));
    const [a, b] = await Promise.all([registry.acquire('b1'), registry.acquire('b1')]);
    expect(a).not.toBeNull();
    expect(a).toBe(b);
  });

  it('resolves to null for a bill that does not exist', async () => {
    const registry = createBillEditorRegistry(memoryRepository([]));
    expect(await registry.acquire('nope')).toBeNull();
  });

  it('saves the bill when the last screen leaves', async () => {
    const repository = memoryRepository([blank]);
    const registry = createBillEditorRegistry(repository);
    const store = (await registry.acquire('b1'))!;
    await registry.acquire('b1');

    store.getState().apply((b) => addPerson(b, { id: 'ana', name: 'Ana' }));
    registry.release('b1');
    expect(repository.stored.get('b1')?.people).toEqual([]);

    registry.release('b1');
    // Reopening waits for that save.
    const reopened = (await registry.acquire('b1'))!;
    expect(reopened.getState().bill.people).toEqual([{ id: 'ana', name: 'Ana' }]);
  });

  it('removes a bill nobody started once it is left', async () => {
    const repository = memoryRepository([blank]);
    const registry = createBillEditorRegistry(repository);
    await registry.acquire('b1');
    registry.release('b1');
    expect(await registry.acquire('b1')).toBeNull();
    expect(repository.stored.has('b1')).toBe(false);
  });

  it('flushAll saves pending edits of open bills', async () => {
    const repository = memoryRepository([blank]);
    const registry = createBillEditorRegistry(repository);
    const store = (await registry.acquire('b1'))!;
    store.getState().apply((b) => addPerson(b, { id: 'ana', name: 'Ana' }));
    await registry.flushAll();
    expect(repository.stored.get('b1')?.people).toHaveLength(1);
  });
});
