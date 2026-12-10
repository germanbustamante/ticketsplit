import { browserSeatStore, memorySeatStore } from './seat-store';

const seat = { personId: 'ana', guestToken: 'guest-token' };

function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

describe('seat stores', () => {
  it.each([
    ['memory', () => memorySeatStore()],
    ['browser', () => browserSeatStore(fakeStorage())],
  ])('%s: keeps a seat per table until it is removed', (_name, create) => {
    const seats = create();

    seats.set('table-a', seat);

    expect(seats.get('table-a')).toEqual(seat);
    expect(seats.get('table-b')).toBeNull();
    seats.remove('table-a');
    expect(seats.get('table-a')).toBeNull();
  });

  it('reads anything it did not write as no seat', () => {
    const storage = fakeStorage();
    storage.setItem('ticketsplit.seat.table-a', 'not json');
    storage.setItem('ticketsplit.seat.table-b', JSON.stringify({ personId: 'ana' }));
    const seats = browserSeatStore(storage);

    expect(seats.get('table-a')).toBeNull();
    expect(seats.get('table-b')).toBeNull();
  });

  it('falls back to memory when the browser refuses storage', () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    storage.getItem = () => {
      throw new Error('SecurityError');
    };
    const seats = browserSeatStore(storage);

    seats.set('table-a', seat);

    expect(seats.get('table-a')).toEqual(seat);
  });

  it('works without storage at all', () => {
    const seats = browserSeatStore(undefined);
    seats.set('table-a', seat);
    expect(seats.get('table-a')).toEqual(seat);
  });
});
