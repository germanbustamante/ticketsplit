import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import * as SplashScreen from 'expo-splash-screen';
import { createContext, use, useEffect, useMemo, type ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing } from '@/theme';

import { DrizzleBillRepository, type BillRepository, type Database } from './bill-repository';
import { getDatabase } from './database';
import migrations from './migrations/migrations';

void SplashScreen.preventAutoHideAsync();

const BillRepositoryContext = createContext<BillRepository | null>(null);

/**
 * Opens the database and brings its schema up to date before anything reads it. The splash screen
 * stays up meanwhile, so the user never sees an empty list that is about to fill.
 */
export function DataProvider({ children }: { children: ReactNode }) {
  const db = getDatabase();
  const { success, error } = useMigrations(db, migrations);
  const repository = useMemo(() => new DrizzleBillRepository(db as unknown as Database), [db]);

  useEffect(() => {
    if (success || error) void SplashScreen.hideAsync();
  }, [success, error]);

  if (error) return <DatabaseError error={error} />;
  if (!success) return null;
  return <BillRepositoryProvider repository={repository}>{children}</BillRepositoryProvider>;
}

/** Hands a repository to the screens below; the app's comes from DataProvider, tests pass their own. */
export function BillRepositoryProvider({
  repository,
  children,
}: {
  repository: BillRepository;
  children: ReactNode;
}) {
  return <BillRepositoryContext value={repository}>{children}</BillRepositoryContext>;
}

export function useBillRepository(): BillRepository {
  const repository = use(BillRepositoryContext);
  if (!repository) throw new Error('useBillRepository must be used inside <DataProvider>');
  return repository;
}

/** Only reachable if a migration fails: the history is still on the phone, untouched. */
function DatabaseError({ error }: { error: Error }) {
  return (
    <ScrollView contentContainerStyle={styles.error}>
      <ThemedText variant="title">No se pudieron abrir tus cuentas</ThemedText>
      <ThemedText variant="subhead">
        Tus datos siguen en el móvil. Cierra la app y vuelve a abrirla; si sigue pasando,
        actualízala.
      </ThemedText>
      <ThemedText variant="caption" selectable>
        {error.message}
      </ThemedText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  error: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.sm },
});
