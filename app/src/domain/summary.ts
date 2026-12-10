import type { Bill, SplitResult } from './bill';
import type { Cents } from './money';

export interface SummaryLabels {
  tip: string;
  unassigned: string;
  footer: string;
}

/**
 * The whole split as plain text, to paste in the group chat: the bill, then one line per person.
 * Bizum has no public deep link, so this text and the per-person copy are how money gets asked for.
 */
export function summaryText(
  bill: Bill,
  split: SplitResult,
  format: (cents: Cents) => string,
  labels: SummaryLabels,
): string {
  const names = new Map(bill.people.map((p) => [p.id, p.name]));
  const header =
    split.tipCents > 0
      ? `${bill.title}: ${format(split.linesTotalCents + split.tipCents)} (${labels.tip} ${format(split.tipCents)})`
      : `${bill.title}: ${format(split.linesTotalCents)}`;
  const people = split.shares
    .filter((share) => share.totalCents !== 0)
    .map((share) => `• ${names.get(share.personId) ?? ''}: ${format(share.totalCents)}`);
  const unassigned =
    split.unassignedCents > 0 ? [`${labels.unassigned}: ${format(split.unassignedCents)}`] : [];
  return [header, '', ...people, ...unassigned, '', labels.footer].join('\n');
}
