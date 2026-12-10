# TSA-7: The split on one phone (MVP) ✅

Done on 2026-12-10. Everything works offline on the host's phone; no backend.

| Ticket | What |
|---|---|
| `TSA-8` | Development builds on the iPhone 17 Pro simulator and the Pixel 9 emulator (`expo-dev-client`, Continuous Native Generation, `eas.json` profiles kept for `TSA-26`) |
| `TSA-13` | Design tokens in `src/theme/` (semantic and Android dynamic colours, spacing, type, radius), `ThemedText`, `Button`, `Avatar`, grouped list rows; Spanish and English copy in `src/i18n/` |
| `TSA-12` | Bills kept on the phone: expo-sqlite + Drizzle with generated migrations, `BillRepository` tested on the real migrations through sql.js |
| `TSA-9` | Bill history on the home screen; a bill by hand with people and lines, amounts parsed in the locale's format; a per-bill Zustand store written through to SQLite with a debounce |
| `TSA-10` | Assign each line to a person, several people or everyone, with what is still unassigned always in sight |
| `TSA-11` | Tip (0, 5, 10 % or an amount) split by what each person had; who owes what, a copy button per person for Bizum and a share sheet summary |

## Verified end to end

- `npm run lint`, `npm run typecheck`, `npm test` (90 tests: domain, store, repository on SQLite and
  every screen with React Native Testing Library) and `npx expo-doctor` (20/20) pass, and CI runs the
  first three on every pull request.
- Maestro flows `create-bill.yaml` and `split-a-bill.yaml` pass from the home screen on both the
  iPhone 17 Pro simulator (iOS 26.5, English) and the Pixel 9 emulator (Android, Spanish). The second
  one creates a bill with Ana and Luis and two lines (13,90 €), gives one line to Ana and shares the
  other, picks a 10 % tip and checks Ana 11,77 €, Luis 3,52 €, total 15,29 €.
- The bill survives a restart of the app (SQLite), and the copy button puts `11,77` on the
  clipboard. Both were checked by hand.
