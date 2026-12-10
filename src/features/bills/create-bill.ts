import { randomUUID } from 'expo-crypto';

import type { BillRepository } from '@/data/bill-repository';
import { addLine, emptyBill, type LineInput } from '@/domain/bill-editing';
import { t } from '@/i18n';
import { formatShortDate } from '@/i18n/format';

export interface NewBill {
  /** Defaults to one named after today. */
  title?: string | null;
  lines?: readonly LineInput[];
}

/** Starts a new bill (empty, or with the lines read from a receipt), saved so the editor can open it. */
export async function createBill(
  repository: BillRepository,
  { title, lines = [] }: NewBill = {},
  now = new Date(),
): Promise<string> {
  const id = randomUUID();
  const createdAt = now.toISOString();
  const empty = emptyBill(id, title || t.home.defaultTitle(formatShortDate(createdAt)), createdAt);
  await repository.save(lines.reduce((bill, line) => addLine(bill, randomUUID(), line), empty));
  return id;
}
