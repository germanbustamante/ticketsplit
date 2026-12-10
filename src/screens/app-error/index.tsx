import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { maxContentWidth, spacing, useColors } from '@/theme';

/**
 * What the person sees when a screen throws while rendering (the root layout's `ErrorBoundary`):
 * what happened, that their bills are safe, and a way back. The error itself goes to the report.
 */
export function AppError({ onRetry }: { onRetry: () => void }) {
  const colors = useColors();
  return (
    <View style={[styles.screen, { backgroundColor: colors.groupedBackground }]}>
      <View style={styles.content} accessibilityRole="alert">
        <ThemedText variant="title">{t.appError.title}</ThemedText>
        <ThemedText variant="subhead">{t.appError.body}</ThemedText>
        <Button title={t.appError.retry} onPress={onRetry} testID="app-error-retry" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: spacing.md },
  content: { gap: spacing.md, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
});
