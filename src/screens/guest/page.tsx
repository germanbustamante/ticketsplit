import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { maxContentWidth, spacing, useColors } from '@/theme';

/** The guest page's frame: a phone-width column on the grouped background, in any browser. */
export function Page({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.page, { backgroundColor: colors.groupedBackground }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  const colors = useColors();
  return (
    <View style={styles.centered} testID="guest-loading">
      <ActivityIndicator color={colors.tint as string} />
      <ThemedText variant="subhead">{label}</ThemedText>
    </View>
  );
}

/** A full-page message: why there is nothing to tick, and what to do about it. */
export function Message({
  title,
  body,
  action,
  testID,
}: {
  title: string;
  body: string;
  action?: { title: string; onPress: () => void };
  testID?: string;
}) {
  return (
    <View style={styles.centered} testID={testID}>
      <ThemedText variant="title" style={styles.center} accessibilityRole="header">
        {title}
      </ThemedText>
      <ThemedText variant="subhead" style={styles.center}>
        {body}
      </ThemedText>
      {action ? (
        <Button title={action.title} onPress={action.onPress} testID="guest-retry" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    padding: spacing.md,
    gap: spacing.lg,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    flexGrow: 1,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smd,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.smd },
  center: { textAlign: 'center' },
});
