import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { minTouchTarget, radius, spacing, useColors } from '@/theme';

import { ThemedText } from './themed-text';

/**
 * A grouped list section, as in iOS Settings and Material's list groups: rows share one rounded
 * background and are divided by hairlines, not each boxed in its own card.
 */
export function Section({
  title,
  footer,
  children,
}: {
  title?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      {title ? (
        <ThemedText variant="footnote" style={styles.header} accessibilityRole="header">
          {title.toLocaleUpperCase()}
        </ThemedText>
      ) : null}
      <View style={[styles.group, { backgroundColor: colors.cell }]}>{children}</View>
      {typeof footer === 'string' ? (
        <ThemedText variant="footnote" style={styles.footer}>
          {footer}
        </ThemedText>
      ) : (
        footer
      )}
    </View>
  );
}

type RowProps = {
  children: ReactNode;
  /** Draws the hairline above this row; leave it off for the first row of a section. */
  separator?: boolean;
  style?: StyleProp<ViewStyle>;
} & Pick<
  PressableProps,
  | 'onPress'
  | 'onLongPress'
  | 'accessibilityLabel'
  | 'accessibilityHint'
  | 'accessibilityRole'
  | 'accessibilityState'
  | 'accessibilityActions'
  | 'onAccessibilityAction'
  | 'testID'
  | 'disabled'
>;

/** One row of a Section. Pressable only when given onPress / onLongPress. */
export function Row({
  children,
  separator = false,
  style,
  onPress,
  onLongPress,
  ...rest
}: RowProps) {
  const colors = useColors();
  const base = [
    styles.row,
    separator && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
    style,
  ];
  if (!onPress && !onLongPress) {
    // A row that only shows something still carries its test id and accessibility props.
    const { disabled: _disabled, ...viewProps } = rest;
    return (
      <View {...viewProps} style={base}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [base, pressed && { backgroundColor: colors.fill }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  header: { paddingHorizontal: spacing.md },
  footer: { paddingHorizontal: spacing.md },
  group: { borderRadius: radius.md, borderCurve: 'continuous', overflow: 'hidden' },
  row: {
    minHeight: minTouchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.smd,
  },
});
