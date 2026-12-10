# ADR 0008: Release flow and store builds

- Status: accepted; the branch flow starts with the first store build
- Date: 2026-12-10
- Ticket: `TSA-26`
- Amends: ADR 0002 ("Before the stores")

## Context

The go-to-store test (`ROADMAP.md`) needs real builds on real phones: TestFlight and Play's
internal track. Until now every ticket lands on `main` and nothing ships, so `main` only has to
pass CI. Once builds go out, two things change: what is in testers' hands must be reproducible
from one commit, and a fix to it must not drag in half-finished work from the next ticket.

fuelvo-app solves the same with `development` → `release/X.Y.Z` → `main`. The builds themselves
need accounts that belong to the product owner (Expo, Apple Developer, Play Console), so this
ADR fixes the process and the configuration; creating the accounts and the first build is the product owner's job.

## Decision

1. **Branches** (from the first store build on):
   - `development` becomes the default branch. Ticket branches are cut from it and their pull
     requests are rebase-merged into it, exactly as on `main` today (ADR 0002).
   - `release/X.Y.Z` is cut from `development` when a version is frozen. It only takes fixes,
     each through a pull request with its ticket. Every store build of `X.Y.Z` comes from it.
   - `main` is what the stores have. A release branch reaches it through a pull request merged
     with a **merge commit** (so `main` and `development` share commits), then `main` is tagged
     `vX.Y.Z` and merged back into `development` the same way, carrying the release's fixes.
   - The rulesets for this are in `.github/rulesets/` (`development.json`,
     `release-branches.json`) and are applied, with `main-pull-requests` switched to merge
     commits, in the same step as the default branch changes.
2. **Versions.** `version` in `app.json` is the marketing version (`X.Y.Z`, the release branch's
   name). Build numbers (`buildNumber`, `versionCode`) are EAS's (`appVersionSource: remote`,
   `autoIncrement` on `production`): never in the repository, never repeated.
3. **Profiles** (`eas.json`):
   - `development`: development client, internal distribution, iOS simulator build.
   - `preview`: an installable release build for testers outside the stores (Android APK,
     iOS ad hoc).
   - `production`: store builds (Android App Bundle, iOS App Store), submitted to Play's
     `internal` track as a draft and to TestFlight.
   - Each profile reads its EAS environment (`development`, `preview`, `production`), where
     `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL` live. They are not secrets (they ship inside
     the app) but they differ per environment, so they are not hard-coded in `eas.json`.
4. **Signing.** Locally, `assembleRelease` signs with the debug keystore that prebuild generates:
   good to install and test, refused by Play. Store credentials (Android upload keystore with
   Play App Signing, iOS distribution certificate and profiles) are generated and kept by EAS;
   none ever enters the repository (`.gitignore` already refuses `*.jks`, `*.p8`, `*.p12`,
   `*.key`, `*.mobileprovision`).

## Consequences

- Testers' builds can always be rebuilt from `release/X.Y.Z`, and a fix ships without waiting
  for unfinished work on `development`.
- Two merges per release (into `main`, back into `development`) instead of one; worth it once
  there is something in the stores to protect, not before, which is why the flow starts then.
- Nothing in the repository needs an Expo, Apple or Google account until the first build; what
  the product owner has to do is listed in `docs/roadmap/TSA-23-quality-and-release.md`.
