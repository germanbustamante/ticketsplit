import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { ThemedText } from '@/components/themed-text';
import {
  computeSplit,
  participantsOf,
  toggleEveryone,
  toggleParticipant,
} from '@ticketsplit/split-core';
import { updateAssignments } from '@/domain/bill-editing';
import { useApplyToBill, useBill } from '@/features/bill-editor/context';
import { t } from '@/i18n';
import { formatMoney } from '@/i18n/format';
import { maxContentWidth, spacing, useColors } from '@/theme';

import { PersonPicker, type Target } from './person-picker';

/**
 * Who had what, one-handed at the table: pick a person (or the whole table) at the top, then tap
 * each line they had. A line marked for several people is split between them.
 */
export function Assign() {
  const bill = useBill();
  const apply = useApplyToBill();
  const insets = useSafeAreaInsets();
  const [target, setTarget] = useState<Target>(() =>
    bill.people[0] ? { kind: 'person', personId: bill.people[0].id } : { kind: 'everyone' },
  );
  const { unassignedCents } = computeSplit(bill);
  const colorIndex = new Map(bill.people.map((p, i) => [p.id, i]));

  const toggle = (lineId: string) =>
    apply((b) =>
      updateAssignments(b, (a) =>
        target.kind === 'everyone'
          ? toggleEveryone(a, lineId, b.people)
          : toggleParticipant(a, lineId, target.personId),
      ),
    );

  const isMarked = (lineId: string) => {
    const participants = bill.assignments[lineId] ?? {};
    if (target.kind === 'person') return (participants[target.personId] ?? 0) > 0;
    return bill.people.length > 0 && bill.people.every((p) => (participants[p.id] ?? 0) > 0);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <View style={styles.picker}>
          <ThemedText variant="footnote" style={styles.inset}>
            {t.assign.assigningTo.toLocaleUpperCase()}
          </ThemedText>
          <PersonPicker people={bill.people} target={target} onChange={setTarget} />
          <ThemedText variant="footnote" style={styles.inset}>
            {t.assign.hint}
          </ThemedText>
        </View>

        <View style={styles.lines}>
          <Section>
            {bill.lines.map((line, index) => {
              const marked = isMarked(line.id);
              const participants = participantsOf(bill.assignments, line.id, bill.people);
              const who = participants.length
                ? t.assign.sharedBy(participants.map((p) => p.name).join(', '))
                : t.assign.unassigned;
              return (
                <Row
                  key={line.id}
                  testID={`assign-line-${index}`}
                  separator={index > 0}
                  onPress={() => toggle(line.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: marked }}
                  accessibilityLabel={`${line.description}, ${formatMoney(line.totalCents, bill.currency)}. ${who}`}
                >
                  <View style={styles.flex}>
                    <ThemedText numberOfLines={2}>
                      {line.quantity > 1 ? `${t.bill.quantityTimes(line.quantity)} ` : ''}
                      {line.description}
                    </ThemedText>
                    {participants.length ? (
                      <View style={styles.avatars}>
                        {participants.map((p) => (
                          <Avatar
                            key={p.id}
                            name={p.name}
                            colorIndex={colorIndex.get(p.id) ?? 0}
                            size="sm"
                          />
                        ))}
                      </View>
                    ) : (
                      <ThemedText variant="footnote" color="destructive">
                        {t.assign.unassigned}
                      </ThemedText>
                    )}
                  </View>
                  <ThemedText variant="amount">
                    {formatMoney(line.totalCents, bill.currency)}
                  </ThemedText>
                  <Check marked={marked} />
                </Row>
              );
            })}
          </Section>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <ThemedText
          variant="subhead"
          color={unassignedCents === 0 ? 'positive' : 'secondaryLabel'}
          accessibilityLiveRegion="polite"
          testID="unassigned"
        >
          {unassignedCents === 0
            ? t.assign.allAssigned
            : t.assign.unassignedLeft(formatMoney(unassignedCents, bill.currency))}
        </ThemedText>
        <Button
          title={t.assign.next}
          testID="to-summary"
          onPress={() => router.push({ pathname: '/bill/[id]/summary', params: { id: bill.id } })}
        />
      </View>
    </View>
  );
}

/** The platform's own checked / unchecked symbol (SF Symbols, Material Symbols). */
function Check({ marked }: { marked: boolean }) {
  const colors = useColors();
  return (
    <SymbolView
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      name={
        marked
          ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
          : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
      }
      tintColor={marked ? colors.tint : colors.tertiaryLabel}
      size={24}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    paddingVertical: spacing.md,
    gap: spacing.lg,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
  picker: { gap: spacing.sm },
  lines: { paddingHorizontal: spacing.md },
  inset: { paddingHorizontal: spacing.lg },
  flex: { flex: 1, gap: spacing.xs },
  avatars: { flexDirection: 'row', gap: spacing.xs },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
});
