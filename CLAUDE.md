# CLAUDE.md

TicketSplit (working name): split the restaurant bill at the table. The receipt is read on-device by
our own Expo module, and friends claim their lines from their phones through a QR, without installing
anything. Why this product: `docs/market-research/market-research.md`. Status and next steps:
`docs/ROADMAP.md`.

## Layout

One repository, npm workspaces (ADR 0003): `npm install` at the root installs everything (one
`package-lock.json`, hoisted `node_modules`). Add an app dependency from `app/` with
`npx expo install <pkg>`; run a workspace's script with `npm run <script> -w @ticketsplit/<name>`.

- `packages/split-core/` (`@ticketsplit/split-core`): money in integer cents (`allocate` is
  cent-exact, `parseAmount`, `formatCents`), the bill and `computeSplit`, shared by the app and the
  server so both reach the same cent. Pure TS, no dependencies; Jest tests next to each file. The app
  (Metro, Jest, `tsc`) uses its source directly; Node uses its compiled `dist/` (`npm run build -w
  @ticketsplit/split-core`).
- `packages/contract/` (`@ticketsplit/contract`): the API contract (ADR 0005), zod schemas for
  every request and response between the app, the guest web page and the server, with `LIMITS`.
  Packaged like split-core; `npm run build:packages` at the root compiles every package for Node.
- `app/`: Expo SDK 58 (React Native 0.88, New Architecture), Expo Router, strict TypeScript. Its own
  `app/AGENTS.md` holds the Expo rules (versioned docs, `npx expo install`, no hand-edited `ios/` or
  `android/`).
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
- `server/` (`@ticketsplit/server`): NestJS 12 as ESM, only for shared table sessions (ADR 0001;
  how it is built: ADR 0004). Relative imports end in `.js`. Configuration comes only from the
  environment, validated by `src/config/env.ts` at boot (`.env` from `.env.example` for local runs).
  PostgreSQL via Drizzle: change `src/database/schema.ts`, then `npm run db:generate` writes the next
  migration in `drizzle/`; migrations are applied at boot; never edit a merged one. Vitest:
  `src/**/*.spec.ts` (unit) and `test/**/*.e2e-spec.ts` (the real app on PostgreSQL in
  Testcontainers; Docker needed). oxlint, type-aware.
  - `src/sessions/`: table sessions (`TSB-3`, ADR 0005): `POST /sessions`, `GET /sessions/:code`,
    `POST /sessions/:code/guests`; hourly purge of expired ones. Bodies are validated with the
    contract through `ZodValidationPipe`; time comes from the injected `Clock` (`CLOCK`), never
    `new Date()`. e2e tests start the app with `startApp()` (`test/support/`), which gives a
    `FakeClock` and can turn rate limits off.
- `docs/adr/`: decisions. `docs/roadmap/`: one file per Epic.

## Commands (from `app/`)

```bash
(cd .. && npm install)   # dependencies of every workspace, at the root
npm run lint && npm run typecheck && npm test   # what CI runs; all three before declaring done
npm run ios | npm run android | npm run web
npx expo-doctor
maestro test .maestro   # E2E flows; app open on the home screen of a simulator or emulator
(cd android && ./gradlew :receipt-ocr:testDebugUnitTest)   # Kotlin tests of the module
(cd modules/receipt-ocr && swift test)                    # Swift tests of the module (Vision)
npm run receipts:report   # the parser's accuracy over src/domain/__fixtures__/receipts
npm test -w packages   # the shared packages: split-core and contract (also: typecheck, build)
```

Server (from `server/`):

```bash
(cd .. && npm run build:packages) # the shared packages, compiled for Node; again after changing one
npm run db:up                     # PostgreSQL in Docker Compose, waits until it is healthy
cp .env.example .env              # once
npm run start:dev                 # http://localhost:3000/health
npm run lint && npm run typecheck && npm test && npm run test:e2e   # what CI runs
```

Tests by layer: Jest for `src/domain` and stores (unit), the repository on real SQLite through sql.js
(integration), screens with React Native Testing Library (`renderWithBill` in `src/test/`), and
Maestro flows in `app/.maestro/` for the real app (E2E; CI runs them from `TSA-24`). Tests must not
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
- After the first native build, JS-only work needs just `npx expo start --dev-client`; rebuild only
  when a native dependency or `app.json` changes.
- The dev launcher asks on Android for "nearby devices" (to find Metro on the LAN): not needed with
  `adb reverse`, deny it. Release builds don't carry it.
- `eas.json` holds the `development`, `preview` and `production` profiles for later (`TSA-26`); no
  Expo account is needed for local builds.

## Workflow (ADR 0002)

- Tickets: `TSA-N` (app and product) and `TSB-N` (backend). Mint the number in `docs/ROADMAP.md`
  ("Next available ticket"), then open the GitHub issue `TSA-N: Title` with labels `ticket`,
  `epic:TSA-M` and one of `P0`..`P3`, and add it to the **TicketSplit** Project board.
- Branch `TSA-N-kebab-title` from `main`. Commits `TSA-N: Type(Scope): Title`
  (`Feat`, `Fix`, `Refactor`, `Perf`, `Test`, `Docs`, `Build`, `Chore`); the title says what changes,
  in the imperative; the body says why, then bullets; `Closes #N` in the commit that finishes it.
- Pull request titled like the ticket; body: context, a bullet per change, how it was verified,
  `Closes #N`. Rebase-merged once the required checks (`App lint, types and tests`,
  `Packages types, tests and build`, `Server lint, types and tests`) are green. `main` never takes a direct
  push (rulesets in `.github/rulesets/`).
- **No AI attribution anywhere**: no `Co-Authored-By` trailers and no "Generated with" footers in
  commits, pull requests or issues.
- Dependabot pull requests carry no ticket: reword the subject with the ticket they land under.
