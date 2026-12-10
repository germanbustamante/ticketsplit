# TSA-1: Validation and setup ✅

Done on 2026-12-10, pushed to `main` before the rulesets (ADR 0002).

| Ticket | What |
|---|---|
| `TSA-2` | Market study of seven ideas in six countries; "split the bill at the table" chosen (`docs/market-research/`) |
| `TSA-3` | Expo SDK 58 app with Expo Router, strict TypeScript, ESLint, Jest and CI |
| `TSA-4` | Pure TS core: cent-exact split with shared lines and tip; Spanish receipt parser checked against the printed total |
| `TSA-5` | ADR 0001: a backend only for the shared table session |
| `TSA-6` | ADR 0002: tickets, branches, pull requests and rulesets |

## Verified end to end

`npm run lint`, `npm run typecheck`, `npm test` (32 tests) and `npx expo-doctor` (20/20) pass; the
iOS JS bundle exports. Not yet run on a simulator: that is `TSA-8`.
