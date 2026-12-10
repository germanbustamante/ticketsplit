import { SegmentedControl } from '@expo/ui/community/segmented-control';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { centsToInput } from '@/domain/amount-text';
import { computeSplit, type Tip } from '@/domain/bill';
import { setTip } from '@/domain/bill-editing';
import { parseAmount } from '@/domain/money';
import { summaryText } from '@/domain/summary';
import { useApplyToBill, useBill } from '@/features/bill-editor/context';
import { locale, t } from '@/i18n';
import { formatMoney } from '@/i18n/format';
import { maxContentWidth, spacing, useColors } from '@/theme';

/** The tip choices offered, in the order of the segmented control. */
const TIP_OPTIONS = ['none', 5, 10, 'other'] as const;
type TipOption = (typeof TIP_OPTIONS)[number];

function optionOf(tip: Tip): TipOption {
  if (tip.kind === 'none') return 'none';
  if (tip.kind === 'percent' && (tip.percent === 5 || tip.percent === 10)) return tip.percent;
  return 'other';
}

const decimalSeparator = (1.5).toLocaleString(locale).includes(',') ? ',' : '.';

/** The end of the flow: the tip, and one amount per person that adds up to the cent. */
export function Summary() {
  const bill = useBill();
  const apply = useApplyToBill();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const split = computeSplit(bill);
  const money = (cents: number) => formatMoney(cents, bill.currency);

  const [option, setOption] = useState<TipOption>(() => optionOf(bill.tip));
  const [otherTip, setOtherTip] = useState(() =>
    bill.tip.kind === 'amount' ? centsToInput(bill.tip.cents, decimalSeparator) : '',
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedId) return;
    const timer = setTimeout(() => setCopiedId(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedId]);

  const chooseTip = (index: number) => {
    const next = TIP_OPTIONS[index];
    setOption(next);
    if (next === 'none') apply((b) => setTip(b, { kind: 'none' }));
    else if (next === 'other') applyOtherTip(otherTip);
    else apply((b) => setTip(b, { kind: 'percent', percent: next }));
  };

  const applyOtherTip = (text: string) => {
    setOtherTip(text);
    const cents = parseAmount(text);
    apply((b) => setTip(b, cents && cents > 0 ? { kind: 'amount', cents } : { kind: 'none' }));
  };

  const copy = async (personId: string, cents: number) => {
    // Just the number, the way Bizum's amount field takes it.
    await Clipboard.setStringAsync(centsToInput(cents, decimalSeparator));
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    AccessibilityInfo.announceForAccessibility(t.summary.copiedAnnouncement(money(cents)));
    setCopiedId(personId);
  };

  const share = () =>
    Share.share({
      message: summaryText(bill, split, money, {
        tip: t.summary.tipLabel,
        unassigned: t.summary.unassignedLabel,
        footer: t.summary.shareFooter,
      }),
    });

  return (
    <View style={styles.screen}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
      >
        <Section
          title={t.summary.tipSection}
          footer={split.tipCents > 0 ? t.summary.tipSplitNote : undefined}
        >
          <Row>
            <SegmentedControl
              testID="tip"
              accessibilityLabel={t.summary.tipSection}
              style={styles.flex}
              values={['0 %', '5 %', '10 %', t.summary.tipOther]}
              selectedIndex={TIP_OPTIONS.indexOf(option)}
              onChange={(event) => chooseTip(event.nativeEvent.selectedSegmentIndex)}
            />
          </Row>
          {option === 'other' ? (
            <Row separator>
              <TextField
                testID="tip-amount"
                value={otherTip}
                onChangeText={applyOtherTip}
                placeholder={t.line.amountPlaceholder}
                accessibilityLabel={t.summary.tipAmount}
                keyboardType="decimal-pad"
                autoFocus
              />
            </Row>
          ) : null}
        </Section>

        {split.unassignedCents > 0 ? (
          <Section>
            <Row>
              <ThemedText variant="subhead" color="destructive" style={styles.flex}>
                {t.summary.unassignedWarning(money(split.unassignedCents))}
              </ThemedText>
              <Button
                title={t.summary.assignRest}
                variant="plain"
                size="sm"
                onPress={() => router.back()}
              />
            </Row>
          </Section>
        ) : null}

        <Section title={t.summary.peopleSection}>
          {bill.people.map((person, index) => {
            const share = split.shares[index];
            const copied = copiedId === person.id;
            return (
              <Row key={person.id} separator={index > 0} testID={`owes-${index}`}>
                <Avatar name={person.name} colorIndex={index} />
                <View style={styles.flex}>
                  <ThemedText variant="headline">{person.name}</ThemedText>
                  {share.tipCents > 0 ? (
                    <ThemedText variant="footnote">
                      {t.summary.breakdown(money(share.subtotalCents), money(share.tipCents))}
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText variant="amount" testID={`owes-${index}-total`}>
                  {money(share.totalCents)}
                </ThemedText>
                <Button
                  title={copied ? t.summary.copied : t.summary.copy}
                  accessibilityLabel={
                    copied
                      ? t.summary.copied
                      : t.summary.copyAmount(person.name, money(share.totalCents))
                  }
                  variant="secondary"
                  size="sm"
                  disabled={share.totalCents <= 0}
                  onPress={() => copy(person.id, share.totalCents)}
                  testID={`copy-${index}`}
                />
              </Row>
            );
          })}
        </Section>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.md), borderTopColor: colors.separator },
        ]}
      >
        <View
          style={styles.total}
          accessible
          accessibilityLabel={`${t.summary.total}: ${money(split.linesTotalCents + split.tipCents)}`}
        >
          <ThemedText variant="headline">{t.summary.total}</ThemedText>
          <ThemedText variant="amount" testID="grand-total">
            {money(split.linesTotalCents + split.tipCents)}
          </ThemedText>
        </View>
        <Button title={t.summary.share} onPress={share} testID="share" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: spacing.md,
    gap: spacing.lg,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  flex: { flex: 1 },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  total: { flexDirection: 'row', justifyContent: 'space-between' },
});
