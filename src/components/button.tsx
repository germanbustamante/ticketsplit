import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { minTouchTarget, radius, spacing, useColors, type ColorToken } from '@/theme';

import { ThemedText } from './themed-text';

const variants = {
  primary: { background: 'tint', foreground: 'onTint' },
  secondary: { background: 'fill', foreground: 'tint' },
  destructive: { background: 'fill', foreground: 'destructive' },
  plain: { background: null, foreground: 'tint' },
} as const satisfies Record<string, { background: ColorToken | null; foreground: ColorToken }>;

const sizes = {
  sm: { paddingVertical: spacing.xs, paddingHorizontal: spacing.smd, minHeight: 36 },
  md: { paddingVertical: spacing.smd, paddingHorizontal: spacing.md, minHeight: minTouchTarget },
} as const;

export type ButtonProps = {
  title: string;
  /** What screen readers say, when the visible title is not enough on its own ("Delete" → "Remove Ana"). */
  accessibilityLabel?: string;
  onPress?: () => void;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  disabled?: boolean;
  /** Overrides layout only (margins, flex). Colours come from the variant. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Button({
  title,
  accessibilityLabel,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  testID,
}: ButtonProps) {
  const colors = useColors();
  const inactive = disabled || loading;
  const { background, foreground } = variants[variant];

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: background ? colors[background] : 'transparent',
          borderRadius: radius.md,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
          ...sizes[size],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[foreground]} />
      ) : (
        <ThemedText variant="headline" color={foreground}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}
