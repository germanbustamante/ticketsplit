import type { Bill } from '@ticketsplit/split-core';
import { addPerson, emptyBill, renameBill } from '@/domain/bill-editing';

import { createBillEditorStore } from './store';

const initial = emptyBill('b1', 'Cena', '2026-12-10T21:00:00.000Z');

describe('createBillEditorStore', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('applies a change at once and saves it once the edits pause', async () => {
    const persist = jest.fn<Promise<void>, [Bill]>().mockResolvedValue();
    const store = createBillEditorStore(initial, persist, 300);

    store.getState().apply((b) => renameBill(b, 'C'));
    store.getState().apply((b) => renameBill(b, 'Co'));
    store.getState().apply((b) => renameBill(b, 'Comida'));
    expect(store.getState().bill.title).toBe('Comida');
    expect(persist).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(300);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ title: 'Comida' }));
  });

  it('flush saves the pending version right away, and only once', async () => {
    const persist = jest.fn<Promise<void>, [Bill]>().mockResolvedValue();
    const store = createBillEditorStore(initial, persist, 300);

    store.getState().apply((b) => addPerson(b, { id: 'ana', name: 'Ana' }));
    await store.getState().flush();
    expect(persist).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1000);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a change that changes nothing', async () => {
    const persist = jest.fn<Promise<void>, [Bill]>().mockResolvedValue();
    const store = createBillEditorStore(initial, persist, 300);
    store.getState().apply((b) => addPerson(b, { id: 'x', name: '  ' }));
    await jest.advanceTimersByTimeAsync(1000);
    expect(persist).not.toHaveBeenCalled();
  });

  it('keeps saving in order even if one save fails', async () => {
    const saved: string[] = [];
    const persist = jest
      .fn<Promise<void>, [Bill]>()
      .mockRejectedValueOnce(new Error('disk full'))
      .mockImplementation(async (bill) => {
        saved.push(bill.title);
      });
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const store = createBillEditorStore(initial, persist, 300);

    store.getState().apply((b) => renameBill(b, 'first'));
    await store.getState().flush();
    store.getState().apply((b) => renameBill(b, 'second'));
    await store.getState().flush();

    expect(saved).toEqual(['second']);
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });
});
