import { fireEvent, screen } from '@testing-library/react-native';

import { emptyBill } from '@/domain/bill-editing';
import { renderWithBill } from '@/test/bill-editor';

import { Assign } from './index';

const bill = {
  ...emptyBill('b1', 'Cena', '2026-12-10T21:00:00.000Z'),
  people: [
    { id: 'ana', name: 'Ana' },
    { id: 'luis', name: 'Luis' },
  ],
  lines: [
    { id: 'beer', description: 'Cerveza', quantity: 3, totalCents: 750 },
    { id: 'bread', description: 'Pan', quantity: 1, totalCents: 200 },
  ],
};

describe('Assign', () => {
  it('marks lines for the picked person, and says what is still unassigned', async () => {
    const { store } = await renderWithBill(<Assign />, bill);
    expect(screen.getByTestId('unassigned')).toHaveTextContent(/9[,.]50/);

    // Ana is picked first.
    await fireEvent.press(screen.getByTestId('assign-line-0'));
    expect(store.getState().bill.assignments).toEqual({ beer: { ana: 1 } });
    expect(screen.getByTestId('assign-line-0')).toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'Luis' }));
    expect(screen.getByTestId('assign-line-0')).not.toBeChecked();
    await fireEvent.press(screen.getByTestId('assign-line-0'));
    expect(store.getState().bill.assignments).toEqual({ beer: { ana: 1, luis: 1 } });
    expect(screen.getByTestId('unassigned')).toHaveTextContent(/2[,.]00/);
  });

  it('shares a line with the whole table in one tap, and takes it back with another', async () => {
    const { store } = await renderWithBill(<Assign />, bill);
    await fireEvent.press(screen.getByTestId('pick-everyone'));
    await fireEvent.press(screen.getByTestId('assign-line-1'));
    expect(store.getState().bill.assignments).toEqual({ bread: { ana: 1, luis: 1 } });

    await fireEvent.press(screen.getByTestId('assign-line-1'));
    expect(store.getState().bill.assignments).toEqual({});
  });

  it('says when everything is assigned', async () => {
    await renderWithBill(<Assign />, {
      ...bill,
      assignments: { beer: { ana: 1 }, bread: { ana: 1, luis: 1 } },
    });
    expect(screen.getByTestId('unassigned')).toHaveTextContent(/assigned|asignado/i);
  });
});
