import { isAvailable as canReadReceipts } from '@modules/receipt-ocr';
import { router } from 'expo-router';
import { Alert, FlatList, Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Row } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import type { BillSummary } from '@/data/bill-repository';
import { useBillRepository } from '@/data/data-provider';
import { createBill } from '@/features/bills/create-bill';
import { useBillSummaries } from '@/features/bills/use-bill-summaries';
import { pickReceiptPhoto, type PhotoSource } from '@/features/scan/pick-receipt-photo';
import { t } from '@/i18n';
import { formatMoney, formatShortDate } from '@/i18n/format';
import { maxContentWidth, radius, spacing, useColors } from '@/theme';

export function Home() {
  const repository = useBillRepository();
  const { bills, reload } = useBillSummaries();
  const insets = useSafeAreaInsets();
  const colors = useColors();

  const startBill = async () => {
    const id = await createBill(repository);
    router.push({ pathname: '/bill/[id]', params: { id } });
  };

  const scan = async (source: PhotoSource) => {
    const result = await pickReceiptPhoto(source);
    switch (result.kind) {
      case 'picked':
        router.push({ pathname: '/scan', params: { uri: result.uri } });
        return;
      case 'denied':
        Alert.alert(t.home.cameraDeniedTitle, t.home.cameraDeniedBody, [
          { text: t.common.cancel, style: 'cancel' },
          { text: t.home.openSettings, onPress: () => void Linking.openSettings() },
        ]);
        return;
      case 'unavailable':
        Alert.alert(t.home.cameraUnavailable);
        return;
      case 'cancelled':
        return;
    }
  };

  const confirmDelete = (bill: BillSummary) => {
    Alert.alert(t.home.deleteTitle(bill.title), t.home.deleteBody, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: async () => {
          await repository.remove(bill.id);
          await reload();
        },
      },
    ]);
  };

  // Before the first read, render nothing rather than flash the empty state.
  if (bills === null) return null;

  return (
    <View style={styles.screen}>
      <FlatList
        data={bills}
        keyExtractor={(bill) => bill.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        ListEmptyComponent={
          <View style={styles.empty}>
            <ThemedText variant="title">{t.home.emptyTitle}</ThemedText>
            <ThemedText variant="subhead">{t.home.emptyBody}</ThemedText>
          </View>
        }
        renderItem={({ item, index }) => (
          <View
            style={[
              { backgroundColor: colors.cell },
              index === 0 && styles.first,
              index === bills.length - 1 && styles.last,
            ]}
          >
            <Row
              testID={`bill-${index}`}
              separator={index > 0}
              onPress={() => router.push({ pathname: '/bill/[id]', params: { id: item.id } })}
              onLongPress={() => confirmDelete(item)}
              accessibilityLabel={`${item.title}, ${formatShortDate(item.createdAt)}, ${t.home.people(item.peopleCount)}, ${formatMoney(item.linesTotalCents)}`}
              accessibilityActions={[{ name: 'delete', label: t.common.delete }]}
              onAccessibilityAction={(event) => {
                if (event.nativeEvent.actionName === 'delete') confirmDelete(item);
              }}
            >
              <View style={styles.rowText}>
                <ThemedText variant="headline" numberOfLines={1}>
                  {item.title}
                </ThemedText>
                <ThemedText variant="footnote">
                  {formatShortDate(item.createdAt)} · {t.home.people(item.peopleCount)}
                </ThemedText>
              </View>
              <ThemedText variant="amount">{formatMoney(item.linesTotalCents)}</ThemedText>
            </Row>
          </View>
        )}
      />
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        {canReadReceipts() ? (
          <>
            <Button title={t.home.scan} onPress={() => scan('camera')} testID="scan-camera" />
            <View style={styles.secondaryActions}>
              <Button
                title={t.home.fromLibrary}
                variant="secondary"
                onPress={() => scan('library')}
                style={styles.flex}
                testID="scan-library"
              />
              <Button
                title={t.home.byHand}
                variant="secondary"
                onPress={startBill}
                style={styles.flex}
                testID="new-bill"
              />
            </View>
          </>
        ) : (
          <Button title={t.home.newBill} onPress={startBill} testID="new-bill" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: spacing.md,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  first: {
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    borderCurve: 'continuous',
  },
  last: {
    borderBottomLeftRadius: radius.md,
    borderBottomRightRadius: radius.md,
    borderCurve: 'continuous',
  },
  empty: { gap: spacing.sm, paddingTop: spacing.lg },
  rowText: { flex: 1, gap: spacing.xxs },
  secondaryActions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
});
