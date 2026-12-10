/**
 * A line of text read from the photo. The frame is a fraction (0..1) of the upright image's width
 * and height, origin top-left, on every platform: the shape the receipt parser's OcrBlock takes.
 */
export interface TextLine {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Codes of the errors `recognize` rejects with (`error.code`). */
export type ReceiptOcrErrorCode =
  'ERR_IMAGE_UNREADABLE' | 'ERR_RECOGNITION_FAILED' | 'ERR_UNAVAILABLE';
