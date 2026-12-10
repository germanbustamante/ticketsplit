import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useStore } from 'zustand';

import { ThemedText } from '@/components/themed-text';
import { useBillRepository } from '@/data/data-provider';
import type { Bill } from '@ticketsplit/split-core';
import { t } from '@/i18n';
import { spacing } from '@/theme';

import { createBillEditorRegistry, type BillEditorRegistry } from './registry';
import type { BillEditorState, BillEditorStore } from './store';

const RegistryContext = createContext<BillEditorRegistry | null>(null);
const StoreContext = createContext<BillEditorStore | null>(null);

/** Holds the open bills for the whole app, and saves them when it goes to the background. */
export function BillEditorsProvider({ children }: { children: ReactNode }) {
  const repository = useBillRepository();
  const registry = useMemo(() => createBillEditorRegistry(repository), [repository]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void registry.flushAll();
    });
    return () => subscription.remove();
  }, [registry]);

  return <RegistryContext value={registry}>{children}</RegistryContext>;
}

/** Wraps one screen of a bill: every screen of the same bill shares one editor store. */
export function BillEditorScope({ billId, children }: { billId: string; children: ReactNode }) {
  const registry = use(RegistryContext);
  if (!registry) throw new Error('BillEditorScope must be used inside <BillEditorsProvider>');
  const [store, setStore] = useState<BillEditorStore | null | 'missing'>(null);

  useEffect(() => {
    let active = true;
    void registry.acquire(billId).then((acquired) => {
      if (active) setStore(acquired ?? 'missing');
    });
    return () => {
      active = false;
      registry.release(billId);
    };
  }, [registry, billId]);

  if (store === null) return null;
  if (store === 'missing') {
    return (
      <View style={styles.missing}>
        <ThemedText variant="headline">{t.errors.billNotFound}</ThemedText>
      </View>
    );
  }
  return <BillEditorStoreProvider store={store}>{children}</BillEditorStoreProvider>;
}

/** Provides an already-created store; what BillEditorScope does once loaded, and what tests use. */
export function BillEditorStoreProvider({
  store,
  children,
}: {
  store: BillEditorStore;
  children: ReactNode;
}) {
  return <StoreContext value={store}>{children}</StoreContext>;
}

function useBillEditorStore(): BillEditorStore {
  const store = use(StoreContext);
  if (!store) throw new Error('Bill editor hooks must be used inside <BillEditorScope>');
  return store;
}

/** The bill being edited, or a slice of it; re-renders only when that slice changes. */
export function useBill<T = Bill>(selector: (bill: Bill) => T = (bill) => bill as T): T {
  return useStore(useBillEditorStore(), (state: BillEditorState) => selector(state.bill));
}

export function useApplyToBill(): BillEditorState['apply'] {
  return useStore(useBillEditorStore(), (state) => state.apply);
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
});
