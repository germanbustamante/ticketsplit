# TicketSplit (working name)

Split the restaurant bill at the table: scan the receipt, the app reads it **on-device**, and each friend
claims their own items from their phone through a QR code, without installing anything.

Built with React Native (Expo SDK 58, New Architecture), TypeScript and Expo Router, with a custom
native module for receipt OCR (Kotlin + ML Kit, Swift + Vision).

## Repositories

| Repository | What |
|---|---|
| **`ticketsplit`** (this one) | The Expo app (iOS, Android, web), the product docs and the roadmap |
| [`ticketsplit-server`](https://github.com/germanbustamante/ticketsplit-server) | NestJS + PostgreSQL backend for shared table sessions, and the packages the app installs from it: the split (`@ticketsplit/split-core`) and the API contract (`@ticketsplit/contract`) (ADR 0006) |

| Path | What |
|---|---|
| `src/` | The app: routes in `src/app/`, screens, components, the design system in `src/theme/` |
| `src/domain/` | Pure TS: receipt parser, review rules, bill editing (unit tested) |
| `modules/receipt-ocr/` | Our Expo module: on-device receipt OCR (Kotlin + ML Kit, Swift + Vision) |
| `.maestro/` | End-to-end flows on the real app |
| `docs/market-research/` | Market study that chose this idea (data, script, report) |
| `docs/adr/` | Architecture decisions |
| `docs/roadmap/` | One file per Epic |

## Run

```bash
npm install
npm run ios        # or: npm run android / npm run web (a development build, see CLAUDE.md)
npm test
npm run lint && npm run typecheck
```

## Status

See [`docs/ROADMAP.md`](docs/ROADMAP.md): work is tracked as `TSA-N` / `TSB-N` tickets in GitHub Issues
(ADR 0002). Done: market validation and setup (`TSA-1`), the split on one phone (`TSA-7`), scanning
the receipt (`TSA-14`), and on the server, table sessions (`TSB-2`, `TSB-3`). Next: claims broadcast
live (`TSB-4`), then splitting at the table by QR (`TSA-19`).
