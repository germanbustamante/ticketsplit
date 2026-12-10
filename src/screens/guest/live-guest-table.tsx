import { LIMITS, type SessionLine, type SessionView } from '@ticketsplit/contract';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import type { Seat } from '@/features/guest/seat-store';
import { analytics } from '@/features/analytics';
import { useGuestServices } from '@/features/guest/services';
import { useLiveTable } from '@/features/table/live-table';
import { t } from '@/i18n';
import { formatMoney } from '@/i18n/format';
import { radius, spacing, useColors } from '@/theme';

import { Loading, Message, Page } from './page';

/**
 * The guest at the table: every line, theirs ticked, and what they owe as the server computes it
 * (`view.split`): this page never does the sums, so every phone shows the same cent.
 */
export function LiveGuestTable({
  apiUrl,
  code,
  seat,
  onRefused,
  onGone,
  onLoaded,
}: {
  apiUrl: string;
  code: string;
  seat: Seat;
  /** The server no longer takes this seat: pick one again. */
  onRefused: () => void;
  /** The table does not exist any more. */
  onGone: () => void;
  /** The table has arrived for the first time. */
  onLoaded: () => void;
}) {
  const { connect } = useGuestServices();
  const live = useLiveTable({ apiUrl, code, token: seat.guestToken, connect });
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);
  const loaded = live.view !== null;
  const refused = live.connection === 'refused' ? (live.refusal?.statusCode ?? 0) : null;

  useEffect(() => {
    if (refused === null) return;
    if (refused === 404) onGone();
    else onRefused();
  }, [refused, onGone, onRefused]);

  useEffect(() => {
    if (loaded) onLoaded();
  }, [loaded, onLoaded]);

  if (live.connection === 'closed') {
    const expired = live.closedReason === 'expired';
    return (
      <Page>
        <Message
          title={expired ? t.guest.expiredTitle : t.guest.closedTitle}
          body={expired ? t.guest.expiredBody : t.guest.closedBody}
          testID="guest-closed"
        />
        {live.view ? <YourShare view={live.view} personId={seat.personId} /> : null}
      </Page>
    );
  }
  if (!live.view || refused !== null) {
    return (
      <Page>
        <Loading label={t.guest.loading} />
      </Page>
    );
  }

  const view = live.view;
  async function change(line: SessionLine, shares: number) {
    setPending((lines) => new Set(lines).add(line.id));
    setFailed(false);
    const ack =
      shares > 0
        ? await live.claim({ lineId: line.id, shares })
        : await live.unclaim({ lineId: line.id });
    setPending((lines) => {
      const next = new Set(lines);
      next.delete(line.id);
      return next;
    });
    if (!ack.ok) setFailed(true);
  }

  const claimedLines = view.lines.filter(
    (line) => (view.assignments[line.id]?.[seat.personId] ?? 0) > 0,
  ).length;
  function finish() {
    setDone(true);
    analytics.track('guest_finished', { claimedLines });
  }

  return (
    <Page
      footer={
        <View style={styles.footer}>
          <YourShare view={view} personId={seat.personId} />
          {done ? (
            <ThemedText variant="footnote" accessibilityLiveRegion="polite" testID="guest-done">
              {t.guest.doneNote}
            </ThemedText>
          ) : (
            <Button
              title={t.guest.done}
              disabled={claimedLines === 0}
              onPress={finish}
              testID="guest-finish"
            />
          )}
        </View>
      }
    >
      <ThemedText variant="largeTitle" accessibilityRole="header">
        {view.title}
      </ThemedText>
      {live.connection === 'reconnecting' ? (
        <ThemedText
          variant="subhead"
          color="destructive"
          accessibilityLiveRegion="polite"
          testID="guest-reconnecting"
        >
          {t.guest.reconnecting}
        </ThemedText>
      ) : null}

      <Section title={t.guest.linesSection} footer={t.guest.linesFooter}>
        {view.lines.map((line, index) => (
          <LineRow
            key={line.id}
            line={line}
            view={view}
            personId={seat.personId}
            separator={index > 0}
            busy={pending.has(line.id) || live.connection !== 'live'}
            onChange={(shares) => void change(line, shares)}
          />
        ))}
      </Section>

      {failed ? (
        <ThemedText
          variant="subhead"
          color="destructive"
          accessibilityLiveRegion="polite"
          testID="guest-problem"
        >
          {t.guest.claimFailed}
        </ThemedText>
      ) : null}
    </Page>
  );
}

function LineRow({
  line,
  view,
  personId,
  separator,
  busy,
  onChange,
}: {
  line: SessionLine;
  view: SessionView;
  personId: string;
  separator: boolean;
  busy: boolean;
  onChange: (shares: number) => void;
}) {
  const colors = useColors();
  const claims = view.assignments[line.id] ?? {};
  const mine = claims[personId] ?? 0;
  const others = view.people
    .filter((person) => person.id !== personId && (claims[person.id] ?? 0) > 0)
    .map((person) =>
      claims[person.id]! > 1 ? `${person.name} ×${claims[person.id]}` : person.name,
    );
  // A line of several (3 croquettes) or one already taken in parts can be split in shares.
  const splittable = mine > 0 && (line.quantity > 1 || mine > 1);

  return (
    <>
      <Row
        separator={separator}
        onPress={busy ? undefined : () => onChange(mine > 0 ? 0 : 1)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: mine > 0, busy }}
        accessibilityLabel={`${line.description}, ${formatMoney(line.totalCents, view.currency)}`}
        testID={`line-${line.id}`}
      >
        <View
          style={[
            styles.check,
            { borderColor: mine > 0 ? colors.tint : colors.separator },
            mine > 0 && { backgroundColor: colors.tint },
          ]}
        >
          {mine > 0 ? (
            <ThemedText variant="footnote" color="onTint">
              ✓
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.text}>
          <ThemedText>
            {line.quantity > 1 ? `${t.guest.quantity(line.quantity)} ` : ''}
            {line.description}
          </ThemedText>
          {others.length > 0 ? (
            <ThemedText variant="footnote">{t.guest.takenBy(others.join(', '))}</ThemedText>
          ) : null}
        </View>
        <ThemedText variant="amount">{formatMoney(line.totalCents, view.currency)}</ThemedText>
      </Row>
      {splittable ? (
        <Row style={styles.stepper}>
          <Button
            title="−"
            size="sm"
            variant="secondary"
            accessibilityLabel={t.guest.fewerShares(line.description)}
            disabled={busy}
            onPress={() => onChange(mine - 1)}
            testID={`fewer-${line.id}`}
          />
          <ThemedText variant="subhead" testID={`shares-${line.id}`}>
            {t.guest.shares(mine)}
          </ThemedText>
          <Button
            title="+"
            size="sm"
            variant="secondary"
            accessibilityLabel={t.guest.moreShares(line.description)}
            disabled={busy || mine >= LIMITS.shares}
            onPress={() => onChange(mine + 1)}
            testID={`more-${line.id}`}
          />
        </Row>
      ) : null}
    </>
  );
}

/** What this guest owes, tip included, and what the table still has to tick. */
function YourShare({ view, personId }: { view: SessionView; personId: string }) {
  const share = view.split.shares.find((s) => s.personId === personId);
  const money = (cents: number) => formatMoney(cents, view.currency);
  return (
    <View style={styles.share} accessibilityLiveRegion="polite">
      <View style={styles.shareRow}>
        <ThemedText variant="headline">{t.guest.yourShare}</ThemedText>
        <ThemedText variant="amountLarge" testID="guest-share">
          {money(share?.totalCents ?? 0)}
        </ThemedText>
      </View>
      {share && share.tipCents > 0 ? (
        <ThemedText variant="footnote">{t.guest.tipIncluded(money(share.tipCents))}</ThemedText>
      ) : null}
      <ThemedText variant="footnote" testID="guest-unassigned">
        {view.split.unassignedCents > 0
          ? t.guest.unassigned(money(view.split.unassignedCents))
          : t.guest.allAssigned}
      </ThemedText>
    </View>
  );
}

const CHECK_SIZE = spacing.lg;

const styles = StyleSheet.create({
  check: {
    width: CHECK_SIZE,
    height: CHECK_SIZE,
    borderRadius: radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: spacing.xxs },
  stepper: { justifyContent: 'flex-end' },
  footer: { gap: spacing.smd },
  share: { gap: spacing.xxs },
  shareRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
});
