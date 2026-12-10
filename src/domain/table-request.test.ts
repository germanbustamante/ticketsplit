import { LIMITS } from '@ticketsplit/contract';
import type { Bill } from '@ticketsplit/split-core';

import { toTableRequest, type TableRequestLabels } from './table-request';

const labels: TableRequestLabels = {
  untitledBill: 'Cuenta',
  untitledLine: (n) => `Línea ${n}`,
  unnamedPerson: (n) => `Persona ${n}`,
};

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
  assignments: { l1: { ana: 1, luis: 1 } },
  tip: { kind: 'percent', percent: 10 },
};

describe('toTableRequest', () => {
  it('sends the bill as it stands, without its id or dates', () => {
    expect(toTableRequest(bill, labels)).toEqual({
      ok: true,
      request: {
        title: 'Bar Manolo',
        currency: 'EUR',
        people: bill.people,
        lines: bill.lines,
        assignments: { l1: { ana: 1, luis: 1 } },
        tip: { kind: 'percent', percent: 10 },
      },
    });
  });

  it('can open a table before anyone is on the bill: guests add themselves', () => {
    const result = toTableRequest({ ...bill, people: [], assignments: {} }, labels);
    expect(result.ok && result.request.people).toEqual([]);
  });

  it('names what the user left blank, and trims the rest', () => {
    const result = toTableRequest(
      {
        ...bill,
        title: '  ',
        people: [{ id: 'ana', name: ' ' }],
        lines: [
          { id: 'l1', description: '  Caña ', quantity: 1, totalCents: 250 },
          { ...bill.lines[1], description: '' },
        ],
        assignments: {},
      },
      labels,
    );

    expect(result.ok && result.request).toMatchObject({
      title: 'Cuenta',
      people: [{ id: 'ana', name: 'Persona 1' }],
      lines: [{ description: 'Caña' }, { description: 'Línea 2' }],
    });
  });

  it("cuts names to the server's limits", () => {
    const long = 'Croquetas de jamón ibérico '.repeat(10);
    const result = toTableRequest(
      {
        ...bill,
        lines: [{ id: 'l1', description: long, quantity: 1, totalCents: 900 }],
        assignments: {},
      },
      labels,
    );

    const description = result.ok ? result.request.lines[0]?.description : '';
    expect(description).toHaveLength(LIMITS.descriptionLength);
    expect(long.startsWith(description ?? '-')).toBe(true);
  });

  it('drops shares of people no longer on the bill, and empty ones', () => {
    const result = toTableRequest(
      { ...bill, assignments: { l1: { ana: 1, gone: 2 }, l2: { gone: 1 }, l9: { ana: 1 } } },
      labels,
    );
    expect(result.ok && result.request.assignments).toEqual({ l1: { ana: 1 } });
  });

  it.each([
    ['no-lines', { lines: [] }],
    [
      'too-many-lines',
      {
        lines: Array.from({ length: LIMITS.lines + 1 }, (_, i) => ({
          id: `l${i}`,
          description: 'Caña',
          quantity: 1,
          totalCents: 250,
        })),
      },
    ],
    [
      'too-many-people',
      { people: Array.from({ length: LIMITS.people + 1 }, (_, i) => ({ id: `p${i}`, name: 'P' })) },
    ],
    [
      'amount-out-of-range',
      { lines: [{ id: 'l1', description: 'Dto.', quantity: 1, totalCents: -100 }] },
    ],
    ['invalid', { tip: { kind: 'percent', percent: 150 } }],
  ] as const)('says %s when the server would refuse the bill', (problem, change) => {
    expect(toTableRequest({ ...bill, ...change, assignments: {} } as Bill, labels)).toEqual({
      ok: false,
      problem,
    });
  });
});
