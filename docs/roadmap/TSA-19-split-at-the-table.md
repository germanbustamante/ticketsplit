# TSA-19: Split at the table by QR (app side)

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
| `TSA-22` | | Claims arrive live on the host's phone |

Decisions:

- The guest gets a link (QR or share sheet), not a code to type: the session code is 22 characters
  (128 bits), which is what keeps a table private, and a shorter one would weaken it.
- The table sees the bill as it was when it opened. Keeping it in step with later edits is `TSA-22`.
- The guest page never adds amounts up: what each person owes is the server's `view.split`
  (split-core on the server, ADR 0007 there), so every phone at the table shows the same cent.
- The app's routes live in the `(app)` group with the layout that opens SQLite; the guest page sits
  outside it, so a friend's browser never opens a database it doesn't need.
