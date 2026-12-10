# TSA-14: Scan the receipt ✅ (real receipts pending)

Done in the app on 2026-12-10: a photo of the receipt becomes a bill, read on the phone; the photo
never leaves it. What remains is data, not code: `TSA-18` stays open until the test set holds 20+
real Spanish receipts (Germán's photos), measured by the harness that is already in place.

| Ticket | What |
|---|---|
| `TSA-15` | Our Expo module `app/modules/receipt-ocr`, Android side: ML Kit Text Recognition with the bundled Latin model, Kotlin coroutines, the photo decoded upright (EXIF) and capped at 2048 px; text lines with frames normalized 0..1, top-left origin. Kotlin unit tests in CI |
| `TSA-16` | iOS side: Vision `VNRecognizeTextRequest` (`.accurate`, es-ES + en-US), ImageIO with the EXIF orientation applied; same contract and error codes. The Vision code is plain Swift, tested with `swift test` on macOS in CI |
| `TSA-17` | Home: scan with the system camera or pick from the photo library (`expo-image-picker`), or enter by hand. Review screen: every line read, editable, under the photo and above the receipt row it came from, with the lines' sum against the printed TOTAL; "Crear la cuenta" turns it into a bill named after the restaurant |
| `TSA-18` | The parser measured per receipt (lines found with the right quantity and amount, TOTAL read) over `src/domain/__fixtures__/receipts`: 11 synthetic receipts read by Vision (layouts: quantity first, unit price column, "3 x 1,20", tax breakdown, euro sign, thousands, 58 mm printer, wrapped names, photos tilted 3°, 5° and 8°). The tilted photos found a parser bug, now fixed: `groupIntoRows` takes the photo's tilt out first. Capture tools for real receipts: `swift run receipt-fixtures capture` (Mac) and *Copy as fixture* in the dev OCR probe (phone). **Open:** 20+ real receipts |

## Verified end to end

- Both engines read the fixture photo `bar-la-esquina.jpg` (upright and EXIF-rotated) on the
  devices: 5 lines and the TOTAL, 28,80 €, mismatch 0,00 €. ML Kit misreads two names ("TINT0",
  "BACALA") but no amount; the review is where the user fixes those.
- Maestro `scan-a-receipt.yaml` passes on the iPhone 17 Pro simulator (Vision) and the Pixel 9
  emulator (ML Kit): the photo from the library, the review says "Faltan 3,00 €" after a line is
  removed and "Cuadra con el ticket" once it is added back, and the bill "Bar La Esquina" (28,80 €)
  opens and is in the history. `create-bill.yaml` and `split-a-bill.yaml` still pass on both.
- `npm test` (Jest: domain, accuracy harness over every fixture, review screen on SQLite), Kotlin
  unit tests and `swift test` run in CI.
- Not checked on a physical device: taking the photo with the camera (the simulators' cameras don't
  capture). The permission prompt and its Spanish copy were checked on iOS.
