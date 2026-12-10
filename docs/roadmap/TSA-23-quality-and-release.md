# TSA-23: Quality, release and visibility

`TSA-24` Maestro flows for the main path, `TSA-25` crash reports, `TSA-26` EAS builds to TestFlight
and Play internal testing (and the `development` → `release/*` flow, ADR 0002), `TSA-27` measure the
go-to-store metric (`ROADMAP.md`), `TSA-28` the blog post, the website and the CV.

| Ticket | Status |
| --- | --- |
| `TSA-29` The app in its own repository (ADR 0006) | ✅ Expo app at the root; the server in `ticketsplit-server` |
| `TSA-24` Maestro flows for the main path | ✅ `create-bill`, `split-a-bill`, `scan-a-receipt` (both platforms, locally) and `open-a-table` (with the server); CI runs `create-bill` and `split-a-bill` on an Android emulator against a release build (`E2E` workflow, not a required check yet). Not in CI yet: `scan-a-receipt`, because the photo picker of a cold CI emulator doesn't list the photo in time |
| `TSA-25` Crash and error reports | ✅ PostHog error tracking: render errors (root `ErrorBoundary`), uncaught exceptions and unhandled rejections; off without a key. Source maps for release builds come with `TSA-26` |
| `TSA-27` Measure the go-to-store metric | instrumented: `session_created` (TSA-20); `guest_opened` and `guest_finished` typed, sent from the guest page (`TSA-21`). Open until there are real meals to count |
