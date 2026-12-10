import { memoryOpenTableStore, readOpenTable } from './open-table-store';

const table = {
  code: 'AbC_123-xyzAbC_123-xyz',
  hostToken: 'host-token',
  expiresAt: '2026-12-11T20:00:00.000Z',
};

describe('readOpenTable', () => {
  it('reads back what was stored', () => {
    expect(readOpenTable(JSON.stringify(table))).toEqual(table);
  });

  it.each([
    ['nothing', null],
    ['something that is not JSON', '{oops'],
    ['a table without its token', JSON.stringify({ ...table, hostToken: undefined })],
  ])('takes %s as no table', (_case, stored) => {
    expect(readOpenTable(stored)).toBeNull();
  });
});

describe('memoryOpenTableStore', () => {
  it('keeps one table per bill until it is removed', async () => {
    const store = memoryOpenTableStore();
    await store.set('b1', table);

    expect(await store.get('b1')).toEqual(table);
    expect(await store.get('b2')).toBeNull();
    await store.remove('b1');
    expect(await store.get('b1')).toBeNull();
  });
});
