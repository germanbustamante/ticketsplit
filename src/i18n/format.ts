import { formatCents, type Cents } from '@ticketsplit/split-core';

import { locale } from './index';

export function formatMoney(cents: Cents, currency = 'EUR'): string {
  return formatCents(cents, currency, locale);
}

const shortDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });

export function formatShortDate(iso: string): string {
  return shortDate.format(new Date(iso));
}

/** The decimal separator the user's locale writes (and its number keyboard types). */
export const decimalSeparator: ',' | '.' = (1.5).toLocaleString(locale).includes(',') ? ',' : '.';

const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });

/** The time of day, as the user's locale writes it: 21:30, 9:30 PM. */
export function formatTime(iso: string): string {
  return time.format(new Date(iso));
}

/** Whether two instants fall on the same day on this phone's calendar. */
export function isSameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}
