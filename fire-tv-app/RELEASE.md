# Fire OS release setup and acceptance

Prepared 30 November 2026. This is a build/test runbook, not evidence of an Appstore submission or approval.
The app remains `com.rookiequest.jambaloop.tv`. Source version **1.5 / code 6** (13 December 2026) adds the
native launch screen (the logo on navy while the page engine starts and the server wakes) to 1.4 / code 5, which
included the existing recovery and artwork changes plus the release build configuration and Back handling for
web dialogs. Since 16 December 2026 the 1.5 debug test build is served at `/tv-test.apk`; `/tv.apk` is still
1.1, there is no signed release build, and 1.5 has not been tried on a device.

## What is ready and what is still required

| Item | State |
|---|---|
| Debug and unsigned builds | Automated workflow, with identity/alignment/signature classification and reports |
| Signed release route | Manual workflow implemented; blocked until the owner supplies permanent signing configuration |
| Production address | Build-time HTTPS origin; currently defaults to the existing Render address |
| Public download | Existing 1.1/code 2 debug-signed `/tv.apk`; deliberately unchanged |
| Physical acceptance | Required on the selected Fire OS devices; not established by source or CI checks |
| Amazon developer account, identity and app record | Owner-controlled; not created by this change |
| Privacy/content/listing approval | Separate release gates; an APK build does not establish these |
| Vega support | Separate implementation and VPKG required; not included in this Android build |

## 1. Keep a permanent release key under the owner's control

If an appropriate permanent release keystore already exists, use it. Do not create a replacement simply to
get a workflow green. If this is the first Appstore release and there is no permanent release key, the owner
can create one locally with Java's `keytool`. The old publicly downloadable APK uses an Android debug key;
its unavailable private key is a separate sideload-update issue.

On Windows PowerShell, with a JDK installed:

```powershell
$signingDir = Join-Path $env:USERPROFILE "JambaloopSigning"
New-Item -ItemType Directory -Force $signingDir | Out-Null
$keyPath = Join-Path $signingDir "jambaloop-release.jks"
if (Test-Path $keyPath) { throw "A keystore already exists here. Preserve and inspect it before proceeding." }
keytool -genkeypair -keystore $keyPath -alias jambaloop-release -storetype JKS -keyalg RSA -keysize 3072 -validity 10000
```

`keytool` prompts for the passwords and certificate details. Use the intended owner's details; do not put
passwords directly in shell commands, chat, source files or screenshots. Keep an encrypted backup of the
keystore and save its alias/passwords in a password manager. The key file and its password are both needed.

Read the public SHA-256 certificate fingerprint without exporting the private key:

```powershell
keytool -list -v -keystore $keyPath -alias jambaloop-release
```

The SHA-256 certificate fingerprint is public verification material. Copy it for the repository variable
below. The APK SHA-256 is a different value that changes with each build; do not confuse the two.

## 2. Configure the GitHub repository

In the repository's **Settings → Secrets and variables → Actions**, add these repository secrets:

| Secret | Value |
|---|---|
| `FIRE_TV_KEYSTORE_BASE64` | The permanent keystore encoded as a single base64 line |
| `FIRE_TV_STORE_PASSWORD` | Keystore password |
| `FIRE_TV_KEY_ALIAS` | The key alias, for example `jambaloop-release` |
| `FIRE_TV_KEY_PASSWORD` | Private key password; may equal the store password |

Copy the base64 value straight to the clipboard rather than printing it:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes($keyPath)) | Set-Clipboard
```

Paste it into `FIRE_TV_KEYSTORE_BASE64`, save the secret, then clear the clipboard. Base64 is an encoding,
not encryption; treat that value like the private keystore itself.

Add these repository **variables**:

| Variable | Value |
|---|---|
| `FIRE_TV_CERT_SHA256` | Required public certificate SHA-256, with or without colons |
| `FIRE_TV_WEB_ORIGIN` | Optional agreed HTTPS origin; if absent, the existing Render origin is used |

The certificate pin prevents the workflow from accidentally producing a release signed by a different key.
The verifier also rejects the old debug certificate and the ordinary Android debug certificate subject,
even if one is mistakenly pinned. Secrets are not included in APK metadata or uploaded artifacts.

The signed workflow runs only from `main` and requires the exact current `main` commit. Keep review and
access controls on that branch appropriate for code that can run with signing credentials. This workflow
does not create an approval rule or submit anything to Amazon.

## 3. Produce and inspect the candidate

After the native changes are reviewed, CI passes, and they are merged:

1. Copy the complete 40-character SHA of the reviewed current `main` commit.
2. Open **Actions → Fire TV signed release candidate → Run workflow**.
3. Select `main` and paste the SHA into `source_sha`.
4. The workflow checks that the SHA still equals current main, runs source checks, restores the key into
   temporary storage, builds a non-debuggable signed APK, and verifies its identity, signature and alignment.
5. Download `jambaloop-fire-tv-signed-candidate-<SHA>`. It includes `app-release.apk`, public build metadata
   and `signed-verification.json`. The temporary key is removed after the job; it is never an artifact.

The report records the source SHA, version, target/min SDK, selected website origin, package ID, APK hash
and signer fingerprint. Retain it with the release record. A passing report does not claim device testing
or Appstore approval. The workflow cannot succeed as a signed build without the supplied key and pin.

If `main` advances while preparing the release, review the newer head and run a new candidate build; do not
change the source SHA in the report or reuse screenshots/testing records for an untested package.

For an owner-controlled local build, set `FIRE_TV_KEYSTORE`, `FIRE_TV_STORE_PASSWORD`, `FIRE_TV_KEY_ALIAS` and
`FIRE_TV_KEY_PASSWORD` in the process environment and run:

```sh
cd fire-tv-app
gradle clean assembleRelease writeReleaseMetadata -PrequireReleaseSigning=true --no-daemon --no-configuration-cache
```

Use Android's `apksigner`/the included package checker to verify before distributing. Clear private environment
variables after building. The normal `Fire TV app` workflow intentionally produces no production-signed APK.

## 4. Record physical Fire TV acceptance

Use the actual release artifact. Record the fields below for each tested device; do not include a device
serial number, household details, real player photos, credentials or a reusable room token.

| Field | Record |
|---|---|
| Source commit and APK SHA-256 | From the candidate report |
| Package version and signer SHA-256 | From the candidate report; also verify the installed build |
| Fire TV model / OS / WebView version | Exact tested model and versions |
| Installed through | Sideload candidate, Amazon LAT, or public Appstore |
| Hosted game commit / date | The game version tested by that native package |
| Tester / outcome | Initials or test alias, pass/fail, issue link |

Run the following before selecting that device for distribution:

1. **Installation and artwork:** clean install; verify Home, Apps and Settings artwork. Test the documented
   migration separately from a clean install. A signature mismatch may require removing an older sideloaded
   build, which clears its local app data. Do not uninstall during an active game.
2. **Cold launch:** open after the backend has been idle, after a Fire TV restart, and while offline. Loading
   must remain understandable; OK must retry the offline notice. Test a server failure as well as Wi-Fi loss.
   From 1.5 the logo shows from the first moment (no plain navy screen), the website's identical splash takes
   over without a visible jump, and the intro then plays in full before the home shelf.
3. **Remote navigation:** D-pad/OK reach all host menus, settings, help/privacy/support pages and guides.
   Back closes a dialog before leaving the page; closing a guide stops its sound. Back still works if the
   page is stalled. Verify Menu, Home, and the available Play/Pause behaviour.
4. **TV layout:** check sofa-distance readability, the TV's actual scaling/overscan settings, highlighted
   focus and no unexpected vertical scrolling on the host screen.
5. **Joining and gameplay:** use fictional names and two or more phone browsers (or the selected game's
   verified minimum). Test QR and typed room codes, timed and untimed play, complete rounds, result reveals,
   rematches and a full Game Night. Test both Android and iPhone browsers where available.
6. **Content controls:** verify the release's actual age/content settings and report/removal behaviour; do
   not use the source label “18+” as proof of Amazon's final maturity rating or policy acceptance.
7. **Media:** play each relevant guide, captions, sound and the illustrated fallback. Recheck the earlier
   black-video symptom on the affected physical Stick.
8. **Recovery:** background and return during a room; suspend/wake; disconnect/reconnect the network and a
   phone. Check room restoration and that repeated renderer failure cannot trigger a reload loop.
9. **Amazon distribution:** repeat installation/startup/joining/full-game checks using the Amazon LAT build.
   Amazon re-signs the distributed package, so this is a separate installation path from the local candidate.

Keep confirmed failures as release blockers until fixed or the affected device is removed from the intended
support list. Browser checks and source tests do not stand in for this record.

## 5. Reviewer instructions to finalise after acceptance

These instructions are a draft. Verify the selected game's actual minimum player count and button labels
on the candidate before copying them into Amazon's Testing instructions field.

- Jambaloop is an online local-party game collection. The Fire TV is the shared host/display; each player
  uses a separate phone browser. An internet connection is required. No player account is currently needed.
- Launch Jambaloop on Fire TV, use the remote to select a tested game, and create a room.
- On the phone browsers, scan the displayed QR code or visit the current join address shown on the TV and
  enter its freshly generated room code. Enter fictional player names; photos are optional.
- Join enough players for the selected mode, start the game using its displayed host/captain control,
  submit each phone's answer, and follow the displayed controls through the results and next round.
- Complete a game, inspect the final results, and use the available replay/back controls.
- Explain the actual Family/After Hours availability and the implemented content safeguards honestly.
  Do not hide reachable content or provide an expired room code as the review route.

Confirm a working support contact, privacy URL, ratings, content rights, required artwork and supported
device selections before submission. A separate Vega implementation can later use the same app listing,
but this APK must not be labelled compatible with Vega OS.

## Primary references checked 30 November 2026

- [Amazon submission requirements and separate Fire OS/Vega tracks](https://developer.amazon.com/docs/app-submission/submitting-apps-to-amazon-appstore)
- [Amazon app signatures](https://developer.amazon.com/docs/app-submission/understanding-submission#amazon-app-signatures)
- [Amazon testing instructions and release process](https://developer.amazon.com/docs/app-submission/add-release-details)
- [Amazon Fire TV test criteria](https://developer.amazon.com/docs/app-testing/test-criteria)
- [Android app signing](https://developer.android.com/studio/publish/app-signing)
- [Android apksigner verification](https://developer.android.com/tools/apksigner)
- [GitHub Actions secrets](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)
