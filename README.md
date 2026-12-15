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
the receipt (`TSA-14`), splitting at the table by QR (`TSA-19`) and its server (`TSB-1`), and in
quality, end-to-end flows in CI (`TSA-24`) and crash reports (`TSA-25`). The app is not going to the
stores: its builds are for testers (ADR 0008).

## What's left

Everything the repository can do on its own is merged; each item below needs the owner first.

| Item | Needs | Where the steps are |
|---|---|---|
| Hosting for the server and the guest page | A decision: where `ticketsplit-server` and its Postgres run, and the guest page's domain. Until then the QR only works on the owner's Wi-Fi | ADR 0001; step 1 in [`TSA-23`](docs/roadmap/TSA-23-quality-and-release.md#tsa-26-builds-for-testers-17) |
| `TSA-26` Builds for testers ([#17](https://github.com/germanbustamante/ticketsplit/issues/17)) | The hosting above, then `eas login` and `eas init`, the URLs as EAS environment variables, and the TestFlight, Play internal and APK builds. `eas.json` and a local release build are ready | Steps 2–6 in [`TSA-23`](docs/roadmap/TSA-23-quality-and-release.md#tsa-26-builds-for-testers-17), ADR 0008 |
| `TSA-27` Measure the go-to-store metric ([#18](https://github.com/germanbustamante/ticketsplit/issues/18)) | A PostHog key (`EXPO_PUBLIC_POSTHOG_KEY`, see `.env.example`) in the tester builds, and 10+ real meals in two weeks. The events are already sent | The metric in [`docs/ROADMAP.md`](docs/ROADMAP.md); what is sent in [`docs/privacy.md`](docs/privacy.md) |
| `TSA-18` Real receipts ([#11](https://github.com/germanbustamante/ticketsplit/issues/11)) | 20+ photos of real Spanish receipts, personal data removed. `npm run receipts:report` then measures each one; every failure gets a parser fix | [`src/domain/__fixtures__/receipts/README.md`](src/domain/__fixtures__/receipts/README.md) |
| `TSA-28` Blog post, website and CV ([#19](https://github.com/germanbustamante/ticketsplit/issues/19)) | The owner's answers to the proposal, and screenshots from a tester build. Those repositories are only changed once the proposal is agreed | The proposal, kept outside this repository |

Small and optional, no owner needed: the guest page still downloads the app's database code
(`drizzle-orm` and `expo-sqlite`, about 45 KB gzipped) because the app's routes share it. Removing
it means restructuring how routes load, and was judged not worth it for now (`TSA-32` in
[`TSA-19`](docs/roadmap/TSA-19-split-at-the-table.md)).
