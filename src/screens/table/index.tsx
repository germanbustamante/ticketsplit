import { router } from 'expo-router';
import { useNetworkState } from 'expo-network';
import type { ReactNode } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { applyTableClaims } from '@/domain/table-claims';
import { useApplyToBill, useBill } from '@/features/bill-editor/context';
import type { Endpoints } from '@/features/table/endpoints';
import { useLiveTable } from '@/features/table/live-table';
import { useTableServices } from '@/features/table/services';
import { useTable, type TableProblem, type TableState } from '@/features/table/use-table';
import { t } from '@/i18n';
import { formatTime, isSameDay } from '@/i18n/format';
import { maxContentWidth, spacing } from '@/theme';

import { LiveDiners } from './live-diners';
import { TableQr } from './table-qr';

/** Problems that are news rather than failures. */
const notices: ReadonlySet<TableProblem> = new Set(['expired', 'close-rejected']);

type ShownTable = Extract<TableState, { status: 'open' | 'closing' }>;

/**
 * The host opens the bill to the table (TSA-20): the server gets a copy, the phone shows its QR,
 * and friends claim their lines from the guest page. The host watches the claims arrive (TSA-22)
 * and brings them into the bill, which closes the table; closing it, or its expiry, also ends it.
 */
export function TableScreen() {
  const bill = useBill();
  const { endpoints } = useTableServices();
  const table = useTable(bill);
  const { state, problem } = table;

  if (state.status === 'loading') return null;
  if ((state.status === 'open' || state.status === 'closing') && endpoints) {
    return (
      <OpenTableView
        // A new table is a new connection.
        key={state.table.code}
        state={state}
        endpoints={endpoints}
        problem={problem}
        close={table.close}
      />
    );
  }

  return (
    <Layout
      problem={problem}
      footer={
        <ClosedFooter
          opening={state.status === 'opening'}
          available={table.available}
          billProblem={table.billProblem}
          onOpen={() => void table.open()}
        />
      }
    >
      <Section footer={t.table.introFooter}>
        <Row>
          <View style={styles.intro}>
            <ThemedText variant="headline">{t.table.introTitle}</ThemedText>
            <ThemedText variant="subhead">{t.table.introBody}</ThemedText>
          </View>
        </Row>
      </Section>
    </Layout>
  );
}

function OpenTableView({
  state,
  endpoints,
  problem,
  close,
}: {
  state: ShownTable;
  endpoints: Endpoints;
  problem: TableProblem | null;
  close: () => Promise<boolean>;
}) {
  const bill = useBill();
  const apply = useApplyToBill();
  const { connect, now } = useTableServices();
  const { code, hostToken, expiresAt } = state.table;
  const live = useLiveTable({ apiUrl: endpoints.api, code, token: hostToken, connect });
  const billId = bill.id;

  const until = isSameDay(new Date(expiresAt), now())
    ? t.table.openUntil(formatTime(expiresAt))
    : t.table.openUntilTomorrow(formatTime(expiresAt));

  const confirmClose = () =>
    Alert.alert(t.table.closeTitle, t.table.closeBody, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.table.close, style: 'destructive', onPress: () => void close() },
    ]);

  async function bring() {
    const view = live.view;
    if (!view) return;
    // Into the bill first: if closing fails, the claims are already safe and the host retries.
    apply((current) => applyTableClaims(current, view));
    if (await close()) {
      // Whatever nobody claimed is settled where lines are assigned.
      router.replace({ pathname: '/bill/[id]/assign', params: { id: billId } });
    }
  }

  const confirmBring = () =>
    Alert.alert(t.table.bringTitle, t.table.bringBody, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.table.bring, onPress: () => void bring() },
    ]);

  const closing = state.status === 'closing';

  return (
    <Layout
      problem={problem}
      footer={
        <>
          <Button
            title={t.table.bring}
            testID="bring-claims"
            disabled={!live.view || closing}
            onPress={confirmBring}
          />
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
            loading={closing}
            onPress={confirmClose}
          />
        </>
      }
    >
      <View style={styles.open}>
        <TableQr link={state.link} />
        <ThemedText variant="headline" style={styles.center}>
          {t.table.scanHint}
        </ThemedText>
        <ThemedText variant="footnote" style={styles.center} selectable testID="table-link">
          {state.link}
        </ThemedText>
        <ThemedText variant="subhead" style={styles.center} testID="table-expiry">
          {until}
        </ThemedText>
        <ThemedText variant="footnote" style={styles.center}>
          {t.table.snapshotNote}
        </ThemedText>
      </View>
      <LiveDiners view={live.view} connection={live.connection} />
    </Layout>
  );
}

function ClosedFooter({
  opening,
  available,
  billProblem,
  onOpen,
}: {
  opening: boolean;
  available: boolean;
  billProblem: ReturnType<typeof useTable>['billProblem'];
  onOpen: () => void;
}) {
  // Only a phone that knows it has no network is called offline: a captive Wi-Fi still gets to try.
  const offline = useNetworkState().isConnected === false;
  return (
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
        loading={opening}
        onPress={onOpen}
      />
    </>
  );
}

function Layout({
  problem,
  footer,
  children,
}: {
  problem: TableProblem | null;
  footer: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {children}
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
        {footer}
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
