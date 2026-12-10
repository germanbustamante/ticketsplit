import { estimateSlope, groupIntoRows, parseReceipt, type OcrBlock } from './receipt-parser';

const BAR_TICKET = `
BAR LA ESQUINA
C/ Sierpes 12, 41004 Sevilla
CIF B12345678 Tel 954 123 456
Fecha 10/12/2026 Hora 21:34 Mesa 4
2 CAÑA 2,40 4,80
1 TINTO VERANO 3,00
RACION CALAMARES 2X9,50 19,00
Ensalada mixta 8,50
AGUA 2 x 1,80 3,60
DESCUENTO -2,00
SUBTOTAL 36,90
BASE IMP. 33,55 IVA 10% 3,35
TOTAL 36,90 €
EFECTIVO 40,00
CAMBIO 3,10
GRACIAS POR SU VISITA
`
  .trim()
  .split('\n');

describe('parseReceipt', () => {
  const result = parseReceipt(BAR_TICKET);

  it('reads every item line with quantity and total', () => {
    expect(
      result.lines.map(({ description, quantity, totalCents }) => ({
        description,
        quantity,
        totalCents,
      })),
    ).toEqual([
      { description: 'CAÑA', quantity: 2, totalCents: 480 },
      { description: 'TINTO VERANO', quantity: 1, totalCents: 300 },
      { description: 'RACION CALAMARES', quantity: 2, totalCents: 1900 },
      { description: 'Ensalada mixta', quantity: 1, totalCents: 850 },
      { description: 'AGUA', quantity: 2, totalCents: 360 },
      { description: 'DESCUENTO', quantity: 1, totalCents: -200 },
    ]);
  });

  it('finds the printed total and checks it against the lines', () => {
    expect(result.printedTotalCents).toBe(3690);
    expect(result.linesTotalCents).toBe(3690);
    expect(result.mismatchCents).toBe(0);
  });

  it('keeps unit prices when printed', () => {
    expect(result.lines[0].unitCents).toBe(240);
    expect(result.lines[2].unitCents).toBe(950);
  });

  it('flags a mismatch when a line was missed', () => {
    const partial = parseReceipt(['2 CAÑA 2,40 4,80', 'TOTAL 10,00']);

    expect(partial.mismatchCents).toBe(520);
  });

  it('returns no total when none is printed', () => {
    expect(parseReceipt(['Pizza 12,00']).printedTotalCents).toBeNull();
  });

  it('ignores rows without a price-looking amount', () => {
    expect(parseReceipt(['Comensales 4', 'Mesa 12', '10/12/2026 21:34']).lines).toEqual([]);
  });
});

describe('groupIntoRows', () => {
  it('joins fragments on the same visual row, left to right', () => {
    const rows = groupIntoRows([
      { text: '4,80', x: 0.8, y: 0.101, width: 0.1, height: 0.02 },
      { text: '2 CAÑA', x: 0.05, y: 0.1, width: 0.3, height: 0.02 },
      { text: 'TOTAL', x: 0.05, y: 0.2, width: 0.2, height: 0.02 },
      { text: '36,90', x: 0.8, y: 0.205, width: 0.1, height: 0.02 },
    ]);

    expect(rows).toEqual(['2 CAÑA 4,80', 'TOTAL 36,90']);
  });

  it('keeps separate rows apart even when close', () => {
    const rows = groupIntoRows([
      { text: 'CAÑA 2,40', x: 0.05, y: 0.1, width: 0.5, height: 0.02 },
      { text: 'AGUA 1,80', x: 0.05, y: 0.125, width: 0.5, height: 0.02 },
    ]);

    expect(rows).toEqual(['CAÑA 2,40', 'AGUA 1,80']);
  });

  /** A receipt photographed at a tilt: centers on a row climb `slope` per unit of width. */
  function tilted(slope: number): OcrBlock[] {
    const rows = [
      ['2 CAÑAS', '3,00'],
      ['1 SALMOREJO', '6,50'],
      ['2 PAVIAS DE BACALAO', '7,00'],
      ['1 SOLOMILLO AL WHISKY', '9,80'],
      ['TOTAL', '26,30'],
    ];
    return rows.flatMap(([name, price], i) => {
      const y = 0.2 + i * 0.05;
      return [
        { text: name, x: 0.08, y: y + slope * 0.28, width: 0.4, height: 0.025 },
        { text: price, x: 0.8, y: y + slope * 0.85, width: 0.1, height: 0.025 },
      ];
    });
  }

  it.each([0.04, -0.06, 0.12])(
    'takes the tilt of a hand-held photo out first (slope %p)',
    (slope) => {
      expect(groupIntoRows(tilted(slope))).toEqual([
        '2 CAÑAS 3,00',
        '1 SALMOREJO 6,50',
        '2 PAVIAS DE BACALAO 7,00',
        '1 SOLOMILLO AL WHISKY 9,80',
        'TOTAL 26,30',
      ]);
    },
  );
});

describe('estimateSlope', () => {
  it('finds no tilt on an upright receipt', () => {
    expect(estimateSlope(tiltedBy(0))).toBe(0);
  });

  it('finds the tilt the rows were photographed at', () => {
    expect(estimateSlope(tiltedBy(0.05))).toBeCloseTo(0.05, 2);
    expect(estimateSlope(tiltedBy(-0.08))).toBeCloseTo(-0.08, 2);
  });

  it('says nothing about a single column of text', () => {
    const column = [0.1, 0.2, 0.3].map((y) => ({
      text: 'GRACIAS',
      x: 0.3,
      y,
      width: 0.3,
      height: 0.02,
    }));
    expect(estimateSlope(column)).toBe(0);
  });

  function tiltedBy(slope: number): OcrBlock[] {
    return [0, 1, 2, 3, 4, 5].flatMap((i) => [
      { text: `PLATO ${i}`, x: 0.1, y: 0.1 + i * 0.06 + slope * 0.25, width: 0.3, height: 0.02 },
      { text: `${i},00`, x: 0.8, y: 0.1 + i * 0.06 + slope * 0.85, width: 0.1, height: 0.02 },
    ]);
  }
});
