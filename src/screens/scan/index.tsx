import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { useBillRepository } from '@/data/data-provider';
import type { LineInput } from '@/domain/bill-editing';
import { guessTitle } from '@/domain/receipt-review';
import { createBill } from '@/features/bills/create-bill';
import { useReceiptReading } from '@/features/scan/use-receipt-reading';
import { t } from '@/i18n';
import { maxContentWidth, spacing, useColors } from '@/theme';

import { ReviewForm } from './review-form';

/** Reads the receipt photo at `uri`, lets the user check it, and turns it into a bill. */
export function ScanReview({ uri }: { uri: string }) {
  const reading = useReceiptReading(uri);
  const repository = useBillRepository();
  const colors = useColors();
  const [creating, setCreating] = useState(false);

  // The review replaces itself with the bill: going back from the bill returns home, not here.
  const openNewBill = async (newBill: Parameters<typeof createBill>[1]) => {
    setCreating(true);
    try {
      const id = await createBill(repository, newBill);
      router.replace({ pathname: '/bill/[id]', params: { id } });
    } finally {
      setCreating(false);
    }
  };

  if (reading.status === 'reading') {
    return (
      <View style={styles.centered} accessible accessibilityLabel={t.scan.reading}>
        <ActivityIndicator color={colors.secondaryLabel} />
        <ThemedText variant="subhead" testID="scan-reading">
          {t.scan.reading}
        </ThemedText>
      </View>
    );
  }

  if (reading.status === 'failed') {
    return (
      <View style={styles.centered}>
        <ThemedText variant="title" style={styles.center} testID="scan-failed">
          {t.scan.failedTitle}
        </ThemedText>
        <ThemedText variant="subhead" style={styles.center}>
          {t.scan.failedBody}
        </ThemedText>
        <Button
          title={t.home.byHand}
          variant="secondary"
          loading={creating}
          onPress={() => openNewBill({})}
        />
      </View>
    );
  }

  const create = (lines: LineInput[]) =>
    openNewBill({ title: guessTitle(reading.rows, reading.receipt), lines });

  return <ReviewForm uri={uri} receipt={reading.receipt} creating={creating} onCreate={create} />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.smd,
    padding: spacing.lg,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  center: { textAlign: 'center' },
});
