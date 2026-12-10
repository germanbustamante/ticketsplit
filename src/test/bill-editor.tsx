import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Bill } from '@ticketsplit/split-core';
import { BillEditorStoreProvider } from '@/features/bill-editor/context';
import { createBillEditorStore } from '@/features/bill-editor/store';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

/** Renders a bill screen over an in-memory editor store; returns the store to inspect the bill. */
export async function renderWithBill(ui: ReactElement, bill: Bill) {
  const persist = jest.fn(async (_bill: Bill) => {});
  const store = createBillEditorStore(bill, persist, 0);
  const utils = await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <BillEditorStoreProvider store={store}>{ui}</BillEditorStoreProvider>
    </SafeAreaProvider>,
  );
  return { ...utils, store, persist };
}
