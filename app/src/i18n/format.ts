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
