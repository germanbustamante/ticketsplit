import { parseReceipt } from './receipt-parser';
import {
  blankDraftLine,
  draftFromReceipt,
  finishReview,
  guessTitle,
  reviewTotals,
  type DraftLine,
} from './receipt-review';

const rows = [
  'BAR LA ESQUINA',
  'C/ Feria 12, Sevilla',
  'Mesa 4 10/12/2026 21:40',
  '2 CAÑAS 3,00',
  '1 SALMOREJO 6,50',
  'TOTAL 9,50',
  'GRACIAS POR SU VISITA',
];
const receipt = parseReceipt(rows);

function keys() {
  let n = 0;
  return () => `k${++n}`;
}

describe('draftFromReceipt', () => {
  it('turns every parsed line into an editable one that remembers its row', () => {
    expect(draftFromReceipt(receipt, keys())).toEqual([
      { key: 'k1', description: 'Cañas', quantity: 2, amount: '3,00', source: '2 CAÑAS 3,00' },
      {
        key: 'k2',
        description: 'Salmorejo',
        quantity: 1,
        amount: '6,50',
        source: '1 SALMOREJO 6,50',
      },
    ]);
  });

  it('writes names the receipt prints in capitals in sentence case, and keeps the rest', () => {
    const shouting = parseReceipt(['2 PAVIAS DE BACALAO 7,00', '1 Tinto de verano 2,50']);
    expect(draftFromReceipt(shouting, keys()).map((l) => l.description)).toEqual([
      'Pavias de bacalao',
      'Tinto de verano',
    ]);
  });

  it('writes amounts with the decimal separator the keyboard types', () => {
    expect(draftFromReceipt(receipt, keys(), '.').map((l) => l.amount)).toEqual(['3.00', '6.50']);
  });
});

describe('reviewTotals', () => {
  const draft = draftFromReceipt(receipt, keys());

  it('adds up the lines and compares them with the printed TOTAL', () => {
    expect(reviewTotals(draft, 950)).toEqual({ linesTotalCents: 950, mismatchCents: 0 });
  });

  it('shows what is missing after a line is removed, and what is over after one is added', () => {
    expect(reviewTotals(draft.slice(1), 950).mismatchCents).toBe(300);
    const extra: DraftLine = { ...blankDraftLine('k9'), description: 'Pan', amount: '1,20' };
    expect(reviewTotals([...draft, extra], 950).mismatchCents).toBe(-120);
  });

  it('counts a half-typed amount as nothing yet', () => {
    const typing = [{ ...draft[0], amount: '3,' }, draft[1]];
    expect(reviewTotals(typing, 950).linesTotalCents).toBe(650);
  });

  it('has no mismatch when the receipt had no TOTAL', () => {
    expect(reviewTotals(draft, null).mismatchCents).toBeNull();
  });
});

describe('finishReview', () => {
  it('gives the bill lines, trimmed', () => {
    const draft = draftFromReceipt(receipt, keys());
    draft[0] = { ...draft[0], description: '  Cañas ' };
    expect(finishReview(draft)).toEqual({
      ok: true,
      lines: [
        { description: 'Cañas', quantity: 2, totalCents: 300 },
        { description: 'Salmorejo', quantity: 1, totalCents: 650 },
      ],
    });
  });

  it('drops lines the user emptied', () => {
    const result = finishReview([blankDraftLine('k1')]);
    expect(result).toEqual({ ok: true, lines: [] });
  });

  it('says which lines still need a description or a valid amount', () => {
    const result = finishReview([
      { ...blankDraftLine('k1'), amount: '2,00' },
      { ...blankDraftLine('k2'), description: 'Pan', amount: 'dos' },
      { ...blankDraftLine('k3'), description: 'Vino', amount: '4,00' },
    ]);
    expect(result).toEqual({ ok: false, problems: { k1: ['description'], k2: ['amount'] } });
  });
});

describe('guessTitle', () => {
  it("takes the restaurant's name from the header, in title case", () => {
    expect(guessTitle(rows, receipt)).toBe('Bar La Esquina');
  });

  it('keeps a name the receipt already writes in mixed case', () => {
    const named = ['Casa Morales', ...rows.slice(3)];
    expect(guessTitle(named, parseReceipt(named))).toBe('Casa Morales');
  });

  it('skips addresses, tax ids and symbols', () => {
    const header = ['CIF B-41234567', '*** ***', '2 CAÑAS 3,00', 'TOTAL 3,00'];
    expect(guessTitle(header, parseReceipt(header))).toBeNull();
  });

  it('never takes a row from below the first line', () => {
    const noHeader = ['2 CAÑAS 3,00', 'GRACIAS POR SU VISITA'];
    expect(guessTitle(noHeader, parseReceipt(noHeader))).toBeNull();
  });
});
