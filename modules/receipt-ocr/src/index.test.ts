import type { TextLine } from './ReceiptOcr.types';

const line = (text: string, y = 0.1): TextLine => ({ text, x: 0.1, y, width: 0.5, height: 0.02 });

function load(native: { recognize: jest.Mock } | null) {
  jest.resetModules();
  jest.doMock('./ReceiptOcrModule', () => ({ __esModule: true, default: native }));
  return require('./index') as typeof import('./index');
}

describe('receipt-ocr', () => {
  it('passes the URI through and keeps the frames as the platform reports them', async () => {
    const recognize = jest.fn().mockResolvedValue([line('2 CAÑAS', 0.2), line('3,00', 0.2)]);
    const ocr = load({ recognize });

    await expect(ocr.recognize('file:///receipt.jpg')).resolves.toEqual([
      line('2 CAÑAS', 0.2),
      line('3,00', 0.2),
    ]);
    expect(recognize).toHaveBeenCalledWith('file:///receipt.jpg');
  });

  it('trims the text and drops lines that are only whitespace', async () => {
    const ocr = load({ recognize: jest.fn().mockResolvedValue([line('  TOTAL  '), line('   ')]) });

    await expect(ocr.recognize('file:///receipt.jpg')).resolves.toEqual([line('TOTAL')]);
  });

  it('passes native errors through with their code', async () => {
    const error = Object.assign(new Error('unreadable'), { code: 'ERR_IMAGE_UNREADABLE' });
    const ocr = load({ recognize: jest.fn().mockRejectedValue(error) });

    await expect(ocr.recognize('file:///missing.jpg')).rejects.toMatchObject({
      code: 'ERR_IMAGE_UNREADABLE',
    });
  });

  it('reports itself unavailable where the native module is not in the build', async () => {
    const ocr = load(null);

    expect(ocr.isAvailable()).toBe(false);
    await expect(ocr.recognize('file:///receipt.jpg')).rejects.toMatchObject({
      code: 'ERR_UNAVAILABLE',
    });
  });
});
