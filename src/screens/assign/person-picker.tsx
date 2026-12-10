import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import type { Person } from '@ticketsplit/split-core';
import { t } from '@/i18n';
import { minTouchTarget, radius, spacing, useColors } from '@/theme';

export type Target = { kind: 'person'; personId: string } | { kind: 'everyone' };

/** Who the next taps on lines are for: one person, or the whole table. */
export function PersonPicker({
  people,
  target,
  onChange,
}: {
  people: Person[];
  target: Target;
  onChange: (target: Target) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel={t.assign.assigningTo}
    >
      {people.map((person, index) => (
        <Chip
          key={person.id}
          testID={`pick-${index}`}
          label={person.name}
          selected={target.kind === 'person' && target.personId === person.id}
          onPress={() => onChange({ kind: 'person', personId: person.id })}
        >
          <Avatar name={person.name} colorIndex={index} size="sm" />
        </Chip>
      ))}
      <Chip
        testID="pick-everyone"
        label={t.assign.everyone}
        selected={target.kind === 'everyone'}
        onPress={() => onChange({ kind: 'everyone' })}
      />
    </ScrollView>
  );
}

function Chip({
  label,
  selected,
  onPress,
  children,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  children?: React.ReactNode;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.tint : colors.cell,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {children}
      <ThemedText variant="headline" color={selected ? 'onTint' : 'label'}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingHorizontal: spacing.md },
  chip: {
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.smd,
    borderRadius: radius.full,
  },
});
