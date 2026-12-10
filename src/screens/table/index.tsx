import { useNetworkState } from 'expo-network';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { useBill } from '@/features/bill-editor/context';
import { useTableServices } from '@/features/table/services';
import { useTable, type TableProblem } from '@/features/table/use-table';
import { t } from '@/i18n';
import { formatTime, isSameDay } from '@/i18n/format';
import { maxContentWidth, spacing } from '@/theme';

import { TableQr } from './table-qr';

/** Problems that are news rather than failures. */
const notices: ReadonlySet<TableProblem> = new Set(['expired', 'close-rejected']);

/**
 * The host opens the bill to the table (TSA-20): the server gets a copy, the phone shows its QR,
 * and friends claim their lines from the guest page. Closing it, or its expiry, ends that.
 */
export function TableScreen() {
  const bill = useBill();
  const { now } = useTableServices();
  const { state, problem, billProblem, available, open, close } = useTable(bill);
  const insets = useSafeAreaInsets();
  // Only a phone that knows it has no network is called offline: a captive Wi-Fi still gets to try.
  const offline = useNetworkState().isConnected === false;

  const confirmClose = () =>
    Alert.alert(t.table.closeTitle, t.table.closeBody, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.table.close, style: 'destructive', onPress: () => void close() },
    ]);

  const until = (expiresAt: string) =>
    isSameDay(new Date(expiresAt), now())
      ? t.table.openUntil(formatTime(expiresAt))
      : t.table.openUntilTomorrow(formatTime(expiresAt));

  if (state.status === 'loading') return null;
  const isOpen = state.status === 'open' || state.status === 'closing';

  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {isOpen ? (
          <View style={styles.open}>
            <TableQr link={state.link} />
            <ThemedText variant="headline" style={styles.center}>
              {t.table.scanHint}
            </ThemedText>
            <ThemedText variant="footnote" style={styles.center} selectable testID="table-link">
              {state.link}
            </ThemedText>
            <ThemedText variant="subhead" style={styles.center} testID="table-expiry">
              {until(state.table.expiresAt)}
            </ThemedText>
            <ThemedText variant="footnote" style={styles.center}>
              {t.table.snapshotNote}
            </ThemedText>
          </View>
        ) : (
          <Section footer={t.table.introFooter}>
            <Row>
              <View style={styles.intro}>
                <ThemedText variant="headline">{t.table.introTitle}</ThemedText>
                <ThemedText variant="subhead">{t.table.introBody}</ThemedText>
              </View>
            </Row>
          </Section>
        )}

        {problem ? (
          <ThemedText
            variant="subhead"
            color={notices.has(problem) ? undefined : 'destructive'}
            style={styles.center}
            accessibilityLiveRegion="polite"
            testID="table-problem"
          >
            {t.table.problems[problem]}
          </ThemedText>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        {isOpen ? (
          <>
            <Button
              title={t.table.sendLink}
              variant="secondary"
              testID="send-link"
              onPress={() =>
                void Share.share({ message: t.table.shareMessage(bill.title, state.link) })
              }
            />
            <Button
              title={t.table.close}
              variant="destructive"
              testID="close-table"
              loading={state.status === 'closing'}
              onPress={confirmClose}
            />
          </>
        ) : (
          <>
            {!available || offline || billProblem ? (
              <ThemedText variant="footnote" style={styles.center} testID="cannot-open">
                {!available
                  ? t.table.problems.unavailable
                  : billProblem
                    ? t.table.problems[billProblem]
                    : t.table.offline}
              </ThemedText>
            ) : null}
            <Button
              title={t.table.open}
              testID="open-table"
              disabled={!available || offline || billProblem !== null}
              loading={state.status === 'opening'}
              onPress={() => void open()}
            />
          </>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    gap: spacing.lg,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  open: { gap: spacing.smd, paddingTop: spacing.md },
  intro: { flex: 1, gap: spacing.xs, paddingVertical: spacing.xs },
  center: { textAlign: 'center' },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
});
