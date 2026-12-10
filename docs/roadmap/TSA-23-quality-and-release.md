# TSA-23: Quality, release and visibility

`TSA-24` Maestro flows for the main path, `TSA-25` crash reports, `TSA-26` EAS builds to TestFlight
and Play internal testing (and the `development` → `release/*` flow, ADR 0002), `TSA-27` measure the
go-to-store metric (`ROADMAP.md`), `TSA-28` the blog post, the website and the CV.

| Ticket | Status |
| --- | --- |
| `TSA-29` The app in its own repository (ADR 0006) | ✅ Expo app at the root; the server in `ticketsplit-server` |
| `TSA-24` Maestro flows for the main path | ✅ `create-bill`, `split-a-bill`, `scan-a-receipt` (both platforms, locally) and `open-a-table` (with the server); CI runs all but the `server` ones on an Android emulator (`E2E` workflow, not a required check yet) |
