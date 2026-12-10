import { computeSplit, type Bill } from '@ticketsplit/split-core';
import { summaryText } from './summary';

const labels = { tip: 'propina', unassigned: 'Sin asignar', footer: 'Hecho con TicketSplit' };
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

const bill: Bill = {
  id: 'b1',
  title: 'Bodeguita',
  createdAt: '2026-12-10T21:00:00.000Z',
  currency: 'EUR',
  people: [
    { id: 'ana', name: 'Ana' },
    { id: 'luis', name: 'Luis' },
    { id: 'eva', name: 'Eva' },
  ],
  lines: [
    { id: 'beer', description: 'Cerveza', quantity: 3, totalCents: 750 },
    { id: 'bread', description: 'Pan', quantity: 1, totalCents: 200 },
  ],
  assignments: { beer: { ana: 1, luis: 2 } },
  tip: { kind: 'percent', percent: 10 },
};

describe('summaryText', () => {
  it('lists each person who owes something, the tip and what is still unassigned', () => {
    expect(summaryText(bill, computeSplit(bill), euros, labels)).toBe(
      [
        'Bodeguita: 10,45 € (propina 0,95 €)',
        '',
        '• Ana: 2,75 €',
        '• Luis: 5,50 €',
        'Sin asignar: 2,00 €',
        '',
        'Hecho con TicketSplit',
      ].join('\n'),
    );
  });

  it('leaves the tip out when there is none', () => {
    const noTip = {
      ...bill,
      tip: { kind: 'none' } as const,
      assignments: { beer: { ana: 1 }, bread: { eva: 1 } },
    };
    expect(summaryText(noTip, computeSplit(noTip), euros, labels).split('\n')[0]).toBe(
      'Bodeguita: 9,50 €',
    );
  });
});
