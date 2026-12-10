# TSA-23: Quality, release and visibility

`TSA-24` Maestro flows for the main path, `TSA-25` crash reports, `TSA-26` EAS builds to TestFlight
and Play internal testing (and the `development` → `release/*` flow, ADR 0002), `TSA-27` measure the
go-to-store metric (`ROADMAP.md`), `TSA-28` the blog post, the website and the CV.

| Ticket | Status |
| --- | --- |
| `TSA-29` The app in its own repository (ADR 0006) | ✅ Expo app at the root; the server in `ticketsplit-server` |
| `TSA-25` Crash and error reports | ✅ PostHog error tracking: render errors (root `ErrorBoundary`), uncaught exceptions and unhandled rejections; off without a key. Source maps for release builds come with `TSA-26` |
| `TSA-27` Measure the go-to-store metric | instrumented: `session_created` (TSA-20); `guest_opened` and `guest_finished` typed, sent from the guest page (`TSA-21`). Open until there are real meals to count |

## `TSA-26`: store builds ([#17](https://github.com/germanbustamante/ticketsplit/issues/17))

Ready in the repository: the `eas.json` profiles, the release flow (ADR 0008, rulesets drafted in
`.github/rulesets/`) and a local release build that proves the app builds without an account:

```bash
npx expo prebuild --platform android
cd android && JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew assembleRelease
# android/app/build/outputs/apk/release/app-release.apk, signed with the debug keystore
```

That APK installs on any Android phone but Play refuses it: store signing is EAS's (ADR 0008).
Measured on 2026-12-10: `BUILD SUCCESSFUL` in 7 min 53 s on a clean prebuild; the APK is 150 MB
because it carries all four ABIs (24 to 38 MB of native code each) and ML Kit's bundled text model
(~40 MB); the JS bundle (`assets/index.android.bundle`, 4.2 MB) is embedded, so it runs without
Metro. The store build is an App Bundle, from which Play serves each phone only its own ABI.

What only Germán can do, in this order:

1. [ ] **Where the server and the guest page live.** A store build talks to a public server, not to
   a Mac on the LAN: decide the hosting (ADR 0001 keeps Docker Compose until the metric is met;
   testers outside home need it reachable) and the guest page's domain.
2. [ ] **Expo:** `npm i -g eas-cli && eas login`, then `eas init` in this repository (writes
   `extra.eas.projectId` and `owner` to `app.json`; commit it under `TSA-26`).
3. [ ] **EAS environments:** `eas env:create --environment preview` and `--environment production`
   for `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL` (visibility: plain text; they ship inside the
   app).
4. [ ] **Android:** a Play Console account (one-time fee), the app created with package
   `com.germandebustamante.ticketsplit`, then `eas build -p android --profile production`: EAS
   generates and keeps the upload keystore. The first upload to the internal track is manual in
   the Play Console; after that, a Google service account key added with `eas credentials` lets
   `eas submit -p android` do it (internal track, draft, as `eas.json` says).
5. [ ] **iOS:** the Apple Developer Program (yearly fee), then `eas build -p ios --profile production`
   (EAS creates the distribution certificate and profile with the owner's Apple ID) and
   `eas submit -p ios` to TestFlight. The App Store Connect app id it asks for goes into
   `submit.production.ios.ascAppId`.
6. [ ] **Release flow:** with the first build, cut `release/1.0.0` and apply the rulesets as
   `.github/rulesets/README.md` says.
