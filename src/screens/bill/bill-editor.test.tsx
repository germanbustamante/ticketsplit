import { fireEvent, screen } from '@testing-library/react-native';

import { emptyBill } from '@/domain/bill-editing';
import { renderWithBill } from '@/test/bill-editor';

import { BillEditor } from './index';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { push: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
}));
jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `id-${++n}` };
});

const { router } = jest.requireMock('expo-router') as { router: { push: jest.Mock } };

const bill = {
  ...emptyBill('b1', 'Cena', '2026-12-10T21:00:00.000Z'),
  lines: [
    { id: 'l1', description: 'Cerveza', quantity: 3, totalCents: 750 },
    { id: 'l2', description: 'Montadito', quantity: 1, totalCents: 640 },
  ],
};

describe('BillEditor', () => {
  it('adds people as they are typed and submitted', async () => {
    const { store } = await renderWithBill(<BillEditor />, bill);
    const input = screen.getByTestId('new-person');
    await fireEvent.changeText(input, 'Ana');
    await fireEvent(input, 'submitEditing');
    await fireEvent.changeText(input, '  ');
    await fireEvent(input, 'submitEditing');

    expect(store.getState().bill.people).toEqual([{ id: 'id-1', name: 'Ana' }]);
    expect(screen.getByDisplayValue('Ana')).toBeTruthy();
  });

  it('removes a person, with a label that says who', async () => {
    const { store } = await renderWithBill(<BillEditor />, {
      ...bill,
      people: [{ id: 'ana', name: 'Ana' }],
    });
    await fireEvent.press(screen.getByRole('button', { name: /Ana/ }));
    expect(store.getState().bill.people).toEqual([]);
  });

  it('lists the lines with the bill total and opens one to edit', async () => {
    await renderWithBill(<BillEditor />, bill);
    expect(screen.getByText('Cerveza')).toBeTruthy();
    expect(screen.getByText(/13[,.]90/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('line-0'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/bill/[id]/line',
      params: { id: 'b1', lineId: 'l1' },
    });
  });
});
