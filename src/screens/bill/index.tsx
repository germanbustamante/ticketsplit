import { randomUUID } from 'expo-crypto';
import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { TextField, type TextFieldRef } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { addPerson, removePerson, renameBill, renamePerson } from '@/domain/bill-editing';
import { useApplyToBill, useBill } from '@/features/bill-editor/context';
import { t } from '@/i18n';
import { formatMoney } from '@/i18n/format';
import { maxContentWidth, spacing } from '@/theme';

export function BillEditor() {
  const bill = useBill();
  const apply = useApplyToBill();
  const [newPerson, setNewPerson] = useState('');
  const newPersonInput = useRef<TextFieldRef>(null);
  const insets = useSafeAreaInsets();
  const canSplit = bill.people.length > 0 && bill.lines.length > 0;
  const total = bill.lines.reduce((sum, line) => sum + line.totalCents, 0);

  const submitPerson = () => {
    if (!newPerson.trim()) return;
    apply((b) => addPerson(b, { id: randomUUID(), name: newPerson }));
    setNewPerson('');
    newPersonInput.current?.focus();
  };

  const openLine = (lineId?: string) =>
    router.push({
      pathname: '/bill/[id]/line',
      params: lineId ? { id: bill.id, lineId } : { id: bill.id },
    });

  return (
    <>
      <Stack.Screen options={{ title: bill.title }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
      >
        <Section title={t.bill.titleLabel}>
          <Row>
            <TextField
              testID="bill-title"
              value={bill.title}
              onChangeText={(title) => apply((b) => renameBill(b, title))}
              accessibilityLabel={t.bill.titleLabel}
              returnKeyType="done"
            />
          </Row>
        </Section>

        <Section
          title={t.bill.peopleSection}
          footer={bill.people.length === 0 ? t.bill.noPeople : undefined}
        >
          {bill.people.map((person, index) => (
            <Row key={person.id} separator={index > 0}>
              <Avatar name={person.name} colorIndex={index} size="sm" />
              <TextField
                value={person.name}
                onChangeText={(name) => apply((b) => renamePerson(b, person.id, name))}
                accessibilityLabel={`${t.bill.personPlaceholder} ${index + 1}`}
              />
              <Button
                title={t.bill.remove}
                variant="plain"
                size="sm"
                accessibilityLabel={t.bill.removePerson(person.name)}
                onPress={() => apply((b) => removePerson(b, person.id))}
              />
            </Row>
          ))}
          <Row separator={bill.people.length > 0}>
            <TextField
              ref={newPersonInput}
              testID="new-person"
              value={newPerson}
              onChangeText={setNewPerson}
              placeholder={t.bill.addPerson}
              accessibilityLabel={t.bill.addPerson}
              returnKeyType="done"
              submitBehavior="submit"
              onSubmitEditing={submitPerson}
              autoCapitalize="words"
            />
          </Row>
        </Section>

        <Section
          title={t.bill.linesSection}
          footer={
            <View
              style={styles.total}
              accessible
              accessibilityLabel={`${t.bill.total}: ${formatMoney(total, bill.currency)}`}
            >
              <ThemedText variant="headline">{t.bill.total}</ThemedText>
              <ThemedText variant="amount">{formatMoney(total, bill.currency)}</ThemedText>
            </View>
          }
        >
          {bill.lines.length === 0 ? (
            <Row>
              <ThemedText variant="subhead" style={styles.flex}>
                {t.bill.noLines}
              </ThemedText>
            </Row>
          ) : (
            bill.lines.map((line, index) => (
              <Row
                key={line.id}
                testID={`line-${index}`}
                separator={index > 0}
                onPress={() => openLine(line.id)}
                accessibilityLabel={`${line.quantity > 1 ? `${line.quantity} ` : ''}${line.description}, ${formatMoney(line.totalCents, bill.currency)}`}
              >
                {line.quantity > 1 ? (
                  <ThemedText variant="subhead">{t.bill.quantityTimes(line.quantity)}</ThemedText>
                ) : null}
                <ThemedText style={styles.flex} numberOfLines={2}>
                  {line.description}
                </ThemedText>
                <ThemedText variant="amount">
                  {formatMoney(line.totalCents, bill.currency)}
                </ThemedText>
              </Row>
            ))
          )}
          <Row
            separator
            onPress={() => openLine()}
            testID="add-line"
            accessibilityLabel={t.bill.addLine}
          >
            <ThemedText variant="headline" color="tint">
              {t.bill.addLine}
            </ThemedText>
          </Row>
        </Section>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        {canSplit ? null : (
          <ThemedText variant="footnote" style={styles.center}>
            {t.assign.needsPeopleAndLines}
          </ThemedText>
        )}
        <Button
          title={t.bill.shareWithTable}
          variant="secondary"
          testID="to-table"
          disabled={bill.lines.length === 0}
          onPress={() => router.push({ pathname: '/bill/[id]/table', params: { id: bill.id } })}
        />
        <Button
          title={t.bill.next}
          testID="to-assign"
          disabled={!canSplit}
          onPress={() => router.push({ pathname: '/bill/[id]/assign', params: { id: bill.id } })}
        />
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
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
});
