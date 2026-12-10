import type { TextStyle } from 'react-native';

import type { ColorToken } from './colors';

/**
 * The text ramp, after Apple's text styles so sizes feel native; Android maps them to the same
 * Material roles. Amounts use tabular figures so columns of prices line up. Colours are tokens,
 * resolved at render time by `ThemedText`.
 */
export const textStyles = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  amount: { fontSize: 17, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  amountLarge: { fontSize: 34, lineHeight: 41, fontWeight: '700', fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textStyles;

export const textColors: Record<TextVariant, ColorToken> = {
  largeTitle: 'label',
  title: 'label',
  headline: 'label',
  body: 'label',
  subhead: 'secondaryLabel',
  footnote: 'secondaryLabel',
  caption: 'secondaryLabel',
  amount: 'label',
  amountLarge: 'label',
};
