import type { Assignments, Bill, BillLine, Person, Tip } from './bill';
import type { Cents } from './money';

/**
 * Every change a user can make to a bill, as pure functions: the screens and the store only call
 * these, so the rules (who can be removed, what a removal takes with it) live and are tested here.
 */

export function emptyBill(id: string, title: string, createdAt: string, currency = 'EUR'): Bill {
  return {
    id,
    title,
    createdAt,
    currency,
    people: [],
    lines: [],
    assignments: {},
    tip: { kind: 'none' },
  };
}

export function renameBill(bill: Bill, title: string): Bill {
  return { ...bill, title };
}

/** Trims the name; a blank name adds nobody. */
export function addPerson(bill: Bill, person: Person): Bill {
  const name = person.name.trim();
  if (!name) return bill;
  return { ...bill, people: [...bill.people, { id: person.id, name }] };
}

export function renamePerson(bill: Bill, personId: string, name: string): Bill {
  return {
    ...bill,
    people: bill.people.map((p) => (p.id === personId ? { ...p, name } : p)),
  };
}

/** Removes the person and their part of every line; a line left with nobody becomes unassigned. */
export function removePerson(bill: Bill, personId: string): Bill {
  const assignments: Assignments = {};
  for (const [lineId, participants] of Object.entries(bill.assignments)) {
    const { [personId]: _removed, ...rest } = participants;
    if (Object.keys(rest).length > 0) assignments[lineId] = rest;
  }
  return { ...bill, people: bill.people.filter((p) => p.id !== personId), assignments };
}

export type LineInput = Omit<BillLine, 'id'>;

export function addLine(bill: Bill, id: string, line: LineInput): Bill {
  return { ...bill, lines: [...bill.lines, { id, ...normalizeLine(line) }] };
}

export function updateLine(bill: Bill, lineId: string, line: LineInput): Bill {
  return {
    ...bill,
    lines: bill.lines.map((l) => (l.id === lineId ? { id: lineId, ...normalizeLine(line) } : l)),
  };
}

export function removeLine(bill: Bill, lineId: string): Bill {
  const { [lineId]: _removed, ...assignments } = bill.assignments;
  return { ...bill, lines: bill.lines.filter((l) => l.id !== lineId), assignments };
}

export function setTip(bill: Bill, tip: Tip): Bill {
  return { ...bill, tip };
}

export function updateAssignments(bill: Bill, update: (a: Assignments) => Assignments): Bill {
  return { ...bill, assignments: update(bill.assignments) };
}

/** A bill nobody started: leaving it should not leave an empty entry in the history. */
export function isBlank(bill: Bill): boolean {
  return bill.people.length === 0 && bill.lines.length === 0;
}

function normalizeLine({ description, quantity, totalCents }: LineInput): LineInput {
  return {
    description: description.trim(),
    quantity: Math.max(1, Math.round(quantity)),
    totalCents: Math.round(totalCents) as Cents,
  };
}
