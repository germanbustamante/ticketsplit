# TSA-23: Quality, release and visibility

`TSA-24` Maestro flows for the main path, `TSA-25` crash reports, `TSA-26` builds for testers
(TestFlight, Play internal testing and an APK on a GitHub Release; no store release, ADR 0008),
`TSA-27` measure the go-to-store metric (`ROADMAP.md`), `TSA-28` the blog post, the website and the CV.

| Ticket | Status |
| --- | --- |
| `TSA-29` The app in its own repository (ADR 0006) | ✅ Expo app at the root; the server in `ticketsplit-server` |
| `TSA-24` Maestro flows for the main path | ✅ `create-bill`, `split-a-bill`, `scan-a-receipt` (both platforms, locally) and `open-a-table` (with the server); CI runs `create-bill` and `split-a-bill` on an Android emulator against a release build (`E2E` workflow, not a required check yet). Not in CI yet: `scan-a-receipt`, because the photo picker of a cold CI emulator doesn't list the photo in time |
| `TSA-33` Wait for a development build's first screen | ✅ every flow opens the app through `.maestro/subflows/launch-app.yaml`, which waits up to 60 s for home: a development build fetches its bundle from Metro first (about 20 s on the emulator) |
| `TSA-25` Crash and error reports | ✅ PostHog error tracking: render errors (root `ErrorBoundary`), uncaught exceptions and unhandled rejections; off without a key. Source maps for release builds come with `TSA-26` |
| `TSA-27` Measure the go-to-store metric | instrumented: `session_created` (TSA-20); `guest_opened` and `guest_finished` typed, sent from the guest page (`TSA-21`). Open until there are real meals to count |

## `TSA-26`: builds for testers ([#17](https://github.com/germanbustamante/ticketsplit/issues/17))

The app does not go to the stores (ADR 0008): its builds reach testers through TestFlight and Play's
internal track, and anyone through an APK on a GitHub Release. Ready in the repository: the `eas.json`
profiles, ADR 0008, and a local release build that proves the app builds without an account:

```bash
npx expo prebuild --platform android
cd android && JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew assembleRelease
# android/app/build/outputs/apk/release/app-release.apk, signed with the debug keystore
```

That APK is for our own phones only: it is signed with the template's public debug key, so the
published one is EAS-signed (ADR 0008). Measured on 2026-12-10: `BUILD SUCCESSFUL` in 7 min 53 s on
a clean prebuild. The APK is 150 MB because it carries all four ABIs (24 to 38 MB of native code
each) and ML Kit's bundled text model (~40 MB). The JS bundle (`assets/index.android.bundle`,
4.2 MB) is embedded, so it runs without Metro. Play's App Bundle serves each phone only its own ABI.

What only Germán can do, in this order (the Apple Developer and Play Console accounts already exist,
from Fuelvo):

1. [ ] **Where the server and the guest page live.** A tester's build talks to a public server, not
   to a Mac on the LAN. Decide the hosting (ADR 0001 keeps Docker Compose until then) and the guest
   page's domain.
2. [ ] **Expo:** `npm i -g eas-cli && eas login`, then `eas init` in this repository. It writes
   `extra.eas.projectId` and `owner` to `app.json`; commit them under `TSA-26`.
3. [ ] **EAS environments:** `eas env:create --environment preview` and `--environment production`
   for `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WEB_URL`, with visibility plain text (they ship inside
   the app).
4. [ ] **Android:**
   - Create the app in the Play Console with package `com.germandebustamante.ticketsplit`.
   - Run `eas build -p android --profile production`. EAS generates and keeps the upload keystore.
   - Upload the first build to the internal track by hand in the Play Console.
   - After that, `eas submit -p android` does it (internal track, draft, as `eas.json` says). It
     needs a Google service account key, added with `eas credentials`.
5. [ ] **iOS:**
   - Run `eas build -p ios --profile production`. EAS creates the distribution certificate and
     profile with the owner's Apple ID.
   - Run `eas submit -p ios` to send it to TestFlight.
   - Put the App Store Connect app id that it asks for into `submit.production.ios.ascAppId`.
6. [ ] **The public APK:**
   - Tag `main` as `v1.0.0`, the same as `version` in `app.json`.
   - Run `eas build -p android --profile preview`.
   - Attach the APK to the `v1.0.0` GitHub Release.
