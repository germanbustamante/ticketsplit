import { ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { maxContentWidth, spacing } from '@/theme';

export function Home() {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
      <ThemedText variant="title">Divide la cuenta en la mesa</ThemedText>
      <ThemedText variant="subhead">
        Escanea el ticket y cada uno marca lo suyo desde su móvil.
      </ThemedText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    gap: spacing.sm,
    maxWidth: maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
});
