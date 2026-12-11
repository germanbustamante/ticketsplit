# CLAUDE.md

TicketSplit (working name): split the restaurant bill at the table. The receipt is read on-device by
our own Expo module, and friends claim their lines from their phones through a QR, without installing
anything. Why this product, and why it stays a portfolio project (section 6):
`docs/market-research/market-research.md`. Status and next steps: `docs/ROADMAP.md`.

## Layout

Expo SDK 58 (React Native 0.88, New Architecture), Expo Router, strict TypeScript, at the root of
this repository. `AGENTS.md` holds the Expo rules (versioned docs, `npx expo install`, no hand-edited
`ios/` or `android/`). Add a dependency with `npx expo install <pkg>`.

The server and the shared packages live in `germanbustamante/ticketsplit-server` (ADR 0006). The app
installs `@ticketsplit/split-core` (money in integer cents, `allocate`, `parseAmount`, `formatCents`,
the bill and `computeSplit`, so the server reaches the same cent) and, from `TSA-20`,
`@ticketsplit/contract` (the API's zod schemas and `LIMITS`, ADR 0005 there) as release tarballs: the
URL in `package.json`, the integrity hash in `package-lock.json`. They ship ES modules (from 2.0.0),
so `jest.config.js` has Jest compile them like Expo's own packages. A change to either is a pull
request and a release over there, then `npm install <new tarball URL>` here; never copy their code.

- `src/domain/`: the app's pure TS, no React or Expo imports: bill editing, `parseReceipt` /
  `groupIntoRows`, the receipt review, the summary text. Every change here comes with tests next
  to the file. Money and the split come from `@ticketsplit/split-core`.
- `src/i18n/`: copy in `es.ts` (source, the launch market) and `en.ts`, typed to the same shape;
  `t.section.key`. No user-visible string literal in screens.
- `src/features/bill-editor/`: the bill being edited lives in a Zustand store shared by every
  screen of that bill (a ref-counted registry), written through to SQLite with a debounce and
  flushed when the last screen of the bill closes or the app goes to the background.
- `src/app/`: routes only. Screen bodies live in `src/screens/`, shared UI in `src/components/`.
  Routes are typed: after adding one, if `typecheck` says it doesn't exist, the generated
  `.expo/types/router.d.ts` is stale; delete it and start Metro again to regenerate it.
- `src/theme/`: the one source of design tokens (TSA-13). Colours come from `useColors()` (a hook:
  Android's dynamic colours are re-read when light/dark changes), text from `ThemedText variant=`;
  no hex, font size or spacing literal outside `src/theme/`. Before building a control, check
  whether `@expo/ui` has it (sheets, pickers, switches, grouped forms); native beats custom.
- `src/features/scan/`: the photo comes from the system camera or photo picker
  (`expo-image-picker`: native UI we don't maintain, no photos permission), then `/scan?uri=`
  reads it (`useReceiptReading`) and the user checks it against the printed TOTAL before it
  becomes a bill. The review's rules (draft lines, totals, title guess) are pure, in
  `src/domain/receipt-review.ts`.
- `src/features/table/`: the table session (`TSA-19`, server in `ticketsplit-server`). The bill
  becomes a `CreateSessionRequest` in `src/domain/table-request.ts` (validated with the server's own
  contract, `@ticketsplit/contract`); `createTableApi` talks REST with a timeout and typed errors;
  the host token is kept per bill in SecureStore (this device only). Screens get all of it
  through `useTableServices()`, so tests swap in fakes with `TableServicesProvider`.
  Where the server lives: `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL` (see `.env.example`); a
  development build without them uses Metro's host on ports 3000 (API) and 8081 (web).
  `live-table.ts` (`useLiveTable`) is the live connection to a table, for the guest page and the
  host's phone alike (the host connects with the host token and watches the claims, `TSA-22`): Socket.IO with the contract's events, the highest `version` wins, a refused
  or closed table stays so. `createHttp` (`http.ts`) is the REST client both sides share. "Traer el reparto" brings the
  table's claims into the bill (`applyTableClaims` in `src/domain/table-claims.ts`: for the lines
  the table had, its shares win; guests who claimed something become people) and closes it.
- `src/app/(app)/` is the app on the host's phone (its layout opens SQLite and the bill editors);
  `src/app/t/[code].tsx` is the guest page (`TSA-21`), opened from the QR in any browser, which
  must load neither. Its logic is in `src/features/guest/` (REST to take a seat, the seat kept in
  localStorage per table) and its UI in `src/screens/guest/`. What a guest owes always comes from
  the server's `view.split`: the page never adds amounts up. The web build is a single-page app
  (`"output": "single"`): `npx expo export -p web` writes `dist/`, which any static host serves
  with every path falling back to `index.html`. `metro.config.js` keeps zod to English
  (`metro/zod-locales.js`, `TSA-32`): its other 63 locales were a third of the guest page's
  shared chunk.
- `src/features/analytics/`: crash reports and the go-to-store metric's events, on PostHog
  (`TSA-25`, `TSA-27`). Code calls `analytics.track(event, properties)` with a typed event from
  `AnalyticsEvents`, or `analytics.captureError(error, source)`; never PostHog directly. A build
  without `EXPO_PUBLIC_POSTHOG_KEY` sends nothing and never loads PostHog's SDK; with one, the SDK
  arrives on demand (`posthog-client.ts`, only through `import()`), so on the web it is a chunk of
  its own the guest page never waits for (`TSA-31`). Properties are counts and kinds: never a name,
  an amount, a bill title or a table code (`docs/privacy.md` lists what leaves the phone; change
  it with the code). The root layout's `ErrorBoundary` reports a screen that fails to render.
- `src/domain/__fixtures__/receipts/`: the receipts the parser is measured on (real OCR output
  and what the paper says; its README says how to add one). A parser change must keep them all
  read right; a receipt it can't read yet carries `knownIssue`.
- `src/data/`: SQLite (expo-sqlite + Drizzle). `schema.ts` → `npm run db:generate` writes a new
  migration in `src/data/migrations/`; never edit one that has shipped. Screens reach data through
  `BillRepository` (`useBillRepository()`), never Drizzle directly. Repository tests run the real
  migrations on sql.js (`createTestDatabase()`).
- `modules/receipt-ocr/`: our Expo module that reads a receipt photo on the device
  (`recognize(uri)` → text lines with frames normalized 0..1, top-left origin, EXIF rotation
  applied). Android: ML Kit, bundled Latin model (`TSA-15`); iOS: Vision (`TSA-16`). Import it as
  `@modules/receipt-ocr`. Fixture photos and their generator live in its `fixtures/`. In a
  development build, `ticketsplit:///dev/ocr?uri=file:///…` runs it on an image already on the
  device and shows what the parser makes of it. The iOS side keeps its Vision + ImageIO code in
  `ios/Core/`, free of Expo, so the module's `Package.swift` runs it with `swift test` on a Mac.
- `docs/adr/`: decisions. `docs/roadmap/`: one file per Epic.

## Commands

```bash
npm install
npm run lint && npm run typecheck && npm test   # what CI runs; all three before declaring done
npm run ios | npm run android | npm run web
npx expo-doctor
maestro test .maestro   # E2E flows; each launches the app (a dev build reopens its last bundle)
maestro test --exclude-tags server .maestro   # the same, without a local server
(cd android && ./gradlew :receipt-ocr:testDebugUnitTest)   # Kotlin tests of the module
(cd modules/receipt-ocr && swift test)                    # Swift tests of the module (Vision)
npm run receipts:report   # the parser's accuracy over src/domain/__fixtures__/receipts
```

Tests by layer: Jest for `src/domain` and stores (unit), the repository on real SQLite through sql.js
(integration), screens with React Native Testing Library (`renderWithBill` in `src/test/`), and
Maestro flows in `.maestro/` for the real app (E2E; the `E2E` workflow runs them on an Android
emulator against a release build, without the `server` and `scan` ones). A file a flow needs (a photo) goes
in `.maestro/media/`: Maestro refuses a folder run that reaches outside it. Steps several flows share
(opening the app and waiting for home) go in `.maestro/subflows/`, which a folder run skips. Tests must not
depend on the machine's locale: match amounts with `/13[,.]90/`.

## Running on devices (development builds, TSA-8)

Expo Go can't load our own native module, so the app runs as a development build (`expo-dev-client`).
`ios/` and `android/` are generated by prebuild and never committed (Continuous Native Generation):
change native config through `app.json` or a config plugin, then rebuild.

- **iOS**: needs CocoaPods (`brew install cocoapods`). With more than one simulator booted, name it:
  `npx expo run:ios --device "iPhone 17 Pro"`.
- **Android**: Gradle needs a JDK the Android Gradle Plugin supports; use Android Studio's:
  `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`, then
  `npx expo run:android`. The emulator reaches Metro with `adb reverse tcp:8081 tcp:8081`.
- **The table flows** (`tags: [server]`, such as `open-a-table.yaml`) need `ticketsplit-server`
  running (its README: `npm run build:packages`, then `npm run db:up` and `npm run start:dev` in
  `server/`). The emulator reaches it with `adb reverse tcp:3000 tcp:3000`; the iOS simulator
  shares the Mac's network. The app finds the server on Metro's host, so open the development
  build on `http://localhost:8081`, not the Mac's LAN address: a new Wi-Fi changes that address and
  the table then times out.
- **The guest page** in development: `npm run web`, then `http://localhost:8081/t/<code>` (the code
  is the end of the table's link). The browser only reaches the server if the server's
  `CORS_ORIGINS` (`TSB-8`) includes the page's origin: `http://localhost:8081` is in its
  `.env.example`; to open the page from a real phone, add the Mac's LAN origin
  (`http://192.168.x.y:8081`) too.
- After the first native build, JS-only work needs just `npx expo start --dev-client`; rebuild only
  when a native dependency or `app.json` changes.
- The dev launcher asks on Android for "nearby devices" (to find Metro on the LAN): not needed with
  `adb reverse`, deny it. Release builds don't carry it.
- `eas.json` holds the `development`, `preview` and `production` profiles (`TSA-26`, ADR 0008); no
  Expo account is needed for local builds. A release build without EAS: `npx expo prebuild
  --platform android`, then `./gradlew assembleRelease` in `android/` (signed with the debug
  keystore: installs anywhere, Play refuses it). Store signing, build numbers and the
  `EXPO_PUBLIC_*` URLs per environment are EAS's; nothing of them goes in the repository.
- Tester builds (ADR 0008): TestFlight, Play's internal track and an EAS-signed APK on a GitHub
  Release; never a store's production track. Each comes from a tag `vX.Y.Z` on `main`, the same
  as `version` in `app.json`.

## Workflow (ADR 0002)

- Tickets: `TSA-N` (app and product) and `TSB-N` (backend, its issues in `ticketsplit-server`). Mint
  the number in `docs/ROADMAP.md` ("Next available ticket"), then open the GitHub issue `TSA-N: Title` with labels `ticket`,
  `epic:TSA-M` and one of `P0`..`P3`, and add it to the **TicketSplit** Project board.
- Branch `TSA-N-kebab-title` from `main`. Commits `TSA-N: Type(Scope): Title`
  (`Feat`, `Fix`, `Refactor`, `Perf`, `Test`, `Docs`, `Build`, `Chore`); the title says what changes,
  in the imperative; the body says why, then bullets; `Closes #N` in the commit that finishes it.
- Pull request titled like the ticket; body: context, a bullet per change, how it was verified,
  `Closes #N`. Rebase-merged once the required check (`App lint, types and tests`) is green. `main`
  never takes a direct push (rulesets in `.github/rulesets/`).
- **No AI attribution anywhere**: no `Co-Authored-By` trailers and no "Generated with" footers in
  commits, pull requests or issues.
- Dependabot pull requests carry no ticket: reword the subject with the ticket they land under.
