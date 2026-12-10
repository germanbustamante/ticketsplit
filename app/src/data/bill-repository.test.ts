import type { Bill } from '@ticketsplit/split-core';

import { DrizzleBillRepository } from './bill-repository';
import { createTestDatabase } from './test-database';

function aBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: 'bill-1',
    title: 'Bodeguita Romero',
    createdAt: '2026-12-10T21:00:00.000Z',
    currency: 'EUR',
    people: [
      { id: 'ana', name: 'Ana' },
      { id: 'luis', name: 'Luis' },
    ],
    lines: [
      { id: 'l1', description: 'Montadito de pringá', quantity: 2, totalCents: 640 },
      { id: 'l2', description: 'Cerveza', quantity: 3, totalCents: 750 },
    ],
    assignments: { l1: { ana: 1 }, l2: { ana: 1, luis: 2 } },
    tip: { kind: 'percent', percent: 5 },
    ...overrides,
  };
}

async function repository(clock = () => new Date('2026-12-10T22:00:00.000Z')) {
  return new DrizzleBillRepository(await createTestDatabase(), clock);
}

describe('DrizzleBillRepository', () => {
  it('reads back exactly the bill it saved, order and shares included', async () => {
    const repo = await repository();
    const bill = aBill();
    await repo.save(bill);
    expect(await repo.get(bill.id)).toEqual(bill);
  });

  it('returns null for a bill that does not exist', async () => {
    const repo = await repository();
    expect(await repo.get('nope')).toBeNull();
  });

  it('replaces the whole bill on save: removed lines and people are gone', async () => {
    const repo = await repository();
    await repo.save(aBill());
    const edited = aBill({
      title: 'Bodeguita Romero (cena)',
      people: [{ id: 'ana', name: 'Ana' }],
      lines: [{ id: 'l2', description: 'Cerveza', quantity: 3, totalCents: 750 }],
      assignments: { l2: { ana: 1, luis: 2 } },
      tip: { kind: 'amount', cents: 200 },
    });
    await repo.save(edited);
    // Luis left the table, so his share of the beer is not stored.
    expect(await repo.get('bill-1')).toEqual({ ...edited, assignments: { l2: { ana: 1 } } });
  });

  it('keeps every tip kind', async () => {
    const repo = await repository();
    for (const tip of [
      { kind: 'none' },
      { kind: 'percent', percent: 10 },
      { kind: 'amount', cents: 350 },
    ] as const) {
      await repo.save(aBill({ tip }));
      expect((await repo.get('bill-1'))?.tip).toEqual(tip);
    }
  });

  it('lists bills most recently changed first, with people and total', async () => {
    let now = new Date('2026-12-10T22:00:00.000Z');
    const repo = await repository(() => now);
    await repo.save(aBill({ id: 'old', title: 'Old' }));
    now = new Date('2026-12-11T13:00:00.000Z');
    await repo.save(
      aBill({
        id: 'new',
        title: 'New',
        people: [],
        lines: [{ id: 'n1', description: 'Menú del día', quantity: 1, totalCents: 1390 }],
        assignments: {},
      }),
    );

    expect(await repo.list()).toEqual([
      {
        id: 'new',
        title: 'New',
        createdAt: '2026-12-10T21:00:00.000Z',
        updatedAt: '2026-12-11T13:00:00.000Z',
        peopleCount: 0,
        linesTotalCents: 1390,
      },
      {
        id: 'old',
        title: 'Old',
        createdAt: '2026-12-10T21:00:00.000Z',
        updatedAt: '2026-12-10T22:00:00.000Z',
        peopleCount: 2,
        linesTotalCents: 1390,
      },
    ]);
  });

  it('removes a bill with everything in it', async () => {
    const repo = await repository();
    await repo.save(aBill());
    await repo.remove('bill-1');
    expect(await repo.get('bill-1')).toBeNull();
    expect(await repo.list()).toEqual([]);
  });

  it('saves an empty new bill', async () => {
    const repo = await repository();
    const empty = aBill({ people: [], lines: [], assignments: {}, tip: { kind: 'none' } });
    await repo.save(empty);
    expect(await repo.get('bill-1')).toEqual(empty);
  });
});
