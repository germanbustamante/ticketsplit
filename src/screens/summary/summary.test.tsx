import { fireEvent, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { Share } from 'react-native';

import { emptyBill } from '@/domain/bill-editing';
import { renderWithBill } from '@/test/bill-editor';

import { Summary } from './index';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));

const bill = {
  ...emptyBill('b1', 'Bodeguita', '2026-12-10T21:00:00.000Z'),
  people: [
    { id: 'ana', name: 'Ana' },
    { id: 'luis', name: 'Luis' },
  ],
  lines: [
    { id: 'beer', description: 'Cerveza', quantity: 3, totalCents: 750 },
    { id: 'bread', description: 'Pan', quantity: 1, totalCents: 200 },
  ],
  assignments: { beer: { ana: 1, luis: 2 }, bread: { ana: 1, luis: 1 } },
};

describe('Summary', () => {
  it('shows what each person owes, adding up to the bill', async () => {
    await renderWithBill(<Summary />, bill);
    expect(screen.getByTestId('owes-0-total')).toHaveTextContent(/3[,.]50/);
    expect(screen.getByTestId('owes-1-total')).toHaveTextContent(/6[,.]00/);
    expect(screen.getByTestId('grand-total')).toHaveTextContent(/9[,.]50/);
  });

  it('splits a 10 % tip by what each person had', async () => {
    const { store } = await renderWithBill(<Summary />, bill);
    await fireEvent(screen.getByTestId('tip'), 'change', {
      nativeEvent: { selectedSegmentIndex: 2, value: '10 %' },
    });
    expect(store.getState().bill.tip).toEqual({ kind: 'percent', percent: 10 });
    expect(screen.getByTestId('owes-0-total')).toHaveTextContent(/3[,.]85/);
    expect(screen.getByTestId('owes-1-total')).toHaveTextContent(/6[,.]60/);
    expect(screen.getByTestId('grand-total')).toHaveTextContent(/10[,.]45/);
  });

  it('takes any other tip as an amount', async () => {
    const { store } = await renderWithBill(<Summary />, bill);
    await fireEvent(screen.getByTestId('tip'), 'change', {
      nativeEvent: { selectedSegmentIndex: 3, value: 'Other' },
    });
    await fireEvent.changeText(screen.getByTestId('tip-amount'), '1,50');
    expect(store.getState().bill.tip).toEqual({ kind: 'amount', cents: 150 });
  });

  it('copies one person’s amount as a bare number, ready for Bizum', async () => {
    await renderWithBill(<Summary />, bill);
    await fireEvent.press(screen.getByTestId('copy-1'));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(expect.stringMatching(/^6[,.]00$/));
  });

  it('shares the whole split as text', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await renderWithBill(<Summary />, bill);
    await fireEvent.press(screen.getByTestId('share'));
    expect(share.mock.calls[0][0]).toEqual({ message: expect.stringContaining('Ana') });
  });

  it('warns about what is still unassigned', async () => {
    await renderWithBill(<Summary />, { ...bill, assignments: { beer: { ana: 1 } } });
    expect(screen.getByText(/2[,.]00/)).toBeTruthy();
  });
});
