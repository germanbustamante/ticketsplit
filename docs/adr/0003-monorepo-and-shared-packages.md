# ADR 0003: One repository, npm workspaces, shared code in packages

- Status: superseded by ADR 0006
- Date: 2026-12-10

## Context

The server (`TSB-2`..`TSB-4`) recomputes the split when guests claim lines, and must reach the
cent-exact result the host's phone shows: the same `computeSplit`, `allocate` and tip rules
(`TSB-5`). Copying `app/src/domain` into the server would let the two drift, and a drift here is
money: a guest asked for 3,52 € on one screen and 3,53 € on another.

## Decision

1. **npm workspaces** at the repository root: `app`, `server`, `packages/*`. One lockfile
   (`package-lock.json` at the root), one `npm ci`. npm because the app already uses it and Expo
   supports its workspaces with no Metro configuration (SDK 52+ detects the monorepo).
2. **`packages/split-core`** (`@ticketsplit/split-core`): money in integer cents and the split,
   moved from `app/src/domain` with their tests. Pure TypeScript, no runtime dependencies, no React,
   no Expo, no Node APIs.
3. **Source for bundlers, compiled for Node.** The package exports its TypeScript source to the
   app (Metro and Jest compile it like the app's own code, so editing it reloads the app with no
   build step) and its compiled `dist/` to Node (`default` condition). The server builds it through
   a TypeScript project reference (`tsc -b`), which also type-checks the server against the
   package's declarations.
4. The contract between the app and the server (session payloads, claim events) will be **zod
   schemas in a package** next to it, written with `TSB-3`, so both sides validate the same shapes.
5. One TypeScript version for the repository (the one the Expo SDK pins); a package that needs
   another waits for the SDK upgrade.

## Consequences

- Dependencies are hoisted to the root `node_modules`; Expo autolinking and Metro resolve from
  there. Native projects are still generated (`app/ios`, `app/android` are not committed).
- CI installs once at the root; each job runs its workspace's scripts (`npm run <script> -w @ticketsplit/app`).
- Dependabot watches the root manifest.
- Rejected: **a copy** in the server (drift, two test suites for the same rules); **publishing**
  the package (versioning overhead for code with one owner and two consumers); **pnpm or Yarn**
  (a second package manager to learn and to configure for React Native's flat `node_modules`
  expectations, for no gain at this size); **Nx or Turborepo** (task caching for three workspaces
  is not worth a build tool).
