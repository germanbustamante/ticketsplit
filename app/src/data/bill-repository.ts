import { asc, desc, eq, sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type { Assignments, Bill, Tip } from '@/domain/bill';
import type { Cents } from '@/domain/money';

import * as schema from './schema';

/** Any synchronous Drizzle SQLite database with our schema: expo-sqlite in the app, sql.js in tests. */
export type Database = BaseSQLiteDatabase<'sync', unknown, typeof schema>;

export interface BillSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  peopleCount: number;
  linesTotalCents: Cents;
}

/** Where bills live. The app reads and writes whole bills: a bill is small, and one write keeps it consistent. */
export interface BillRepository {
  /** Most recently changed first. */
  list(): Promise<BillSummary[]>;
  get(id: string): Promise<Bill | null>;
  /** Creates or replaces the whole bill, in one transaction. */
  save(bill: Bill): Promise<void>;
  remove(id: string): Promise<void>;
}

function tipToColumns(tip: Tip): { tipKind: Tip['kind']; tipValue: number | null } {
  switch (tip.kind) {
    case 'none':
      return { tipKind: 'none', tipValue: null };
    case 'percent':
      return { tipKind: 'percent', tipValue: tip.percent };
    case 'amount':
      return { tipKind: 'amount', tipValue: tip.cents };
  }
}

function tipFromColumns(kind: Tip['kind'], value: number | null): Tip {
  if (kind === 'percent' && value !== null) return { kind: 'percent', percent: value };
  if (kind === 'amount' && value !== null) return { kind: 'amount', cents: value };
  return { kind: 'none' };
}

export class DrizzleBillRepository implements BillRepository {
  constructor(
    private readonly db: Database,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(): Promise<BillSummary[]> {
    const { bills } = schema;
    return this.db
      .select({
        id: bills.id,
        title: bills.title,
        createdAt: bills.createdAt,
        updatedAt: bills.updatedAt,
        // Correlated subqueries, fully qualified: Drizzle drops the table name inside a select.
        peopleCount: sql<number>`(select count(*) from "people" where "people"."bill_id" = "bills"."id")`,
        linesTotalCents: sql<number>`(select coalesce(sum("lines"."total_cents"), 0) from "lines" where "lines"."bill_id" = "bills"."id")`,
      })
      .from(bills)
      .orderBy(desc(bills.updatedAt), desc(bills.createdAt))
      .all();
  }

  async get(id: string): Promise<Bill | null> {
    const { bills, people, lines, lineShares } = schema;
    // Plain selects rather than relational queries: they behave the same on every SQLite driver.
    const [row] = this.db.select().from(bills).where(eq(bills.id, id)).limit(1).all();
    if (!row) return null;

    const personRows = this.db
      .select({ id: people.id, name: people.name })
      .from(people)
      .where(eq(people.billId, id))
      .orderBy(asc(people.position))
      .all();
    const lineRows = this.db
      .select({
        id: lines.id,
        description: lines.description,
        quantity: lines.quantity,
        totalCents: lines.totalCents,
      })
      .from(lines)
      .where(eq(lines.billId, id))
      .orderBy(asc(lines.position))
      .all();
    const shareRows = this.db
      .select({
        lineId: lineShares.lineId,
        personId: lineShares.personId,
        shares: lineShares.shares,
      })
      .from(lineShares)
      .innerJoin(lines, eq(lineShares.lineId, lines.id))
      .where(eq(lines.billId, id))
      .all();

    const assignments: Assignments = {};
    for (const { lineId, personId, shares } of shareRows) {
      (assignments[lineId] ??= {})[personId] = shares;
    }
    return {
      id: row.id,
      title: row.title,
      currency: row.currency,
      createdAt: row.createdAt,
      people: personRows,
      lines: lineRows,
      assignments,
      tip: tipFromColumns(row.tipKind, row.tipValue),
    };
  }

  async save(bill: Bill): Promise<void> {
    const { bills, people, lines, lineShares } = schema;
    const personIds = new Set(bill.people.map((p) => p.id));
    const shareRows = bill.lines.flatMap((line) =>
      Object.entries(bill.assignments[line.id] ?? {})
        // Shares of people no longer at the table, or of zero, mean nothing: they are not stored.
        .filter(([personId, shares]) => personIds.has(personId) && shares > 0)
        .map(([personId, shares]) => ({ lineId: line.id, personId, shares })),
    );
    const row = {
      id: bill.id,
      title: bill.title,
      currency: bill.currency,
      createdAt: bill.createdAt,
      updatedAt: this.now().toISOString(),
      ...tipToColumns(bill.tip),
    };

    this.db.transaction((tx) => {
      tx.insert(bills)
        .values(row)
        .onConflictDoUpdate({
          target: bills.id,
          set: {
            title: row.title,
            currency: row.currency,
            updatedAt: row.updatedAt,
            tipKind: row.tipKind,
            tipValue: row.tipValue,
          },
        })
        .run();
      // Children are rewritten: deleting lines and people cascades to their shares.
      tx.delete(lines).where(eq(lines.billId, bill.id)).run();
      tx.delete(people).where(eq(people.billId, bill.id)).run();
      if (bill.people.length > 0) {
        tx.insert(people)
          .values(
            bill.people.map((p, position) => ({
              id: p.id,
              billId: bill.id,
              name: p.name,
              position,
            })),
          )
          .run();
      }
      if (bill.lines.length > 0) {
        tx.insert(lines)
          .values(
            bill.lines.map((l, position) => ({
              id: l.id,
              billId: bill.id,
              description: l.description,
              quantity: l.quantity,
              totalCents: l.totalCents,
              position,
            })),
          )
          .run();
      }
      if (shareRows.length > 0) tx.insert(lineShares).values(shareRows).run();
    });
  }

  async remove(id: string): Promise<void> {
    this.db.delete(schema.bills).where(eq(schema.bills.id, id)).run();
  }
}
