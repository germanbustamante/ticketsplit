import { idSchema } from '@ticketsplit/contract';
import { z } from 'zod';

/** Who this browser is at one table: the person it joined as, and the token that proves it. */
export const seatSchema = z.object({ personId: idSchema, guestToken: z.string().min(1) });
export type Seat = z.infer<typeof seatSchema>;

/** Seats by table code, so reopening the link (or reloading the page) keeps your place. */
export interface SeatStore {
  get(code: string): Seat | null;
  set(code: string, seat: Seat): void;
  remove(code: string): void;
}

const key = (code: string) => `ticketsplit.seat.${code}`;

/** Anything that is not a seat we wrote (an old format, a hand edit) reads as no seat. */
function readSeat(raw: string | null): Seat | null {
  if (raw === null) return null;
  try {
    const seat = seatSchema.safeParse(JSON.parse(raw));
    return seat.success ? seat.data : null;
  } catch {
    return null;
  }
}

export function memorySeatStore(): SeatStore {
  const seats = new Map<string, string>();
  return {
    get: (code) => readSeat(seats.get(key(code)) ?? null),
    set: (code, seat) => void seats.set(key(code), JSON.stringify(seat)),
    remove: (code) => void seats.delete(key(code)),
  };
}

/**
 * The browser's localStorage: no cookie, nothing sent anywhere but our server. Private modes that
 * refuse storage fall back to memory: the seat then lasts as long as the page.
 */
export function browserSeatStore(
  storage: Storage | undefined = globalThis.localStorage,
): SeatStore {
  const fallback = memorySeatStore();
  if (!storage) return fallback;
  return {
    get(code) {
      try {
        return readSeat(storage.getItem(key(code)));
      } catch {
        return fallback.get(code);
      }
    },
    set(code, seat) {
      try {
        storage.setItem(key(code), JSON.stringify(seat));
      } catch {
        fallback.set(code, seat);
      }
    },
    remove(code) {
      try {
        storage.removeItem(key(code));
      } catch {
        fallback.remove(code);
      }
    },
  };
}
