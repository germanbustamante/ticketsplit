# TicketSplit (working name)

Split the restaurant bill at the table: scan the receipt, the app reads it **on-device**, and each friend
claims their own items from their phone through a QR code, without installing anything.

Built with React Native (Expo SDK 58, New Architecture), TypeScript and Expo Router, with a custom
native module for receipt OCR (Kotlin + ML Kit, Swift + Vision).

## Repository

| Path | What |
|---|---|
| `app/` | Expo app (iOS, Android, web) |
| `app/src/domain/` | Pure TS core: money, split calculation, receipt parser (unit tested) |
| `server/` | *(later)* NestJS backend for shared sessions, see ADR 0001 |
| `docs/market-research/` | Market study that chose this idea (data, script, report) |
| `docs/adr/` | Architecture decisions |
| `docs/roadmap/` | One file per Epic |

## Run

```bash
cd app
npm install
npm run ios        # or: npm run android / npm run web
npm test
npm run lint && npm run typecheck
```

## Status

See [`docs/ROADMAP.md`](docs/ROADMAP.md): work is tracked as `TSA-N` / `TSB-N` tickets in GitHub Issues
(ADR 0002). Done: market validation and setup (`TSA-1`). Next: the split on one phone (`TSA-7`).
