import { en } from './en';
import { es } from './es';
import { stringsFor } from './index';

function shape(value: unknown): unknown {
  if (typeof value === 'function') return 'fn';
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

describe('i18n', () => {
  it('has the same keys in every language', () => {
    expect(shape(en)).toEqual(shape(es));
  });

  it('picks Spanish for any Spanish locale and English otherwise', () => {
    expect(stringsFor('es-ES')).toBe(es);
    expect(stringsFor('es-MX')).toBe(es);
    expect(stringsFor('en-GB')).toBe(en);
    expect(stringsFor('de-DE')).toBe(en);
  });
});
