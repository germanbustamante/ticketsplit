# Receipt fixtures

The parser (`groupIntoRows` + `parseReceipt`) is measured against every receipt here by
`receipt-fixtures.test.ts`. Each file is real OCR output (`ocr`), what the paper says
(`expected`), and where it comes from. `npm run receipts:report` prints the accuracy table.

| field | |
|---|---|
| `source` | `real` (a photo of a real receipt) or `synthetic` (rendered from `render`) |
| `engine` | `vision` (iOS) or `mlkit` (Android): the two read the same photo differently |
| `note` | the kind of place, city, printer: whatever explains the layout |
| `expected` | written by a person from the paper: every item line (`quantity`, `totalCents`, `description` as printed) and the printed TOTAL (`printedTotalCents`, `null` if it has none) |
| `ocr` | the text lines the engine read, frames normalized 0..1, top-left origin |
| `knownIssue` | optional: why the parser can't read it yet. It then runs as a failing test, so the fix is noticed |

Lines are matched on quantity and amount; descriptions are not scored (OCR noise in a name is the
user's to fix in the review and changes no one's share).

## Adding a real receipt

Remove personal data first: card digits, names, tax ids of people, phone numbers. Delete those
entries from `ocr`, or blank their `text`.

- **From the phone** (a development build): open `ticketsplit:///dev/ocr`, *Pick a photo*, then
  *Copy as fixture*. It copies the engine's OCR and the parser's reading as a draft of `expected`:
  correct it against the paper, then save it here as `real-<place>-<n>.json`.
- **From photos on a Mac** (Vision): from `app/modules/receipt-ocr`,
  `swift run receipt-fixtures capture <photo.jpg> ../../src/domain/__fixtures__/receipts/real-<place>-<n>.json`,
  then fill in `expected`.

A receipt the parser gets wrong is the point: commit it with `knownIssue`, or with the parser fix.

## Synthetic receipts

`synthetic-*.json` are invented receipts (no real place or price) covering layouts the parser must
handle. Their `render` rows are drawn as a photo and read by Vision:
`swift run receipt-fixtures synthesize ../../src/domain/__fixtures__/receipts/synthetic-*.json`
(from `app/modules/receipt-ocr`). Re-running it refreshes `ocr`; `expected` is never touched.
