import {
  createSessionRequestSchema,
  LIMITS,
  type SessionAssignments,
  type ValidCreateSessionRequest,
} from '@ticketsplit/contract';
import type { Bill } from '@ticketsplit/split-core';

/** Why a bill cannot go to the table as it stands; each has its own message. */
export type TableRequestProblem =
  'no-lines' | 'too-many-lines' | 'too-many-people' | 'amount-out-of-range' | 'invalid';

export type TableRequestResult =
  { ok: true; request: ValidCreateSessionRequest } | { ok: false; problem: TableRequestProblem };

/** What to call things the user left blank: the server needs a name for each. */
export interface TableRequestLabels {
  untitledBill: string;
  untitledLine: (position: number) => string;
  unnamedPerson: (position: number) => string;
}

function clip(text: string, max: number): string {
  return text.trim().slice(0, max).trim();
}

/**
 * The bill as the server takes it to open a table (`POST /sessions`), checked against the same
 * contract the server validates with, so a bill the server would refuse never leaves the phone.
 *
 * Blank names get a label and long ones are cut to the server's limits: a guest still recognises
 * "Croquetas de jamón ibérico de bell…". Shares of people no longer on the bill are dropped, as
 * the repository does when it saves.
 */
export function toTableRequest(bill: Bill, labels: TableRequestLabels): TableRequestResult {
  if (bill.lines.length === 0) return { ok: false, problem: 'no-lines' };
  if (bill.lines.length > LIMITS.lines) return { ok: false, problem: 'too-many-lines' };
  if (bill.people.length > LIMITS.people) return { ok: false, problem: 'too-many-people' };
  if (bill.lines.some((line) => line.totalCents < 0 || line.totalCents > LIMITS.lineCents)) {
    return { ok: false, problem: 'amount-out-of-range' };
  }

  const personIds = new Set(bill.people.map((person) => person.id));
  const assignments: SessionAssignments = {};
  for (const line of bill.lines) {
    const shares = Object.entries(bill.assignments[line.id] ?? {}).filter(
      ([personId, count]) => personIds.has(personId) && count > 0,
    );
    if (shares.length > 0) assignments[line.id] = Object.fromEntries(shares);
  }

  const parsed = createSessionRequestSchema.safeParse({
    title: clip(bill.title, LIMITS.titleLength) || labels.untitledBill,
    currency: bill.currency,
    people: bill.people.map((person, index) => ({
      id: person.id,
      name: clip(person.name, LIMITS.nameLength) || labels.unnamedPerson(index + 1),
    })),
    lines: bill.lines.map((line, index) => ({
      id: line.id,
      description:
        clip(line.description, LIMITS.descriptionLength) || labels.untitledLine(index + 1),
      quantity: line.quantity,
      totalCents: line.totalCents,
    })),
    assignments,
    tip: bill.tip,
  });
  return parsed.success ? { ok: true, request: parsed.data } : { ok: false, problem: 'invalid' };
}
