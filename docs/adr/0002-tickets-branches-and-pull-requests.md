# ADR 0002: `TSA-N` / `TSB-N` tickets, one branch and pull request each

- Status: accepted
- Date: 2026-12-10
- Ticket: `TSA-6`

## Context

fuelvo-app and fuelvo-backend track work as Jira-style tickets in GitHub Issues (their ADR 0012), with
one commit convention and a branch policy enforced by rulesets. TicketSplit is built by the same
one-person team, so it reads the same way. Unlike Fuelvo, the app and the backend share one repository.

## Decision

- **Ticket ids:** `TSA-N` for the app and the product (research, docs, release), `TSB-N` for the
  backend (`server/`). Each prefix has its own number sequence, handed out by `docs/ROADMAP.md`'s
  "Next available ticket" lines. Epics and their tickets share the sequence.
- **Each open ticket is a GitHub issue** titled `TSA-N: Title`, labelled `ticket`, its `epic:TSA-M`
  and one priority (`P0`..`P3`), on the **TicketSplit** Project board. Mint the number in
  `ROADMAP.md`, then open the issue, in the same step. `docs/roadmap/<EPIC>-*.md` holds each Epic's
  narrative; open items link to their issue instead of restating status.
- **Commits:** `TSA-N: Type(Scope): Title`, where Type is one of `Feat`, `Fix`, `Refactor`, `Perf`,
  `Test`, `Docs`, `Build`, `Chore`, and the Title says what changes for the user or the codebase, in
  the imperative, not how. The body says why, then a bullet per notable change, then
  `Closes #N` in the commit that finishes the ticket.
- **Branches:** `TSA-N-kebab-title`, cut from `main`, one per ticket (or per Epic when its tickets
  only make sense together).
- **Pull requests:** titled like the ticket, body = context, a bullet per change, how it was verified,
  `Closes #N`. Merged by **rebase** once `App lint, types and tests` is green; the branch is deleted on
  merge. Rulesets in `.github/rulesets/` enforce it.
- **Before the stores:** tester builds come from a tag `vX.Y.Z` on `main`, and the app is not
  going to the stores (ADR 0008). fuelvo-app's `development` → `release/X.Y.Z` → `main` flow is
  added only if that changes.

## Consequences

Both Fuelvo repositories and this one can be read the same way, and every change on `main` points to
the ticket that explains it. The initial history (`TSA-1`..`TSA-6`) was pushed to `main` before the
rulesets were applied; everything after goes through a pull request.
