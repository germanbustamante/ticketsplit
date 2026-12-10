import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * The phone is the source of truth for a user's bills (ADR 0001). Money is stored in integer
 * cents, like the domain. Children are deleted with their bill.
 */
export const bills = sqliteTable('bills', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  currency: text('currency').notNull(),
  /** ISO 8601. */
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  tipKind: text('tip_kind', { enum: ['none', 'percent', 'amount'] })
    .notNull()
    .default('none'),
  /** Percent for `percent`, cents for `amount`, null for `none`. */
  tipValue: integer('tip_value'),
});

export const people = sqliteTable(
  'people',
  {
    id: text('id').primaryKey(),
    billId: text('bill_id')
      .notNull()
      .references(() => bills.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    position: integer('position').notNull(),
  },
  (t) => [index('people_bill_idx').on(t.billId)],
);

export const lines = sqliteTable(
  'lines',
  {
    id: text('id').primaryKey(),
    billId: text('bill_id')
      .notNull()
      .references(() => bills.id, { onDelete: 'cascade' }),
    description: text('description').notNull(),
    quantity: integer('quantity').notNull().default(1),
    totalCents: integer('total_cents').notNull(),
    position: integer('position').notNull(),
  },
  (t) => [
    index('lines_bill_idx').on(t.billId),
    check('lines_quantity_positive', sql`${t.quantity} > 0`),
  ],
);

/** Who takes part in each line, and with how many shares. */
export const lineShares = sqliteTable(
  'line_shares',
  {
    lineId: text('line_id')
      .notNull()
      .references(() => lines.id, { onDelete: 'cascade' }),
    personId: text('person_id')
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    shares: integer('shares').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.lineId, t.personId] }),
    check('line_shares_positive', sql`${t.shares} > 0`),
  ],
);
