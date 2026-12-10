import type { Cents } from '@ticketsplit/split-core';
import type { ParsedReceipt } from './receipt-parser';

/** What a receipt really says, written by a person from the paper. */
export interface ExpectedReceipt {
  lines: { description: string; quantity: number; totalCents: Cents }[];
  printedTotalCents: Cents | null;
}

export interface ReceiptAccuracy {
  expectedLines: number;
  /** Expected lines the parser found, with the right quantity and amount. */
  foundLines: number;
  /** Lines the parser made up or misread: they match no line of the receipt. */
  extraLines: number;
  /** The printed TOTAL was read, and read right. */
  totalMatched: boolean;
}

/**
 * How well a receipt was read. Lines are matched on quantity and amount, the money the split
 * depends on; descriptions are left out, since OCR noise in a name ("TINT0") is the user's to fix
 * in the review and changes no one's share.
 */
export function measureReceipt(parsed: ParsedReceipt, expected: ExpectedReceipt): ReceiptAccuracy {
  const key = (line: { quantity: number; totalCents: Cents }) =>
    `${line.quantity}×${line.totalCents}`;
  const unmatched = new Map<string, number>();
  for (const line of expected.lines) unmatched.set(key(line), (unmatched.get(key(line)) ?? 0) + 1);

  let foundLines = 0;
  let extraLines = 0;
  for (const line of parsed.lines) {
    const left = unmatched.get(key(line)) ?? 0;
    if (left > 0) {
      unmatched.set(key(line), left - 1);
      foundLines += 1;
    } else {
      extraLines += 1;
    }
  }
  return {
    expectedLines: expected.lines.length,
    foundLines,
    extraLines,
    totalMatched: parsed.printedTotalCents === expected.printedTotalCents,
  };
}

export function isPerfect(accuracy: ReceiptAccuracy): boolean {
  return (
    accuracy.foundLines === accuracy.expectedLines &&
    accuracy.extraLines === 0 &&
    accuracy.totalMatched
  );
}
