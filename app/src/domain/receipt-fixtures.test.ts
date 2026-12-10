import fs from 'node:fs';
import path from 'node:path';

import { isPerfect, measureReceipt, type ExpectedReceipt } from './receipt-accuracy';
import { groupIntoRows, parseReceipt, type OcrBlock } from './receipt-parser';

/**
 * The parser against every receipt in __fixtures__/receipts: real OCR output (Vision or ML Kit)
 * and what the paper says. A receipt the parser can't read yet carries `knownIssue` and runs as
 * a failing test, so fixing it is noticed (the test then fails until the flag goes).
 * `npm run receipts:report` prints the accuracy table.
 */
interface ReceiptFixture {
  source: 'synthetic' | 'real';
  engine: 'vision' | 'mlkit';
  note: string;
  expected: ExpectedReceipt;
  ocr: OcrBlock[];
  knownIssue?: string;
}

const dir = path.join(__dirname, '__fixtures__', 'receipts');
const fixtures = fs
  .readdirSync(dir)
  .filter((file) => file.endsWith('.json'))
  .sort()
  .map((file) => ({
    name: file.replace(/\.json$/, ''),
    fixture: JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as ReceiptFixture,
  }));

const report: string[] = [];

describe.each(fixtures)('receipt $name', ({ name, fixture }) => {
  const accuracy = measureReceipt(parseReceipt(groupIntoRows(fixture.ocr)), fixture.expected);
  report.push(
    [
      name.padEnd(36),
      fixture.engine.padEnd(6),
      `${accuracy.foundLines}/${accuracy.expectedLines}`.padStart(5),
      String(accuracy.extraLines).padStart(5),
      (accuracy.totalMatched ? 'yes' : 'NO').padStart(5),
      fixture.knownIssue ? `  known: ${fixture.knownIssue}` : '',
    ].join(' '),
  );

  it('has its expected lines and OCR filled in', () => {
    expect(fixture.ocr.length).toBeGreaterThan(0);
    expect(fixture.expected.lines.length).toBeGreaterThan(0);
  });

  (fixture.knownIssue ? it.failing : it)(`is read right: ${fixture.note}`, () => {
    expect(accuracy).toEqual({
      ...accuracy,
      foundLines: accuracy.expectedLines,
      extraLines: 0,
      totalMatched: true,
    });
    expect(isPerfect(accuracy)).toBe(true);
  });
});

afterAll(() => {
  if (!process.env.RECEIPT_REPORT) return;
  const perfect = report.filter((row) => / {2}0 +yes/.test(row)).length;
  console.log(
    [
      `${'receipt'.padEnd(36)} engine lines extra total`,
      ...report,
      `${perfect}/${report.length} read perfectly`,
    ].join('\n'),
  );
});
