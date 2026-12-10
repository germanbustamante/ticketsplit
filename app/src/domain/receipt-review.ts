import { centsToInput } from './amount-text';
import type { LineInput } from './bill-editing';
import { parseAmount, type Cents } from '@ticketsplit/split-core';
import type { ParsedReceipt } from './receipt-parser';

/**
 * The receipt as the user reviews it before it becomes a bill: what OCR read, editable. Amounts
 * stay as typed text until the end, so a half-typed "12," is not lost or reformatted mid-edit.
 */
export interface DraftLine {
  key: string;
  description: string;
  quantity: number;
  amount: string;
  /** The receipt row this line was read from; null for a line the user added. */
  source: string | null;
}

export function draftFromReceipt(
  receipt: ParsedReceipt,
  newKey: () => string,
  decimalSeparator: ',' | '.' = ',',
): DraftLine[] {
  return receipt.lines.map((line) => ({
    key: newKey(),
    description: sentenceCase(line.description),
    quantity: line.quantity,
    amount: centsToInput(line.totalCents, decimalSeparator),
    source: line.source,
  }));
}

export function blankDraftLine(key: string): DraftLine {
  return { key, description: '', quantity: 1, amount: '', source: null };
}

/** A line the user cleared completely: dropped rather than reported as an error. */
function isBlank(line: DraftLine): boolean {
  return !line.description.trim() && !line.amount.trim();
}

export interface ReviewTotals {
  /** Sum of the lines whose amount reads as money; the others are flagged, not guessed. */
  linesTotalCents: Cents;
  /** printedTotal - linesTotal, null when the receipt's TOTAL was not found. */
  mismatchCents: Cents | null;
}

export function reviewTotals(
  lines: readonly DraftLine[],
  printedTotalCents: Cents | null,
): ReviewTotals {
  const linesTotalCents = lines.reduce((sum, line) => sum + (parseAmount(line.amount) ?? 0), 0);
  return {
    linesTotalCents,
    mismatchCents: printedTotalCents === null ? null : printedTotalCents - linesTotalCents,
  };
}

export type LineProblem = 'description' | 'amount';

export type ReviewResult =
  { ok: true; lines: LineInput[] } | { ok: false; problems: Record<string, LineProblem[]> };

/** The bill lines the review stands for, or what still has to be fixed, line by line. */
export function finishReview(lines: readonly DraftLine[]): ReviewResult {
  const problems: Record<string, LineProblem[]> = {};
  const inputs: LineInput[] = [];
  for (const line of lines) {
    if (isBlank(line)) continue;
    const totalCents = parseAmount(line.amount);
    const lineProblems: LineProblem[] = [];
    if (!line.description.trim()) lineProblems.push('description');
    if (totalCents === null) lineProblems.push('amount');
    if (lineProblems.length > 0) {
      problems[line.key] = lineProblems;
      continue;
    }
    inputs.push({
      description: line.description.trim(),
      quantity: line.quantity,
      totalCents: totalCents!,
    });
  }
  return Object.keys(problems).length > 0 ? { ok: false, problems } : { ok: true, lines: inputs };
}

const HAS_DIGIT_RE = /\d/;
const LETTERS_RE = /\p{L}/gu;

/**
 * The restaurant's name, as receipts print it on top: the first row before any line was read that
 * is mostly letters ("BAR LA ESQUINA", not "C/ Feria 12" or "CIF B-41234567"). Null when unsure.
 */
export function guessTitle(rows: readonly string[], receipt: ParsedReceipt): string | null {
  const firstSource = receipt.lines[0]?.source;
  for (const row of rows) {
    if (row === firstSource) break;
    const text = row.trim();
    if (HAS_DIGIT_RE.test(text)) continue;
    const letters = text.match(LETTERS_RE)?.length ?? 0;
    if (letters >= 3 && letters / text.replace(/\s/g, '').length >= 0.8) return titleCase(text);
  }
  return null;
}

const isAllCaps = (text: string) =>
  text === text.toLocaleUpperCase('es') && text !== text.toLocaleLowerCase('es');

/** "PAVIAS DE BACALAO" → "Pavias de bacalao": receipts shout, the split summary shouldn't. */
function sentenceCase(text: string): string {
  if (!isAllCaps(text)) return text;
  const lower = text.toLocaleLowerCase('es');
  return lower.charAt(0).toLocaleUpperCase('es') + lower.slice(1);
}

/** "BAR LA ESQUINA" → "Bar La Esquina"; mixed case is left as the restaurant wrote it. */
function titleCase(text: string): string {
  if (!isAllCaps(text)) return text;
  return text
    .toLocaleLowerCase('es')
    .replace(
      /(^|\s)(\p{L})/gu,
      (_, space: string, letter: string) => space + letter.toLocaleUpperCase('es'),
    );
}
