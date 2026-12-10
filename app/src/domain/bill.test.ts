import { assignLineTo, computeSplit, shareWithEveryone, toggleParticipant, type Bill } from './bill';

const people = [
  { id: 'ana', name: 'Ana' },
  { id: 'bea', name: 'Bea' },
  { id: 'carlos', name: 'Carlos' },
];

function bill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: 'b1',
    title: 'Cena',
    createdAt: '2026-12-10T21:00:00Z',
    currency: 'EUR',
    people,
    lines: [
      { id: 'pan', description: 'Pan', quantity: 1, totalCents: 300 },
      { id: 'pizza', description: 'Pizza', quantity: 1, totalCents: 1200 },
      { id: 'ensalada', description: 'Ensalada', quantity: 1, totalCents: 900 },
      { id: 'vino', description: 'Vino', quantity: 1, totalCents: 1000 },
    ],
    assignments: {},
    tip: { kind: 'none' },
    ...overrides,
  };
}

describe('computeSplit', () => {
  it('splits individual and shared lines, cent-exact', () => {
    let a = shareWithEveryone({}, 'pan', people);
    a = assignLineTo(a, 'pizza', 'ana');
    a = assignLineTo(a, 'ensalada', 'bea');
    a = toggleParticipant(a, 'vino', 'bea');
    a = toggleParticipant(a, 'vino', 'carlos');

    const result = computeSplit(bill({ assignments: a }));

    expect(result.shares.map((s) => s.totalCents)).toEqual([1300, 1500, 600]);
    expect(result.grandTotalCents).toBe(3400);
    expect(result.unassignedCents).toBe(0);
  });

  it('reports unassigned lines and does not charge them to anybody', () => {
    const result = computeSplit(bill({ assignments: assignLineTo({}, 'pizza', 'ana') }));

    expect(result.unassignedLineIds).toEqual(['pan', 'ensalada', 'vino']);
    expect(result.unassignedCents).toBe(2200);
    expect(result.grandTotalCents).toBe(1200);
  });

  it('distributes a percentage tip in proportion to what each person had', () => {
    let a = assignLineTo({}, 'pan', 'ana');
    a = assignLineTo(a, 'pizza', 'ana');
    a = assignLineTo(a, 'ensalada', 'bea');
    a = assignLineTo(a, 'vino', 'carlos');

    const result = computeSplit(bill({ assignments: a, tip: { kind: 'percent', percent: 10 } }));

    expect(result.tipCents).toBe(340);
    expect(result.shares.map((s) => s.tipCents)).toEqual([150, 90, 100]);
    expect(result.grandTotalCents).toBe(3740);
  });

  it('ignores assignments to people no longer at the table', () => {
    const result = computeSplit(bill({ assignments: { pizza: { ghost: 1, ana: 1 } } }));

    expect(result.shares[0].subtotalCents).toBe(1200);
  });

  it('toggling a participant twice removes them', () => {
    const a = toggleParticipant(toggleParticipant({}, 'vino', 'ana'), 'vino', 'ana');

    expect(a.vino).toEqual({});
  });
});
