import { en } from './en';
import { es, type Strings } from './es';

/**
 * The device's language, read once through Intl (Hermes reports the system locale; changing it
 * restarts the app on both platforms). Spanish is the launch market and the source copy; anything
 * else gets English.
 */
export const locale: string = Intl.DateTimeFormat().resolvedOptions().locale;

export function stringsFor(tag: string): Strings {
  return tag.toLowerCase().startsWith('es') ? es : en;
}

export const t: Strings = stringsFor(locale);

export type { Strings };
