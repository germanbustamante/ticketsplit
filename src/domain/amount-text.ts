import type { Cents } from '@ticketsplit/split-core';

/** Cents as a receipt prints them, for editing: 1250 → "12,50" (or "12.50"), no currency. */
export function centsToInput(cents: Cents, decimalSeparator: ',' | '.' = ','): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}${decimalSeparator}${String(abs % 100).padStart(2, '0')}`;
}
