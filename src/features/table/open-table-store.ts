import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

/** A table this phone opened: enough to show its QR again and to close it. */
export const openTableSchema = z.object({
  code: z.string().min(1),
  /** The credential that proves this phone is the host. */
  hostToken: z.string().min(1),
  expiresAt: z.iso.datetime(),
});
export type OpenTable = z.infer<typeof openTableSchema>;

/** The table open for each bill, at most one. */
export interface OpenTableStore {
  get(billId: string): Promise<OpenTable | null>;
  set(billId: string, table: OpenTable): Promise<void>;
  remove(billId: string): Promise<void>;
}

const key = (billId: string) => `open-table.${billId}`;

/** Something stored by another version, or damaged: as if no table were open. */
export function readOpenTable(stored: string | null): OpenTable | null {
  if (stored === null) return null;
  try {
    const table = openTableSchema.safeParse(JSON.parse(stored));
    return table.success ? table.data : null;
  } catch {
    return null;
  }
}

/**
 * The host token is a credential, so the table lives in the Keychain (iOS) or the Keystore
 * (Android), on this device only and left out of backups, not in SQLite with the bill. A table
 * lasts hours; nothing else needs to remember it.
 */
export const secureOpenTableStore: OpenTableStore = {
  async get(billId) {
    return readOpenTable(await SecureStore.getItemAsync(key(billId)));
  },
  async set(billId, table) {
    await SecureStore.setItemAsync(key(billId), JSON.stringify(table), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async remove(billId) {
    await SecureStore.deleteItemAsync(key(billId));
  },
};

/** For tests, and for the web, where the host's flow does not run. */
export function memoryOpenTableStore(): OpenTableStore {
  const tables = new Map<string, OpenTable>();
  return {
    get: async (billId) => tables.get(billId) ?? null,
    set: async (billId, table) => void tables.set(billId, table),
    remove: async (billId) => void tables.delete(billId),
  };
}
