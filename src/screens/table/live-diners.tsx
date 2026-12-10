import type { SessionView } from '@ticketsplit/contract';
import { StyleSheet, View } from 'react-native';

import { Row, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import { tableDiners } from '@/domain/table-claims';
import type { LiveConnection } from '@/features/table/live-table';
import { t } from '@/i18n';
import { formatMoney } from '@/i18n/format';
import { spacing } from '@/theme';

/**
 * The table as the guests fill it in (`TSA-22`): who has joined and what each owes so far, tip
 * included, as the server splits it. The host's phone does no sums of its own here either.
 */
export function LiveDiners({
  view,
  connection,
}: {
  view: SessionView | null;
  connection: LiveConnection;
}) {
  const gone = connection === 'refused' || connection === 'closed';
  if (!view) {
    return gone ? (
      <Status text={t.table.liveGone} destructive testID="live-gone" />
    ) : (
      <Status text={t.table.connecting} testID="live-connecting" />
    );
  }

  const money = (cents: number) => formatMoney(cents, view.currency);
  const diners = tableDiners(view);
  const left =
    view.split.unassignedCents > 0
      ? t.table.unassigned(money(view.split.unassignedCents))
      : t.table.allAssigned;

  return (
    <View style={styles.live}>
      {connection === 'reconnecting' ? (
        <Status text={t.table.reconnecting} destructive testID="live-reconnecting" />
      ) : null}
      {gone ? <Status text={t.table.liveGone} destructive testID="live-gone" /> : null}
      {diners.length > 0 ? (
        <Section title={t.table.atTable} footer={left}>
          {diners.map((diner, index) => (
            <Row key={diner.id} separator={index > 0} testID={`diner-${diner.id}`}>
              <View style={styles.text}>
                <ThemedText>{diner.name}</ThemedText>
                <ThemedText variant="footnote">
                  {diner.joined ? t.table.joined : t.table.notJoined}
                </ThemedText>
              </View>
              <ThemedText variant="amount" testID={`diner-${diner.id}-total`}>
                {money(diner.totalCents)}
              </ThemedText>
            </Row>
          ))}
        </Section>
      ) : (
        <Status text={left} testID="live-unassigned" />
      )}
    </View>
  );
}

function Status({
  text,
  destructive = false,
  testID,
}: {
  text: string;
  destructive?: boolean;
  testID: string;
}) {
  return (
    <ThemedText
      variant="subhead"
      color={destructive ? 'destructive' : undefined}
      style={styles.center}
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      {text}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  live: { gap: spacing.sm },
  text: { flex: 1, gap: spacing.xxs },
  center: { textAlign: 'center' },
});
