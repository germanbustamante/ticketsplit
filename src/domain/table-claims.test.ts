import type { SessionView } from '@ticketsplit/contract';
import type { Bill } from '@ticketsplit/split-core';

import { applyTableClaims, tableDiners } from './table-claims';

const bill: Bill = {
  id: 'b1',
  title: 'Bar Manolo',
  createdAt: '2026-12-10T20:00:00.000Z',
  currency: 'EUR',
  people: [
    { id: 'ana', name: 'Ana' },
    { id: 'luis', name: 'Luis' },
  ],
  lines: [
    { id: 'l1', description: 'Cerveza', quantity: 2, totalCents: 500 },
    { id: 'l2', description: 'Tortilla', quantity: 1, totalCents: 1200 },
  ],
  assignments: { l1: { ana: 1 } },
  tip: { kind: 'percent', percent: 10 },
};

function view(overrides: Partial<SessionView> = {}): SessionView {
  return {
    code: 'AAAAAAAAAAAAAAAAAAAAAA',
    title: 'Bar Manolo',
    currency: 'EUR',
    tip: { kind: 'percent', percent: 10 },
    createdAt: '2026-12-10T20:00:00.000Z',
    expiresAt: '2026-12-11T20:00:00.000Z',
    version: 3,
    people: [
      { id: 'ana', name: 'Ana', joined: true },
      { id: 'luis', name: 'Luis', joined: false },
    ],
    lines: [
      { id: 'l1', description: 'Cerveza', quantity: 2, totalCents: 500 },
      { id: 'l2', description: 'Tortilla', quantity: 1, totalCents: 1200 },
    ],
    assignments: { l1: { ana: 1, luis: 1 } },
    split: {
      shares: [
        { personId: 'ana', subtotalCents: 250, tipCents: 25, totalCents: 275 },
        { personId: 'luis', subtotalCents: 250, tipCents: 25, totalCents: 275 },
      ],
      linesTotalCents: 1700,
      unassignedCents: 1200,
      unassignedLineIds: ['l2'],
      tipCents: 170,
      grandTotalCents: 1870,
    },
    ...overrides,
  };
}

describe('applyTableClaims', () => {
  it("takes the table's shares for the lines it had", () => {
    const result = applyTableClaims(bill, view());
    expect(result.assignments).toEqual({ l1: { ana: 1, luis: 1 } });
    expect(result.people).toEqual(bill.people);
  });

  it('unassigns a line the table left unclaimed, even if the bill had it assigned', () => {
    const result = applyTableClaims(bill, view({ assignments: { l2: { luis: 1 } } }));
    expect(result.assignments).toEqual({ l2: { luis: 1 } });
  });

  it('adds a guest who joined under a new name and claimed something', () => {
    const result = applyTableClaims(
      bill,
      view({
        people: [...view().people, { id: 'guest-1', name: 'Marta', joined: true }],
        assignments: { l2: { 'guest-1': 2, ana: 1 } },
      }),
    );
    expect(result.people).toEqual([...bill.people, { id: 'guest-1', name: 'Marta' }]);
    expect(result.assignments).toEqual({ l2: { 'guest-1': 2, ana: 1 } });
  });

  it('leaves out a guest who joined but claimed nothing', () => {
    const result = applyTableClaims(
      bill,
      view({ people: [...view().people, { id: 'guest-1', name: 'Marta', joined: true }] }),
    );
    expect(result.people.map((person) => person.id)).toEqual(['ana', 'luis']);
  });

  it("keeps the host's name for a person the bill already has", () => {
    const renamed = { ...bill, people: [{ id: 'ana', name: 'Ana María' }, bill.people[1]!] };
    expect(applyTableClaims(renamed, view()).people[0]).toEqual({ id: 'ana', name: 'Ana María' });
  });

  it('keeps the shares of a line added after the table opened', () => {
    const later = {
      ...bill,
      lines: [...bill.lines, { id: 'l3', description: 'Café', quantity: 1, totalCents: 150 }],
      assignments: { ...bill.assignments, l3: { luis: 1 } },
    };
    expect(applyTableClaims(later, view()).assignments).toEqual({
      l1: { ana: 1, luis: 1 },
      l3: { luis: 1 },
    });
  });

  it('does not bring back a line the host removed after opening', () => {
    const fewer = { ...bill, lines: [bill.lines[1]!], assignments: {} };
    expect(
      applyTableClaims(fewer, view({ assignments: { l1: { ana: 1 }, l2: { luis: 1 } } })),
    ).toMatchObject({ lines: [bill.lines[1]], assignments: { l2: { luis: 1 } } });
  });

  it('changes nothing but the people and the shares', () => {
    const result = applyTableClaims(bill, view());
    expect({ ...result, people: bill.people, assignments: bill.assignments }).toEqual(bill);
  });
});

describe('tableDiners', () => {
  it('lists everyone at the table with what they owe so far, tip included', () => {
    expect(tableDiners(view())).toEqual([
      { id: 'ana', name: 'Ana', joined: true, totalCents: 275 },
      { id: 'luis', name: 'Luis', joined: false, totalCents: 275 },
    ]);
  });

  it('shows zero for someone the split has no share for yet', () => {
    const empty = view({ split: { ...view().split, shares: [] } });
    expect(tableDiners(empty).map((diner) => diner.totalCents)).toEqual([0, 0]);
  });
});
