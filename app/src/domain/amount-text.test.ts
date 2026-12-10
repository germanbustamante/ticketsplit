import { centsToInput } from './amount-text';
import { parseAmount } from '@ticketsplit/split-core';

describe('centsToInput', () => {
  it('prints cents the way a receipt does', () => {
    expect(centsToInput(1250)).toBe('12,50');
    expect(centsToInput(5)).toBe('0,05');
    expect(centsToInput(-300)).toBe('-3,00');
    expect(centsToInput(123456, '.')).toBe('1234.56');
  });

  it('round-trips through parseAmount', () => {
    for (const cents of [0, 1, 99, 100, 1250, 123456, -300]) {
      expect(parseAmount(centsToInput(cents))).toBe(cents);
    }
  });
});
