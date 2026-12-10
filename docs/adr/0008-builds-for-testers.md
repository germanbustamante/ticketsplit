# ADR 0008: Builds for testers, not a store release

- Status: accepted
- Date: 2026-12-10
- Ticket: `TSA-26`
- Amends: ADR 0002 ("Before the stores")

## Context

On 2026-12-10 the product owner decided not to publish TicketSplit in the App Store or on Google
Play. A competitor review that day found the product's main idea already shipped: friends claim
their lines from a QR without installing anything. Splitwise added it in October 2026, Snapatab
offers it in Spanish, and Revolut splits a receipt by item (`docs/market-research/`). So
TicketSplit is a portfolio project. Its builds go to testers, and its code stays public.

Real phones still need real builds: the release build is what testers judge, and what a reviewer
of the portfolio can install. The Expo, Apple Developer and Play Console accounts belong to the
product owner, who already has them for Fuelvo. So this ADR fixes the process and the
configuration. The product owner makes the builds.

## Decision

1. **Channels:**
   - **iOS: TestFlight.** Internal testers need no review. External testers need Beta App Review
     once per version. A build expires after 90 days.
   - **Android: Play's internal testing track**, on the existing Play Console account. It has no
     review and takes up to 100 testers. Firebase App Distribution works too, if a tester has no
     Google account to add.
   - **Anyone: the APK on a GitHub Release.** It is the one build a portfolio reader can install
     without an invitation.
   - No build is ever promoted to a store's production track.
2. **Branches.** Everything stays on `main`, as ADR 0002 says. A tester build comes from a tag
   `vX.Y.Z` on `main`, so it can always be rebuilt from that one commit. fuelvo-app's flow
   (`development` → `release/X.Y.Z` → `main`) protects what is live in a store from unfinished
   work. Nothing here is in a store, so the flow would cost two merges a release and protect
   nothing. It is adopted only if the app ever goes to the stores, in its own ticket.
3. **Versions.** `version` in `app.json` is the marketing version `X.Y.Z`, the same as the tag.
   EAS owns the build numbers (`buildNumber`, `versionCode`), with `appVersionSource: remote` and
   `autoIncrement` on `production`. They are never in the repository, and never repeated.
4. **Profiles** (`eas.json`):
   - `development`: the development client, with internal distribution and an iOS simulator
     build.
   - `preview`: an installable release build outside the stores: an Android APK and an iOS ad hoc
     build. The GitHub Release's APK comes from here.
   - `production`: store binaries (an Android App Bundle and an iOS App Store build). They are
     uploaded only to TestFlight and to Play's `internal` track, as a draft.
   - Each profile reads its own EAS environment (`development`, `preview` or `production`). That
     is where `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL` live. They are not secrets, because
     they ship inside the app, but they differ per environment, so `eas.json` does not hard-code
     them.
5. **Signing:**
   - Locally, `assembleRelease` signs with the debug keystore that prebuild generates. That APK is
     good on our own phones only. The React Native template's debug key is public, so anyone
     could sign an "update" with it: the APK published on GitHub is always EAS-signed (`preview`).
   - EAS generates and keeps every other credential: the Android upload keystore (used with Play
     App Signing), and the iOS distribution certificate and profiles.
   - No credential ever enters the repository. `.gitignore` already refuses `*.jks`, `*.p8`,
     `*.p12`, `*.key` and `*.mobileprovision`.

## Consequences

- Each tester build traces back to a tag on `main`, and there is still one merge per ticket.
- The local release build proves that the app builds without any account. The real builds wait
  only for the product owner's accounts and the hosting decision, as listed in
  `docs/roadmap/TSA-23-quality-and-release.md`.
- Going to the stores later is a new ticket. That ticket adds fuelvo-app's release flow and its
  rulesets, and promotes a build out of the internal track. Nothing here has to be undone.
