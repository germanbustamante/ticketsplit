import { Text, type TextProps } from 'react-native';

import { textColors, textStyles, useColors, type ColorToken, type TextVariant } from '@/theme';

export type ThemedTextProps = TextProps & {
  variant?: TextVariant;
  /** Overrides the variant's default colour with another token. */
  color?: ColorToken;
};

/** Every piece of text in the app goes through the type ramp; screens never set a font size. */
export function ThemedText({ variant = 'body', color, style, ...rest }: ThemedTextProps) {
  const colors = useColors();
  return (
    <Text
      style={[textStyles[variant], { color: colors[color ?? textColors[variant]] }, style]}
      {...rest}
    />
  );
}
