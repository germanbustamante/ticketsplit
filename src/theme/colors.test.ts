import { Platform } from 'react-native';

import { resolveColors } from './colors';

describe('resolveColors', () => {
  it.each(['light', 'dark'] as const)('gives every token a colour in %s mode', (scheme) => {
    const colors = resolveColors(scheme);
    for (const [token, value] of Object.entries(colors)) {
      expect({ token, value }).toEqual({ token, value: expect.anything() });
    }
  });

  it('falls back to an explicit light/dark pair on the web', () => {
    const select = jest
      .spyOn(Platform, 'select')
      .mockImplementation((spec) => (spec as { default: unknown }).default);
    expect(resolveColors('light').background).toBe('#ffffff');
    expect(resolveColors('dark').background).toBe('#000000');
    select.mockRestore();
  });
});
