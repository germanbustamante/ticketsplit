import { fireEvent, screen } from '@testing-library/react-native';

import { emptyBill } from '@/domain/bill-editing';
import { renderWithBill } from '@/test/bill-editor';

import { LineSheet } from './index';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { push: jest.fn(), back: jest.fn() },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'new-line' }));

const { router } = jest.requireMock('expo-router') as { router: { back: jest.Mock } };
const bill = {
  ...emptyBill('b1', 'Cena', '2026-12-10T21:00:00.000Z'),
  lines: [{ id: 'l1', description: 'Cerveza', quantity: 2, totalCents: 500 }],
};

beforeEach(() => router.back.mockClear());

describe('LineSheet', () => {
  it('adds a line with the amount read the way receipts print it', async () => {
    const { store } = await renderWithBill(<LineSheet />, bill);
    await fireEvent.changeText(screen.getByTestId('line-description'), 'Tinto de verano');
    await fireEvent.press(screen.getByRole('button', { name: /más|more/i }));
    await fireEvent.changeText(screen.getByTestId('line-amount'), '7,50');
    await fireEvent.press(screen.getByTestId('save-line'));

    expect(store.getState().bill.lines[1]).toEqual({
      id: 'new-line',
      description: 'Tinto de verano',
      quantity: 2,
      totalCents: 750,
    });
    expect(router.back).toHaveBeenCalled();
  });

  it('does not save, and says why, until the line has a description and a valid amount', async () => {
    const { store } = await renderWithBill(<LineSheet />, bill);
    await fireEvent.changeText(screen.getByTestId('line-amount'), 'doce');
    await fireEvent.press(screen.getByTestId('save-line'));

    expect(store.getState().bill.lines).toHaveLength(1);
    expect(router.back).not.toHaveBeenCalled();
    expect(screen.getByText(/12[,.]50/)).toBeTruthy();
  });

  it('edits an existing line and can delete it', async () => {
    const { store } = await renderWithBill(<LineSheet lineId="l1" />, bill);
    expect(screen.getByDisplayValue('Cerveza')).toBeTruthy();
    expect(screen.getByDisplayValue(/^5[,.]00$/)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: /Eliminar línea|Delete line/ }));
    expect(store.getState().bill.lines).toEqual([]);
  });
});
