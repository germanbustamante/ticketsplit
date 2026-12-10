import { parseAmount, type Cents } from './money';

/** A text fragment recognized by OCR. Coordinates are normalized (0..1), origin top-left. */
export interface OcrBlock {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ParsedLine {
  description: string;
  quantity: number;
  unitCents: Cents | null;
  totalCents: Cents;
  /** Raw row text, kept so the user can check what was read. */
  source: string;
}

export interface ParsedReceipt {
  lines: ParsedLine[];
  /** TOTAL printed on the receipt, when found. */
  printedTotalCents: Cents | null;
  /** Sum of the parsed lines. */
  linesTotalCents: Cents;
  /** printedTotal - linesTotal; non-zero means some line was missed or misread. */
  mismatchCents: Cents | null;
}

/**
 * Groups OCR fragments into visual rows: fragments whose vertical centers fall within half a
 * line height of each other belong to the same row; each row is read left to right.
 */
export function groupIntoRows(blocks: readonly OcrBlock[]): string[] {
  const sorted = blocks
    .filter((b) => b.text.trim().length > 0)
    .map((b) => ({ ...b, cy: b.y + b.height / 2 }))
    .sort((a, b) => a.cy - b.cy);

  const rows: (typeof sorted)[] = [];
  for (const block of sorted) {
    const row = rows[rows.length - 1];
    if (row) {
      const rowCy = row.reduce((s, b) => s + b.cy, 0) / row.length;
      const rowHeight = Math.min(...row.map((b) => b.height), block.height);
      if (Math.abs(block.cy - rowCy) <= rowHeight / 2) {
        row.push(block);
        continue;
      }
    }
    rows.push([block]);
  }
  return rows.map((row) =>
    row
      .sort((a, b) => a.x - b.x)
      .map((b) => b.text.trim())
      .join(' '),
  );
}

const TOTAL_RE = /\btotal\b/i;
const NOT_A_TOTAL_RE = /\b(sub-?total|iva|i\.v\.a|base|cuota|impuesto)\b/i;
const SKIP_RE =
  /\b(sub-?total|iva|i\.v\.a|base\s+imp\w*|cuota|cambio|efectivo|entregad[oa]|tarjeta|visa|mastercard|amex|c\.?i\.?f|n\.?i\.?f|tel[éef.]*|telf|factura|fra\.?|ticket|mesa|camarer[oa]|atendid[oa]|fecha|hora|gracias|propina|pendiente|comensales|operaci[oó]n|autorizaci[oó]n|cobrado)\b/i;
/** A price as printed on receipts: always with two decimals. */
const PRICE_TOKEN_RE = /^-?\d{1,3}(?:[.\s]?\d{3})*[.,]\d{2}(?:€|eur)?$/i;
const LEADING_QTY_RE = /^(\d{1,2})\s*(?:x|uds?\.?|u\.?)?\s+(?=\D)/i;
const INLINE_QTY_RE = /(\d{1,2})\s*[x*]\s*(\d{1,4}[.,]\d{2})\b/i;

function trailingPrices(tokens: string[]): Cents[] {
  const prices: Cents[] = [];
  while (tokens.length > 0 && prices.length < 2) {
    let token = tokens[tokens.length - 1];
    if (token === '€' || /^eur$/i.test(token)) {
      tokens.pop();
      continue;
    }
    token = token.replace(/€$/, '');
    if (!PRICE_TOKEN_RE.test(token)) break;
    const cents = parseAmount(token);
    if (cents === null) break;
    prices.unshift(cents);
    tokens.pop();
  }
  return prices;
}

/** Parses the rows of a Spanish-style restaurant receipt into item lines and the printed total. */
export function parseReceipt(rows: readonly string[]): ParsedReceipt {
  const lines: ParsedLine[] = [];
  const totals: Cents[] = [];

  for (const source of rows) {
    const row = source.replace(/\s+/g, ' ').trim();
    if (!row) continue;

    const tokens = row.split(' ');
    const prices = trailingPrices(tokens);
    if (prices.length === 0) continue;
    const lineTotal = prices[prices.length - 1];

    if (TOTAL_RE.test(row) && !NOT_A_TOTAL_RE.test(row)) {
      totals.push(lineTotal);
      continue;
    }
    if (SKIP_RE.test(row)) continue;

    let text = tokens.join(' ');
    let quantity: number | null = null;
    let unitCents: Cents | null = prices.length === 2 ? prices[0] : null;

    const inline = text.match(INLINE_QTY_RE);
    if (inline) {
      quantity = Number(inline[1]);
      unitCents = parseAmount(inline[2]);
      text = text.replace(INLINE_QTY_RE, ' ');
    }
    // "CAÑA 2 x 1,20 2,40": the unit price was taken as a trailing price, leaving "2 x" behind.
    const dangling = text.match(/\s(\d{1,2})\s*[x*]$/i);
    if (dangling && quantity === null) {
      quantity = Number(dangling[1]);
      text = text.slice(0, dangling.index);
    }
    const leading = text.match(LEADING_QTY_RE);
    if (leading && quantity === null) {
      quantity = Number(leading[1]);
      text = text.slice(leading[0].length);
    }

    const description = text.replace(/\s+/g, ' ').trim();
    if ((description.match(/\p{L}/gu) ?? []).length < 2) continue;

    if (quantity === null && unitCents && unitCents > 0 && lineTotal % unitCents === 0) {
      quantity = lineTotal / unitCents;
    }
    lines.push({ description, quantity: quantity && quantity > 0 ? quantity : 1, unitCents, totalCents: lineTotal, source });
  }

  const linesTotalCents = lines.reduce((sum, l) => sum + l.totalCents, 0);
  const printedTotalCents = totals.length > 0 ? Math.max(...totals) : null;
  return {
    lines,
    printedTotalCents,
    linesTotalCents,
    mismatchCents: printedTotalCents === null ? null : printedTotalCents - linesTotalCents,
  };
}
