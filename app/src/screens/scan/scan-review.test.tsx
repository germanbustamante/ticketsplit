import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DrizzleBillRepository } from '@/data/bill-repository';
import { BillRepositoryProvider } from '@/data/data-provider';
import { createTestDatabase } from '@/data/test-database';
import { t } from '@/i18n';
import { formatMoney } from '@/i18n/format';

import { ScanReview } from './index';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { replace: jest.fn() },
}));
jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `id-${++n}` };
});
jest.mock('@modules/receipt-ocr', () => ({ recognize: jest.fn() }));

const { router } = jest.requireMock('expo-router') as { router: { replace: jest.Mock } };
const { recognize } = jest.requireMock('@modules/receipt-ocr') as { recognize: jest.Mock };

/** What the recognizer returns for a receipt: one text line per row, top to bottom. */
function ocrLines(rows: string[]) {
  return rows.map((text, i) => ({ text, x: 0.1, y: 0.05 * (i + 1), width: 0.8, height: 0.03 }));
}

const receipt = [
  'BAR LA ESQUINA',
  'C/ Feria 12, Sevilla',
  '2 CAÑAS 3,00',
  '1 SALMOREJO 6,50',
  'TOTAL 9,50',
];

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

async function renderReview() {
  const repository = new DrizzleBillRepository(await createTestDatabase());
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <BillRepositoryProvider repository={repository}>
        <ScanReview uri="file:///receipt.jpg" />
      </BillRepositoryProvider>
    </SafeAreaProvider>,
  );
  return repository;
}

beforeEach(() => {
  recognize.mockReset();
  router.replace.mockReset();
});

describe('ScanReview', () => {
  it('shows each line read next to its row on the receipt, and that they match the TOTAL', async () => {
    recognize.mockResolvedValue(ocrLines(receipt));
    await renderReview();

    expect(await screen.findByTestId('review-description-0')).toHaveDisplayValue('Cañas');
    expect(screen.getByTestId('review-amount-1')).toHaveDisplayValue(/6[,.]50/);
    expect(screen.getByText(t.scan.fromReceipt('2 CAÑAS 3,00'))).toBeOnTheScreen();
    expect(screen.getByTestId('review-printed-total')).toHaveTextContent(/9[,.]50/);
    expect(screen.getByTestId('review-verdict')).toHaveTextContent(t.scan.matches);
  });

  it('says how much is missing when a line goes, and how much is over when one is added', async () => {
    recognize.mockResolvedValue(ocrLines(receipt));
    await renderReview();

    await fireEvent.press(await screen.findByLabelText(t.scan.removeLine('Cañas')));
    expect(screen.getByTestId('review-verdict')).toHaveTextContent(
      t.scan.missing(formatMoney(300)),
    );

    await fireEvent.press(screen.getByTestId('review-add-line'));
    await fireEvent.changeText(screen.getByTestId('review-description-1'), 'Cañas');
    await fireEvent.changeText(screen.getByTestId('review-amount-1'), '4,00');
    expect(screen.getByTestId('review-verdict')).toHaveTextContent(t.scan.over(formatMoney(100)));
  });

  it('creates the bill from the reviewed lines, named after the restaurant', async () => {
    recognize.mockResolvedValue(ocrLines(receipt));
    const repository = await renderReview();

    await fireEvent.changeText(
      await screen.findByTestId('review-description-1'),
      'Salmorejo casero',
    );
    await fireEvent.press(screen.getByTestId('review-create'));

    expect(router.replace).toHaveBeenCalledTimes(1);
    const { id } = router.replace.mock.calls[0][0].params;
    const bill = await repository.get(id);
    expect(bill?.title).toBe('Bar La Esquina');
    expect(
      bill?.lines.map(({ description, quantity, totalCents }) => [
        description,
        quantity,
        totalCents,
      ]),
    ).toEqual([
      ['Cañas', 2, 300],
      ['Salmorejo casero', 1, 650],
    ]);
  });

  it('keeps the user on the review until every line has a description and an amount', async () => {
    recognize.mockResolvedValue(ocrLines(receipt));
    await renderReview();

    await fireEvent.changeText(await screen.findByTestId('review-amount-0'), 'tres');
    await fireEvent.press(screen.getByTestId('review-create'));

    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByText(t.line.amountInvalid)).toBeOnTheScreen();
    expect(screen.getByText(t.scan.fixProblems)).toBeOnTheScreen();
  });

  it('asks for the lines when the photo has none with a price', async () => {
    recognize.mockResolvedValue(ocrLines(['BAR LA ESQUINA', 'GRACIAS POR SU VISITA']));
    await renderReview();

    expect(await screen.findByText(t.scan.noLines)).toBeOnTheScreen();
    expect(screen.getByTestId('review-verdict')).toHaveTextContent(t.scan.noTotal);
    expect(screen.queryByTestId('review-line-0')).toBeNull();
  });

  it('offers to enter the bill by hand when the photo cannot be read', async () => {
    recognize.mockRejectedValue(Object.assign(new Error('nope'), { code: 'ERR_IMAGE_UNREADABLE' }));
    const repository = await renderReview();

    expect(await screen.findByTestId('scan-failed')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(t.home.byHand));

    const { id } = router.replace.mock.calls[0][0].params;
    expect((await repository.get(id))?.lines).toEqual([]);
  });
});
