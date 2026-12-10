# TicketSplit (working name)

Split the restaurant bill at the table: scan the receipt, the app reads it **on-device**, and each friend
claims their own items from their phone through a QR code, without installing anything.

Built with React Native (Expo SDK 58, New Architecture), TypeScript and Expo Router, with a custom
native module for receipt OCR (Kotlin + ML Kit, Swift + Vision).

## Repository

| Path | What |
|---|---|
| `app/` | Expo app (iOS, Android, web) |
| `app/modules/receipt-ocr/` | Our Expo module: on-device receipt OCR (Kotlin + ML Kit, Swift + Vision) |
| `app/src/domain/` | Pure TS: receipt parser, review rules, bill editing (unit tested) |
| `packages/split-core/` | Money in integer cents and the split, shared by the app and the server (ADR 0003) |
| `packages/contract/` | The API contract: zod schemas shared by the app, the web page and the server (ADR 0005) |
| `server/` | NestJS + PostgreSQL backend for shared table sessions (ADR 0001, ADR 0004) |
| `docs/market-research/` | Market study that chose this idea (data, script, report) |
| `docs/adr/` | Architecture decisions |
| `docs/roadmap/` | One file per Epic |

## Run

npm workspaces (ADR 0003): install once at the root.

```bash
npm install
cd app
npm run ios        # or: npm run android / npm run web (a development build, see CLAUDE.md)
npm test
npm run lint && npm run typecheck
```

The server (shared table sessions) needs Docker for its PostgreSQL:

```bash
npm run build:packages
cd server
npm run db:up && cp .env.example .env
npm run start:dev   # http://localhost:3000/health
```

## Status

See [`docs/ROADMAP.md`](docs/ROADMAP.md): work is tracked as `TSA-N` / `TSB-N` tickets in GitHub Issues
(ADR 0002). Done: market validation and setup (`TSA-1`), the split on one phone (`TSA-7`), scanning
the receipt (`TSA-14`). Next: shared table sessions on the server (`TSB-1`).
