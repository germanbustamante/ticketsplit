import { isPerfect, measureReceipt, type ExpectedReceipt } from './receipt-accuracy';
import { parseReceipt } from './receipt-parser';

const expected: ExpectedReceipt = {
  printedTotalCents: 950,
  lines: [
    { description: 'CAÑAS', quantity: 2, totalCents: 300 },
    { description: 'SALMOREJO', quantity: 1, totalCents: 650 },
  ],
};

describe('measureReceipt', () => {
  it('is perfect when every line and the total are read, whatever OCR did to the names', () => {
    const parsed = parseReceipt(['2 CANAS 3,00', '1 SALM0REJO 6,50', 'TOTAL 9,50']);
    const accuracy = measureReceipt(parsed, expected);
    expect(accuracy).toEqual({
      expectedLines: 2,
      foundLines: 2,
      extraLines: 0,
      totalMatched: true,
    });
    expect(isPerfect(accuracy)).toBe(true);
  });

  it('counts a misread amount as a line missed and a line made up', () => {
    const parsed = parseReceipt(['2 CAÑAS 8,00', '1 SALMOREJO 6,50', 'TOTAL 9,50']);
    expect(measureReceipt(parsed, expected)).toEqual({
      expectedLines: 2,
      foundLines: 1,
      extraLines: 1,
      totalMatched: true,
    });
  });

  it('matches each expected line once, even when two lines cost the same', () => {
    const twice: ExpectedReceipt = {
      printedTotalCents: 500,
      lines: [
        { description: 'TINTO', quantity: 1, totalCents: 250 },
        { description: 'TINTO', quantity: 1, totalCents: 250 },
      ],
    };
    const parsed = parseReceipt(['1 TINTO 2,50', '1 TINTO 2,50', '1 TINTO 2,50', 'TOTAL 5,00']);
    expect(measureReceipt(parsed, twice)).toMatchObject({ foundLines: 2, extraLines: 1 });
  });

  it('flags a total that was missed or misread', () => {
    const parsed = parseReceipt(['2 CAÑAS 3,00', '1 SALMOREJO 6,50']);
    const accuracy = measureReceipt(parsed, expected);
    expect(accuracy.totalMatched).toBe(false);
    expect(isPerfect(accuracy)).toBe(false);
  });
});
