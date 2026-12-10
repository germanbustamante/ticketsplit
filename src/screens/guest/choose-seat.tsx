import { LIMITS, type JoinSessionRequest, type SessionView } from '@ticketsplit/contract';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { Row, Section } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { TableApiErrorKind } from '@/features/table/http';
import { t } from '@/i18n';
import { spacing } from '@/theme';

/**
 * Pick a seat the host already listed ("Ana" on the bill and Ana on her phone become one person),
 * or join under a new name.
 */
export function ChooseSeat({
  view,
  joining,
  problem,
  onJoin,
}: {
  view: SessionView;
  joining: boolean;
  problem: TableApiErrorKind | null;
  onJoin: (request: JoinSessionRequest) => void;
}) {
  const [name, setName] = useState('');
  const free = view.people.filter((person) => !person.joined);
  const typed = name.trim();

  return (
    <>
      <ThemedText variant="largeTitle" accessibilityRole="header">
        {view.title}
      </ThemedText>

      {free.length > 0 ? (
        <Section title={t.guest.whoAreYou} footer={t.guest.whoAreYouFooter}>
          {free.map((person, index) => (
            <Row
              key={person.id}
              separator={index > 0}
              onPress={joining ? undefined : () => onJoin({ personId: person.id })}
              testID={`seat-${person.id}`}
            >
              <ThemedText color="tint">{t.guest.iAm(person.name)}</ThemedText>
            </Row>
          ))}
        </Section>
      ) : null}

      <Section
        title={free.length > 0 ? t.guest.notListed : t.guest.whoAreYou}
        footer={t.guest.joinFooter}
      >
        <Row>
          <TextField
            value={name}
            onChangeText={setName}
            placeholder={t.guest.yourName}
            accessibilityLabel={t.guest.yourName}
            maxLength={LIMITS.nameLength}
            autoComplete="given-name"
            returnKeyType="go"
            onSubmitEditing={() => typed && onJoin({ displayName: typed })}
            testID="guest-name"
          />
        </Row>
      </Section>

      <Button
        title={t.guest.join}
        disabled={!typed}
        loading={joining}
        onPress={() => onJoin({ displayName: typed })}
        testID="guest-join"
      />

      {problem ? (
        <ThemedText
          variant="subhead"
          color="destructive"
          style={styles.center}
          accessibilityLiveRegion="polite"
          testID="guest-problem"
        >
          {t.guest.problems[problem]}
        </ThemedText>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center', paddingHorizontal: spacing.md },
});
