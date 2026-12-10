import { randomUUID } from 'expo-crypto';

import type { BillRepository } from '@/data/bill-repository';
import { emptyBill } from '@/domain/bill-editing';
import { t } from '@/i18n';
import { formatShortDate } from '@/i18n/format';

/** Starts a new, empty bill named after today, saved so the editor can open it. */
export async function createBill(repository: BillRepository, now = new Date()): Promise<string> {
  const id = randomUUID();
  const createdAt = now.toISOString();
  await repository.save(emptyBill(id, t.home.defaultTitle(formatShortDate(createdAt)), createdAt));
  return id;
}
