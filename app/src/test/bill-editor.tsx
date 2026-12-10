import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import type { Bill } from '@/domain/bill';
import { BillEditorStoreProvider } from '@/features/bill-editor/context';
import { createBillEditorStore } from '@/features/bill-editor/store';

/** Renders a bill screen over an in-memory editor store; returns the store to inspect the bill. */
export async function renderWithBill(ui: ReactElement, bill: Bill) {
  const persist = jest.fn(async (_bill: Bill) => {});
  const store = createBillEditorStore(bill, persist, 0);
  const utils = await render(<BillEditorStoreProvider store={store}>{ui}</BillEditorStoreProvider>);
  return { ...utils, store, persist };
}
