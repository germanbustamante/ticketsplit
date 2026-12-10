import type { SessionView } from '@ticketsplit/contract';
import type { Assignments, Bill } from '@ticketsplit/split-core';

/**
 * Brings what the table decided back into the bill on the host's phone (`TSA-22`).
 *
 * The table started as a snapshot of this bill, so line and person ids match. For every line the
 * table had, the table's shares replace the bill's: the table began with the bill's own and every
 * change since was a claim. A line the host added after opening keeps its shares here; a line the
 * host removed stays removed. Guests who joined under a new name become people of the bill; a
 * person the host already has keeps the host's spelling of their name.
 */
export function applyTableClaims(bill: Bill, view: SessionView): Bill {
  const known = new Set(bill.people.map((person) => person.id));
  const people = [
    ...bill.people,
    ...view.people
      .filter((person) => !known.has(person.id) && isClaimant(view, person.id))
      .map(({ id, name }) => ({ id, name })),
  ];
  const personIds = new Set(people.map((person) => person.id));

  const tableLines = new Set(view.lines.map((line) => line.id));
  const assignments: Assignments = {};
  for (const line of bill.lines) {
    const shares = tableLines.has(line.id) ? view.assignments[line.id] : bill.assignments[line.id];
    const kept = Object.entries(shares ?? {}).filter(
      ([personId, count]) => personIds.has(personId) && count > 0,
    );
    if (kept.length > 0) assignments[line.id] = Object.fromEntries(kept);
  }

  return { ...bill, people, assignments };
}

/** Someone who joined and claimed nothing is not added to the bill: they owe nothing. */
function isClaimant(view: SessionView, personId: string): boolean {
  return Object.values(view.assignments).some((shares) => (shares[personId] ?? 0) > 0);
}

/** What the host sees per person while the table is open: who is in, and what they owe so far. */
export interface TableDiner {
  id: string;
  name: string;
  joined: boolean;
  totalCents: number;
}

export function tableDiners(view: SessionView): TableDiner[] {
  const totals = new Map(view.split.shares.map((share) => [share.personId, share.totalCents]));
  return view.people.map(({ id, name, joined }) => ({
    id,
    name,
    joined,
    totalCents: totals.get(id) ?? 0,
  }));
}
