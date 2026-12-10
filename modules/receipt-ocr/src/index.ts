import { CodedError } from 'expo';

import NativeReceiptOcr from './ReceiptOcrModule';
import type { TextLine } from './ReceiptOcr.types';

export type { ReceiptOcrErrorCode, TextLine } from './ReceiptOcr.types';

/** Whether this build can read receipts (not in Expo Go, not on the web). */
export function isAvailable(): boolean {
  return NativeReceiptOcr != null;
}

/**
 * Reads the text lines of a photo on the device. `uri` is a `file://` or `content://` URI, or an
 * absolute path. Rejects with `ERR_IMAGE_UNREADABLE`, `ERR_RECOGNITION_FAILED` or, where the
 * module isn't in the build, `ERR_UNAVAILABLE`.
 */
export async function recognize(uri: string): Promise<TextLine[]> {
  if (!NativeReceiptOcr) {
    throw new CodedError('ERR_UNAVAILABLE', 'Receipt recognition is not available in this build');
  }
  const lines = await NativeReceiptOcr.recognize(uri);
  return lines.flatMap((line) => {
    const text = line.text.trim();
    return text ? [{ ...line, text }] : [];
  });
}
