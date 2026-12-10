# Roadmap

Tracked as Jira-style tickets: an Epic per phase, a Story/Task per unit of work (ADR 0002). Tickets
are `TSA-N` for the app and the product, `TSB-N` for the backend. Status lives on the **TicketSplit**
GitHub Project board: one issue per open ticket, titled `TSA-N: …`, labelled `ticket`, its epic and one
priority. Mint the number here, then open the issue: `TSA-N` in this repository, `TSB-N` in
[`ticketsplit-server`](https://github.com/germanbustamante/ticketsplit-server) (ADR 0006).

| Label | Means |
|---|---|
| `P0` | Critical: blocks the next step or breaks something — other work waits |
| `P1` | High: needed for the current phase |
| `P2` | Medium: planned for the next phase |
| `P3` | Low: nice to have, when time allows |

**Next available ticket: TSA-32 · TSB-10**

**Decision (2026-12-10): no store release.** A second look at the market found the differentiator
already shipped (Splitwise Itemize, Snapatab and others; market research, section 6), so TicketSplit
is a public portfolio project whose builds go to testers (ADR 0008). The go-to-store metric
(market research, section 5) stays as the signal that would reopen the decision: in two weeks of
TestFlight / Play internal testing, 10+ real meals, at least 60 % of the guests who scan the QR
finish their part, and 3+ people who don't know the owner ask for it or use it again.

| Ticket | Epic | Status | Detail |
|---|---|---|---|
| `TSA-1` | Validation and setup | ✅ 2026-12-10 | [detail](roadmap/TSA-1-validation-and-setup.md) |
| `TSA-7` | The split on one phone (MVP) | ✅ 2026-12-10 | [detail](roadmap/TSA-7-the-split-on-one-phone.md) |
| `TSA-14` | Scan the receipt | ✅ 2026-12-10 in the app; `TSA-18` waits for real receipts | [detail](roadmap/TSA-14-scan-the-receipt.md) |
| `TSA-19` | Split at the table by QR (app side) | ✅ 2026-12-10 | [detail](roadmap/TSA-19-split-at-the-table.md) |
| `TSA-23` | Quality, release and visibility | open | [detail](roadmap/TSA-23-quality-and-release.md) |
| `TSB-1` | Shared table sessions (backend) | ✅ 2026-12-10 | [detail](https://github.com/germanbustamante/ticketsplit-server/blob/main/docs/roadmap/TSB-1-shared-table-sessions.md) |
