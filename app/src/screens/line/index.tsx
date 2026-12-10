import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { centsToInput } from '@/domain/amount-text';
import { addLine, removeLine, updateLine } from '@/domain/bill-editing';
import { parseAmount } from '@/domain/money';
import { useApplyToBill, useBill } from '@/features/bill-editor/context';
import { locale, t } from '@/i18n';
import { spacing } from '@/theme';

const decimalSeparator = (1.5).toLocaleString(locale).includes(',') ? ',' : '.';

/** Adds a line to the bill, or edits one (`lineId`). Nothing changes until Save. */
export function LineSheet({ lineId }: { lineId?: string }) {
  const existing = useBill((bill) => bill.lines.find((l) => l.id === lineId));
  const apply = useApplyToBill();

  const [description, setDescription] = useState(existing?.description ?? '');
  const [quantity, setQuantity] = useState(existing?.quantity ?? 1);
  const [amount, setAmount] = useState(
    existing ? centsToInput(existing.totalCents, decimalSeparator) : '',
  );
  const [showErrors, setShowErrors] = useState(false);

  const totalCents = parseAmount(amount);
  const descriptionError = description.trim() ? null : t.line.descriptionMissing;
  const amountError = totalCents === null ? t.line.amountInvalid : null;

  const save = () => {
    if (descriptionError || totalCents === null) {
      setShowErrors(true);
      return;
    }
    const input = { description, quantity, totalCents };
    apply((bill) =>
      existing ? updateLine(bill, existing.id, input) : addLine(bill, randomUUID(), input),
    );
    router.back();
  };

  const remove = () => {
    if (existing) apply((bill) => removeLine(bill, existing.id));
    router.back();
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Button title={t.common.cancel} variant="plain" size="sm" onPress={() => router.back()} />
        <ThemedText variant="headline" accessibilityRole="header">
          {existing ? t.line.editTitle : t.line.newTitle}
        </ThemedText>
        <Button title={t.common.save} variant="plain" size="sm" onPress={save} testID="save-line" />
      </View>

      <Section footer={showErrors && descriptionError ? descriptionError : undefined}>
        <Row>
          <TextField
            testID="line-description"
            value={description}
            onChangeText={setDescription}
            placeholder={t.line.descriptionPlaceholder}
            accessibilityLabel={t.line.description}
            autoFocus={!existing}
            autoCapitalize="sentences"
            returnKeyType="next"
          />
        </Row>
      </Section>

      <Section title={t.line.quantity}>
        <Row style={styles.stepper}>
          <Button
            title="−"
            variant="secondary"
            size="sm"
            accessibilityLabel={t.line.decrease}
            disabled={quantity <= 1}
            onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            style={styles.stepperButton}
          />
          <ThemedText
            variant="amount"
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${t.line.quantity}: ${quantity}`}
          >
            {quantity}
          </ThemedText>
          <Button
            title="+"
            variant="secondary"
            size="sm"
            accessibilityLabel={t.line.increase}
            onPress={() => setQuantity((q) => q + 1)}
            style={styles.stepperButton}
          />
        </Row>
      </Section>

      <Section title={t.line.amount} footer={showErrors && amountError ? amountError : undefined}>
        <Row>
          <TextField
            testID="line-amount"
            value={amount}
            onChangeText={setAmount}
            placeholder={t.line.amountPlaceholder}
            accessibilityLabel={t.line.amount}
            keyboardType="decimal-pad"
            returnKeyType="done"
            onSubmitEditing={save}
          />
        </Row>
      </Section>

      {existing ? <Button title={t.line.remove} variant="destructive" onPress={remove} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { justifyContent: 'space-between' },
  stepperButton: { minWidth: 56 },
});
