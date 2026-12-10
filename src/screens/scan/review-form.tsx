import { randomUUID } from 'expo-crypto';
import { Image } from 'expo-image';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { use, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { LineInput } from '@/domain/bill-editing';
import type { ParsedReceipt } from '@/domain/receipt-parser';
import {
  blankDraftLine,
  draftFromReceipt,
  finishReview,
  reviewTotals,
  type DraftLine,
  type LineProblem,
} from '@/domain/receipt-review';
import { t } from '@/i18n';
import { decimalSeparator, formatMoney } from '@/i18n/format';
import { maxContentWidth, radius, spacing } from '@/theme';

/**
 * What OCR read, laid out for checking against the paper: every line editable, the row it came
 * from underneath, and how the lines add up against the printed TOTAL as the user corrects them.
 */
export function ReviewForm({
  uri,
  receipt,
  creating,
  onCreate,
}: {
  uri: string;
  receipt: ParsedReceipt;
  creating: boolean;
  onCreate: (lines: LineInput[]) => void;
}) {
  const insets = useSafeAreaInsets();
  // Read softly: outside a stack (in tests) there is no header to offset.
  const headerHeight = use(HeaderHeightContext) ?? 0;
  const [lines, setLines] = useState(() => draftFromReceipt(receipt, randomUUID, decimalSeparator));
  const [problems, setProblems] = useState<Record<string, LineProblem[]> | null>(null);
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const { linesTotalCents, mismatchCents } = reviewTotals(lines, receipt.printedTotalCents);

  const change = (key: string, patch: Partial<DraftLine>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const add = () => {
    const line = blankDraftLine(randomUUID());
    setLines((current) => [...current, line]);
    setAddedKey(line.key);
  };

  const create = () => {
    const result = finishReview(lines);
    if (!result.ok) {
      setProblems(result.problems);
      return;
    }
    onCreate(result.lines);
  };

  // The number pad has no return key on iOS: the screen rises above the keyboard so "Create" stays
  // in reach, and dragging the list puts the keyboard away. Android resizes the window itself.
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={styles.content}
      >
        <Image
          source={{ uri }}
          style={styles.photo}
          contentFit="contain"
          accessibilityLabel={t.scan.photo}
        />

        <Section
          title={t.scan.linesSection}
          footer={lines.length === 0 ? t.scan.noLines : t.scan.linesFooter}
        >
          {lines.map((line, index) => {
            const lineProblems = problems?.[line.key] ?? [];
            return (
              <View key={line.key} testID={`review-line-${index}`}>
                <Row separator={index > 0} style={styles.lineRow}>
                  {line.quantity > 1 ? (
                    <ThemedText variant="subhead">{t.bill.quantityTimes(line.quantity)}</ThemedText>
                  ) : null}
                  <TextField
                    testID={`review-description-${index}`}
                    value={line.description}
                    onChangeText={(description) => change(line.key, { description })}
                    placeholder={t.line.descriptionPlaceholder}
                    accessibilityLabel={t.scan.description(index + 1)}
                    autoFocus={line.key === addedKey}
                    autoCapitalize="sentences"
                    // Dish names run long ("Pavías de bacalao"): wrap instead of clipping.
                    multiline
                    scrollEnabled={false}
                    submitBehavior="blurAndSubmit"
                  />
                  <TextField
                    testID={`review-amount-${index}`}
                    value={line.amount}
                    onChangeText={(amount) => change(line.key, { amount })}
                    placeholder={t.line.amountPlaceholder}
                    accessibilityLabel={t.scan.amount(index + 1)}
                    keyboardType="decimal-pad"
                    style={styles.amount}
                  />
                  <Button
                    title={t.bill.remove}
                    variant="plain"
                    size="sm"
                    accessibilityLabel={t.scan.removeLine(line.description)}
                    onPress={() => setLines((current) => current.filter((l) => l.key !== line.key))}
                  />
                </Row>
                <View style={styles.lineNote}>
                  {lineProblems.length > 0 ? (
                    <ThemedText variant="footnote" color="destructive">
                      {lineProblems
                        .map((p) =>
                          p === 'amount' ? t.line.amountInvalid : t.line.descriptionMissing,
                        )
                        .join(' · ')}
                    </ThemedText>
                  ) : (
                    <ThemedText variant="caption" numberOfLines={1}>
                      {line.source ? t.scan.fromReceipt(line.source) : t.scan.added}
                    </ThemedText>
                  )}
                </View>
              </View>
            );
          })}
          <Row separator={lines.length > 0} onPress={add} testID="review-add-line">
            <ThemedText variant="headline" color="tint">
              {t.bill.addLine}
            </ThemedText>
          </Row>
        </Section>

        <Section title={t.scan.totalsSection} footer={<Verdict mismatchCents={mismatchCents} />}>
          <Row>
            <ThemedText style={styles.flex}>{t.scan.linesTotal}</ThemedText>
            <ThemedText variant="amount" testID="review-lines-total">
              {formatMoney(linesTotalCents)}
            </ThemedText>
          </Row>
          <Row separator>
            <ThemedText style={styles.flex}>{t.scan.printedTotal}</ThemedText>
            <ThemedText variant="amount" testID="review-printed-total">
              {receipt.printedTotalCents === null
                ? t.scan.notFound
                : formatMoney(receipt.printedTotalCents)}
            </ThemedText>
          </Row>
        </Section>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        {problems && Object.keys(problems).length > 0 ? (
          <ThemedText variant="footnote" color="destructive" style={styles.center}>
            {t.scan.fixProblems}
          </ThemedText>
        ) : null}
        <Button title={t.scan.create} testID="review-create" loading={creating} onPress={create} />
      </View>
    </KeyboardAvoidingView>
  );
}

/** Whether the lines account for the printed TOTAL; a gap almost always means a missed line. */
function Verdict({ mismatchCents }: { mismatchCents: number | null }) {
  const [message, color] =
    mismatchCents === null
      ? [t.scan.noTotal, 'secondaryLabel' as const]
      : mismatchCents === 0
        ? [t.scan.matches, 'positive' as const]
        : mismatchCents > 0
          ? [t.scan.missing(formatMoney(mismatchCents)), 'destructive' as const]
          : [t.scan.over(formatMoney(-mismatchCents)), 'destructive' as const];
  return (
    <ThemedText
      variant="footnote"
      color={color}
      style={styles.verdict}
      testID="review-verdict"
      accessibilityLiveRegion="polite"
    >
      {message}
    </ThemedText>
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
  photo: { width: '100%', aspectRatio: 3 / 2, borderRadius: radius.md },
  lineRow: { paddingBottom: spacing.xxs },
  lineNote: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  // Wide enough for "128,50" at the body size (and scrolls past it); the description takes the rest.
  amount: { flex: 0, minWidth: spacing.xxl + spacing.lg, textAlign: 'right' },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  verdict: { paddingHorizontal: spacing.md },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
});
