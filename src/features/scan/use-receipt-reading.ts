import { recognize } from '@modules/receipt-ocr';
import { useEffect, useState } from 'react';

import { groupIntoRows, parseReceipt, type ParsedReceipt } from '@/domain/receipt-parser';

export type ReceiptReading =
  | { status: 'reading' }
  | { status: 'read'; rows: string[]; receipt: ParsedReceipt }
  | { status: 'failed'; code: string };

/**
 * Reads the receipt photo at `uri` on the device and parses it. Key the caller by `uri`: a new
 * photo is a new reading, never a stale result of the previous one.
 */
export function useReceiptReading(uri: string): ReceiptReading {
  const [reading, setReading] = useState<ReceiptReading>({ status: 'reading' });

  useEffect(() => {
    let current = true;
    recognize(uri).then(
      (lines) => {
        if (!current) return;
        const rows = groupIntoRows(lines);
        setReading({ status: 'read', rows, receipt: parseReceipt(rows) });
      },
      (error: { code?: string }) => {
        if (current) setReading({ status: 'failed', code: error.code ?? 'ERR_UNKNOWN' });
      },
    );
    return () => {
      current = false;
    };
  }, [uri]);

  return reading;
}
