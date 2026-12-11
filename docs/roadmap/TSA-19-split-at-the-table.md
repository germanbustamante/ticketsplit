# TSA-19: Split at the table by QR (app side) ✅

The differentiator from the market study: friends claim their own lines from their phones without
installing anything. `TSA-20` the host opens a table session and shows its QR, `TSA-21` the guest's
web page (Expo Router web), `TSA-22` the claims arrive live on the host's phone. Needs the backend
Epic `TSB-1`.

| Ticket | Status | What |
|---|---|---|
| `TSB-7` | ✅ 2026-12-10 | Server side the app needed first: `DELETE /sessions/:code` with the host token as `Authorization: Bearer`, and `session:closed` (`closed` or `expired`) to everyone at the table before the server hangs up. `@ticketsplit/contract` 1.2.0 |
| `TSA-20` | ✅ 2026-12-10 | "Compartir con la mesa" on the bill: opens a session with a snapshot of the bill and shows its QR and link, with "Enviar el enlace" (share sheet) and "Cerrar la mesa". The host token stays in SecureStore, so the table is still open after the app restarts; an expired one is forgotten. Disabled with a reason when the phone is offline, the server isn't configured or the bill can't be shared (no lines, too big) |
| `TSB-8` | ✅ 2026-12-10 | `CORS_ORIGINS`: the guest page's origin may call the REST API and Socket.IO; exact origins, no credentials |
| `TSA-21` | ✅ 2026-12-10 | The guest's web page at `/t/<code>`, from the same codebase (Expo Router web, a single-page app): take a seat the host listed or join under a name, tick your lines (or shares of a line of several) live over Socket.IO, see what you owe as the server splits it, tip included, and say you are done. The seat is kept per table in localStorage, so a reload keeps it; a closed or expired table says which. No account, no cookies. The live client (`useLiveTable`) is shared with `TSA-22` |
| `TSA-22` | ✅ 2026-12-10 | The host's phone joins the table with its host token and shows, live, who has joined and what each owes, tip included, as the server splits it, and what is still unticked. "Traer el reparto" brings the claims into the bill (guests who claimed become people; for the table's lines its shares win) and closes the table, then opens the assign screen to settle what nobody claimed. If closing fails, the claims are already in the bill and the table stays open |
| `TSB-9` | ✅ 2026-12-10 | `@ticketsplit/contract` and `split-core` 2.0.0 ship ES modules: a CommonJS `contract` made every consumer load zod twice |
| `TSA-31` | ✅ 2026-12-10 | A lighter guest page: the 2.0.0 packages, and PostHog loaded on demand in its own chunk. What a guest downloads before the page shows: 796 → 514 KB gzipped (3.41 → 2.16 MB raw) |
| `TSA-32` | ✅ 2026-12-11 | zod in English only: Metro sends zod's locale index (64 locales re-exported as a namespace, which no bundler can shake) to `metro/zod-locales.js`. 514 → 474 KB gzipped (2.16 → 1.86 MB raw), on the phone too |

Decisions:

- The guest gets a link (QR or share sheet), not a code to type: the session code is 22 characters
  (128 bits), which is what keeps a table private, and a shorter one would weaken it.
- The table sees the bill as it was when it opened, and is not kept in step with later edits: a
  guest would watch lines change under their finger. When the claims come back, the table's shares
  win for the lines it had; a line added later keeps its own, and a line removed stays removed.
- The host settles what nobody claimed on the assign screen, the one already made for that, not
  on a second claiming UI on the table screen.
- The guest page never adds amounts up: what each person owes is the server's `view.split`
  (split-core on the server, ADR 0007 there), so every phone at the table shows the same cent.
- The app's routes live in the `(app)` group with the layout that opens SQLite; the guest page sits
  outside it, so a friend's browser never opens a database it doesn't need.

## Verified end to end (2026-12-10)

Android emulator (Pixel 9, development build), the local server (`ticketsplit-server`, Docker
PostgreSQL) and two guests in Chrome (Playwright, 390×844):

1. On the phone: a new bill with Cerveza 7,50 € and Montadito 6,40 €, then "Abrir la mesa": QR,
   link and expiry shown; the host's live list connects.
2. In Chrome, Ana joins under her name and ticks both lines; Luis joins and ticks the montadito.
   Their pages show 10,70 € and 3,20 €; neither page logs an error.
3. On the phone, without touching it: "En la mesa" lists Ana 10,70 € and Luis 3,20 €, both joined.
4. "Traer el reparto", confirmed: the assign screen shows Ana and Luis on the bill with their
   lines; the summary says Ana 10,70 €, Luis 3,20 €, total 13,90 €. The session is gone from the
   database.
5. A closed table on a guest's page reads "La mesa se ha cerrado" with what they owed; an unknown
   code reads "Esta mesa ya no está abierta" (checked for `TSA-21`).

Maestro `open-a-table`, `create-bill` and `split-a-bill` pass on the same build.
