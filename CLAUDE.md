# CLAUDE.md

TicketSplit (working name): split the restaurant bill at the table. The receipt is read on-device by
our own Expo module, and friends claim their lines from their phones through a QR, without installing
anything. Why this product: `docs/market-research/market-research.md`. Status and next steps:
`docs/ROADMAP.md`.

## Layout

- `app/`: Expo SDK 58 (React Native 0.88, New Architecture), Expo Router, strict TypeScript. Its own
  `app/AGENTS.md` holds the Expo rules (versioned docs, `npx expo install`, no hand-edited `ios/` or
  `android/`).
  - `src/domain/`: pure TS, no React or Expo imports: money in integer cents (`allocate` is
    cent-exact), `computeSplit`, `parseReceipt` / `groupIntoRows`. Every change here comes with tests
    next to the file.
  - `src/app/`: routes only. Screen bodies live in `src/screens/`, shared UI in `src/components/`.
  - `modules/` *(TSA-15)*: the `receipt-ocr` Expo module (Kotlin + ML Kit, Swift + Vision).
- `server/` *(TSB-2)*: NestJS backend, only for shared table sessions (ADR 0001).
- `docs/adr/`: decisions. `docs/roadmap/`: one file per Epic.

## Commands (from `app/`)

```bash
npm run lint && npm run typecheck && npm test   # what CI runs; all three before declaring done
npm run ios | npm run android | npm run web
npx expo-doctor
```

## Workflow (ADR 0002)

- Tickets: `TSA-N` (app and product) and `TSB-N` (backend). Mint the number in `docs/ROADMAP.md`
  ("Next available ticket"), then open the GitHub issue `TSA-N: Title` with labels `ticket`,
  `epic:TSA-M` and one of `P0`..`P3`, and add it to the **TicketSplit** Project board.
- Branch `TSA-N-kebab-title` from `main`. Commits `TSA-N: Type(Scope): Title`
  (`Feat`, `Fix`, `Refactor`, `Perf`, `Test`, `Docs`, `Build`, `Chore`); the title says what changes,
  in the imperative; the body says why, then bullets; `Closes #N` in the commit that finishes it.
- Pull request titled like the ticket; body: context, a bullet per change, how it was verified,
  `Closes #N`. Rebase-merged once `App lint, types and tests` is green. `main` never takes a direct
  push (rulesets in `.github/rulesets/`).
- **No AI attribution anywhere**: no `Co-Authored-By` trailers and no "Generated with" footers in
  commits, pull requests or issues.
- Dependabot pull requests carry no ticket: reword the subject with the ticket they land under.
