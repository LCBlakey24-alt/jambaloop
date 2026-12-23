# Jambaloop: Amazon Appstore (Fire TV) submission pack

**Draft for the current source tree.** Before copying any field into Amazon, match the web build served to the release APK to this catalogue and run the checks in section 14. A change to the website can change the games and data handling even when the APK version stays the same. The policy research and image captures below date from 13 December 2026. Recheck the current console requirements before submission.

Signing, physical testing, owner decisions and approval are separate release gates. The draft legal pages need the operator's review and may need professional legal advice.

This pack supersedes the listing copy in [AMAZON_LISTING_DRAFT_2026-11-30.md](../AMAZON_LISTING_DRAFT_2026-11-30.md) and the open-questions list in [APPSTORE_CONTENT_SAFETY_2026-11-30.md](../APPSTORE_CONTENT_SAFETY_2026-11-30.md). Those files remain the record of how the content controls work. [FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md](../FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md) and [fire-tv-app/RELEASE.md](../../fire-tv-app/RELEASE.md) remain the build and signing records.

---

## 1. Owner checklist

Only the owner can do these. Do them in order. Steps marked **DECIDE** need a decision first; section 2 explains each one.

1. **Create the Amazon Developer account** at developer.amazon.com (free). Use the legal name you want shown as the developer.
2. **Fill in the account's identity, tax and payee details** as Amazon asks. Amazon may still ask for tax and payment information for a free app; follow the console's prompts. Do not paste any of it into chat.
3. **DECIDE the public contact email** (decision C). On Render, open the `jambaloop-family-test` service → Environment, and set `SUPPORT_EMAIL` (and `PRIVACY_CONTACT_EMAIL` if you want a separate one). The Help, Privacy and Terms pages show the address automatically; no code change is needed. Optionally set `PUBLIC_OPERATOR_NAME` to the legal name of whoever runs Jambaloop (decision C).
4. **DECIDE the governing law** (decision B). Review and replace the placeholder paragraph marked `data-owner-placeholder="governing-law"` in `public/terms.html`.
5. **Create the permanent release key** on your own computer, following [fire-tv-app/RELEASE.md section 1](../../fire-tv-app/RELEASE.md). Back it up in two safe places. Never put it in the repository or in chat. Losing it means you cannot update the app.
6. **Add the four GitHub secrets** (Settings → Secrets and variables → Actions → Secrets): `FIRE_TV_KEYSTORE_BASE64`, `FIRE_TV_STORE_PASSWORD`, `FIRE_TV_KEY_ALIAS`, `FIRE_TV_KEY_PASSWORD`. Then add the repository **variable** `FIRE_TV_CERT_SHA256` (the public fingerprint; RELEASE.md section 2 shows how to read it).
7. **Verify the approved web release** against the candidate using section 14. Check the live `/privacy`, `/terms`, `/licences` and `/support` pages open on your Fire Stick.
8. **Run the signed release workflow**: GitHub → Actions → *Fire TV signed release candidate* → Run workflow → branch `main`, paste the full 40-character SHA of current `main`.
9. **Download the signed APK** (`jambaloop-fire-tv-signed-candidate-<SHA>` → `app-release.apk`) and keep its `signed-verification.json`. Install it on your own Fire TV and play one game before uploading (Amazon requires a physical-device test).
10. **Create the app record** in the Developer Console: *Add new app* → Android (Fire OS). Package must be `com.rookiequest.jambaloop.tv`. Upload the APK in the Fire OS release track.
11. **DECIDE device targeting** (decision H, section 11). Select only the Fire TV models verified on physical devices. Leave Vega OS devices unselected.
12. **Paste the listing text** from section 4 and **upload the images** from section 5 (`docs/appstore/images/`).
13. **Answer the content rating questionnaire** using section 6. **DECIDE** the two marked answers: simulated gambling (decision F) and how to describe After Hours.
14. **DECIDE the audience / children answer** (decision A) and answer the target-audience and user-data privacy questions using sections 7 and 8. Privacy policy URL: `https://jambaloop-family-test.onrender.com/privacy` (or your final address, decision G).
15. *(Optional, recommended)* **Ask a solicitor to glance over** `/privacy` and `/terms`, especially the liability section, the "your rights" section and the lawful-basis question (decision D).
16. **Paste the reviewer notes** from section 10 into *Testing instructions*. Set price **Free** and choose countries (section 12).
17. **Consider Live App Testing first** (optional): Amazon's private beta lets you install the store-delivered build on your own Stick before going public.
18. **Submit only after explicit release approval.** Keep the feedback with the release record and remove personal details before sharing screenshots.

---

## 2. Owner decisions

### A. Audience and children (changes Amazon's COPPA answers)

What the project records say: Jambaloop is a **family party game** with family-safe defaults, Easy questions and kids' TV trivia, played on a shared screen in a room. Nothing in the repository says it is made primarily for children under 13, and nothing says it is adults-only (After Hours is an opt-in adult mode).

Amazon's [child-directed app policy](https://developer.amazon.com/docs/policy-center/privacy-children.html) says an app aimed at several audiences **including children** counts as child-directed *"unless you confirm children are not using the app"*. Children are under 13 (under 16 in the EU, Australia and Japan). A child-directed app must have age-appropriate content, comply with COPPA, and must not use Amazon advertising aimed at children.

Your choices:

| Option | What you would tell Amazon | Consequences |
|---|---|---|
| **1. General / family audience, not directed at children** (only if accurate) | The app is for groups and families, hosted by an adult; not designed for children to use on their own. | Honest only if you are not marketing it to children. An adult host is recommended. Players provide nicknames and may share text and drawings. No player photos are taken. |
| 2. Directed at children (including mixed audience) | Children are part of the intended audience. | COPPA obligations apply. Free-text answers and drawings from children would need a parental-consent approach, and the 18+ After Hours mode would sit badly in a child-directed app. Expect much stricter review. |
| 3. Adults only | 18+. | Would contradict the family defaults and the family listing copy. |

Keep target audience, privacy answers and rating consistent with the actual audience and features.

### B. Governing law for the terms

Your location is not recorded in the repository. The game is written in British English and its trivia is UK-centred, but that does not settle where you are based. `public/terms.html` currently says the governing law "will be confirmed here before Jambaloop's public release" and keeps consumers' local rights. Typical wording for someone in England: *"These terms are governed by the law of England and Wales, and the courts of England and Wales may hear any dispute, unless the law where you live gives you the right to bring a claim there."* Scotland and Northern Ireland have their own law and courts.

### C. Legal operator and public contact

Amazon asks for a support email, and the privacy notice needs a working contact. The pages show nothing invented: they read `SUPPORT_EMAIL`, `PRIVACY_CONTACT_EMAIL` and `PUBLIC_OPERATOR_NAME` from the server ([public-info.js](../../public-info.js)) and fall back to the tester wording until you set them. "Rookie Quest Games" is a brand, not a company name ([brand record](../ROOKIE_QUEST_GAMES_JAMBALOOP_BRAND.md)); set `PUBLIC_OPERATOR_NAME` to the real legal name (yours, or a company's) if you want it shown.

### D. Lawful basis (UK GDPR) and rights wording

The privacy notice says what is used and why ("only to run the game you have chosen to play, keep it working and keep rooms safe"), and covers rights and complaints in general terms. It does **not** name a lawful basis for each purpose, because that is a business decision. A common approach for a game like this is *legitimate interests* for running rooms and stopping abuse, and *consent* for anything optional, but a solicitor or the ICO's guidance should confirm it. Document the decision on the privacy page.

### E. Amazon's age-verification expectation for user-generated content

Amazon's [content policy](https://developer.amazon.com/docs/policy-center/understanding-content-policy) says apps with user-generated content *"must include a method for filtering objectionable content, an age verification system, and a mechanism to report and remove offensive content."* Jambaloop has filtering (text baseline), reporting and removal (Room safety), and an **18+ self-declaration** before After Hours. It has no independent age verification. Rooms are private (joined by code, no public feed), and the reviewer notes say so plainly. Amazon may accept this or ask for more; if it asks, the likely fixes are to remove After Hours from the Fire TV build's reach or to add a stronger age gate. This is a known risk, not a hidden one.

### F. Simulated gambling answer

The games use fictional points and have no cash prizes or purchases. Review the actual questionnaire against Bank's higher-or-lower calls, Dice Rally's double-or-nothing rolls, The Night Broker's offers for sealed lockers and Tumble Tray's counters on a moving shelf. Check the wrestling card rewards too. Disclose the mechanics if asked about simulated betting, chance or prize play. Keep real-money gambling and simulated content separate when answering.

### G. Production address

The Fire TV app opens `https://jambaloop-family-test.onrender.com` by default ([build.gradle](../../fire-tv-app/app/build.gradle)). It works, but "family-test" is a test-sounding name, and the free Render plan can take a while to wake up after a quiet spell (reviewers may see a slow first load). If you move to a custom domain later, the app must be rebuilt with `FIRE_TV_WEB_ORIGIN`, and the privacy URL in the listing must change. The lobby screenshot shows the current address.

### H. Devices and countries

See sections 11 and 12.

---

## 3. Amazon requirements checked (13 December 2026)

Each row was read on Amazon's own developer documentation on 13 December 2026. "Last modified" is the date Amazon's page showed.

| Requirement | What Amazon says | Source |
|---|---|---|
| Title | No character limit stated; "brief". | [Store listing information](https://developer.amazon.com/docs/app-submission/add-store-listing-information) |
| Short description | Up to 2,000 bytes (about 1,200 English characters). **Fire TV shows only the first 200 characters.** | same |
| Long description | Up to 4,000 characters, **plain text only** (HTML fails testing). | same |
| Feature bullets | 3 to 5, one per line. | same |
| Keywords | Optional, comma-separated; no limit stated. | same |
| Fire TV app icon | **1280 × 720 PNG, no transparency**; keep the subject and title inside the central **882 × 448** safe area. | same |
| Fire TV screenshots | **3 to 10**, **1920 × 1080** landscape, JPG or 24-bit PNG, no transparency. | same |
| Fire TV background | **1920 × 1080** landscape, JPG or 24-bit PNG, no transparency; subject inside a **1214 × 830** safe area, to the right where possible. Amazon's earlier guidance (recorded 30 November) asked for no embedded logo or title. | same |
| Tablet / website icons | Small **114 × 114** PNG and large **512 × 512** PNG (listed under Tablet Assets, "Fire Tablet and Amazon website"). Promotional image 1024 × 500 optional. | same |
| Content rating | Questionnaire. Subject matter: Violence, Cartoon Violence, Drugs, Nudity, Sex, Intolerance, Profanity, Academic. Additional: account creation / personal information collected, Advertisements, Gambling, Location, User Generated Content or user-to-user communication. Ratings change only with a new app file. | [Policy and compliance details](https://developer.amazon.com/docs/app-submission/add-policy-and-compliance-details) |
| Privacy | *"Does your app collect user data or transfer user data to third-parties?"* If yes: privacy policy URL plus the user data privacy questionnaire; answers become **privacy labels** on the detail page. | same |
| Child-directed apps | Mixed audience including children counts as child-directed unless you confirm children are not using it; under 13 (16 in EU, Australia, Japan); COPPA applies. | [Child-directed app policy](https://developer.amazon.com/docs/policy-center/privacy-children.html) |
| User-generated content | Filtering, **age verification system**, report-and-remove mechanism. Appstore is "a family-friendly environment". No sexually explicit material. | [Content policy](https://developer.amazon.com/docs/policy-center/understanding-content-policy) (last modified 18 March 2026) |
| Age signals | Amazon may provide age ranges (0–12, 13–15, 16–17, 18+) and parental-consent status for some US states through the GetUserAgeData API; the developer remains responsible for age-appropriate experiences. Not used by this app. | [User age information](https://developer.amazon.com/docs/app-submission/user-age-information) (last modified 4 December 2026) |
| Submission | App Setup must show a green tick before submitting. Fire OS takes APK or AAB; Vega OS takes VPKG; both can share one listing with separate release tracks; package names must match. **A physical device to test on is required.** | [Submit your app](https://developer.amazon.com/docs/app-submission/submitting-apps-to-amazon-appstore) (last modified 16 November 2026) |
| Reviewer notes | Optional *Testing instructions*; test credentials only if login is needed (there is none). Release notes appear only for updates. Release date optional (blank = when it passes). | [Release details](https://developer.amazon.com/docs/app-submission/add-release-details) (last modified 16 November 2026) |
| Fire TV test criteria | D-pad moves focus in the pressed direction; Select acts on the highlighted item; **Back goes to the previous screen or closes the open dialog on every screen except the app's home**, and users must never need Home to leave; visible focus; readable from about 10 feet; no touch or mouse needed; Home button for game apps shows a "Game Paused" dialog without glitches. | [Appstore test criteria](https://developer.amazon.com/docs/app-testing/test-criteria) |
| Fire OS levels | Fire OS 5 = Android 5.1 (API 22), 6 = Android 7.1 (API 25), 7 = Android 9 (API 28), 8 = Android 10/11 (API 29/30). The app's `minSdk 22` covers Fire OS 5 and later. | [Fire OS overview](https://developer.amazon.com/docs/fire-tv/fire-os-overview.html) (last modified 16 October 2026) |

**Could not verify** (say so to the owner, do not guess):

- The **exact wording and position of the target-audience / "directed at children" question** in the current console. Amazon's submission FAQ section "Personal Information and COPPA" loads by script and its text could not be read; the policy page above was readable.
- The **individual questions in the user-data privacy questionnaire** and the **answer options in the rating questionnaire** (Amazon's pages name the categories only). Section 6 and 7 give honest facts to answer whatever options appear.
- The **current list of which Fire TV models run Vega OS**. Amazon's device-specification tables load by script. A web search (not Amazon's table) indicates the Fire TV Stick 4K Select (2025) and a Fire TV Stick 4K (3rd gen, 2026) run Vega OS; Fire OS models include the Fire TV Stick 4K Plus and 4K Max. Check the console's device list, which marks Vega devices.
- Whether **Amazon's 2024 end of hosted "web app" submissions** affects WebView-wrapper APKs. A search result reports that Amazon stopped accepting *web app* submissions (the URL-only type) on 31 October 2024. Jambaloop is submitted as an ordinary Android APK that contains a WebView, which is a different route; no Amazon page found says such APKs are refused. Amazon may still judge whether the app gives enough value on Fire TV, so the reviewer notes explain the TV-and-phones design.
- Whether **tablet icons are mandatory** when only Fire TV is targeted. They are supplied anyway.

---

## 4. Listing text

**Rewritten 23 December 2026** for the update that opens the 16 question games and marks the rest Coming Soon. Change the store page when that update goes live, not before: until then the live site still offers every game. **18 games from here on:** Symbol Dash and then Pinfall Party open in later updates (from 23 December 2026). Use the 18-game words only once both are live; the store pack already in the owner's Drive says 16.

Use the plain-text fields below after section 14 passes. The category depends on the choices in the console. Look under Games for party, trivia or board and card games.

**App title** `Jambaloop`

**Short description**

```
Turn your Fire TV into a quiz show with 18 games. Scan the QR code to join with your phone. No account or phone app needed. Requires internet and a browser on each player's device.
```

**Long description**

```
Who can guess closest, keep their hearts or get rid of the potato before it blows? Bring everyone round the TV for 18 games from Jambaloop.

HOW TO PLAY
Choose Start a party with your Fire TV remote. Each player scans the QR code or types the six-digit room code at the address on screen. Pick a nickname and a mascot, then join.

The TV shows the question and the scores. Your phone is your buzzer, your dial and your wheel.

PICK YOUR GAME
- Warm up with Classic Quiz or pick the bigger answer in More or Less.
- Flick the wheel from your own phone in Spin the Wheel, then answer whatever it lands on.
- Guess the number in So Close and watch everyone line up on the ruler.
- Three hearts each in Knockout. A wrong answer breaks one.
- Pass the Hot Potato before the clock runs out.
- Race the other side in Catch Up, or go team against team in Team Showdown.
- Tap the matching symbol to drive your kart to the flag in Symbol Dash.
- Stop the arrow, stop the power bar and go for a strike in Pinfall Party.
- Roll round the board in Board Race, or push your luck in Dice Rally and Tumble Tray.

PICK YOUR CROWD
Try Classic Quiz on your own. Some games take up to 30 players, and others take more. Tumble Tray takes up to 12 individually or 30 in Teams. Check the player count on each game before starting.

Choose easy, medium or hard questions. Queue several games for Game Night and stay in the same room between games. Players can report content through Room safety. More games are on the way, marked Coming Soon.

YOU WILL NEED
A Fire TV with a remote, an internet connection on every device and a phone, tablet or computer with a browser for each player. No account or phone app needed. Free to play with no adverts or in-app purchases.
```

**Feature bullets**

```
Play on one TV with a phone as each player's controller
Join by QR code or six-digit room code without an account
Choose from 18 games: quizzes, question games, a kart race and bowling
Easy, medium and hard questions across lots of topics
Queue a Game Night and see the group's results together
```

**Keywords**

```
party games, trivia, quiz, game night, multiplayer, phone controller, pub quiz, family quiz, quiz show, icebreaker
```

---

## 5. Images

All in [`docs/appstore/images/`](images/). All seven screenshots and the background were taken again on 23 December 2026 from the combined update. These are browser captures of real rooms (local server, Fire TV user agent, 1280 × 720 layout at 1.5× pixel density) with invented player names (Maya, Theo, Priya, Sam, Jules, Ravi). The lobby invite belongs to a throwaway local room with the wrapper’s default family-test URL. Recapture with the approved public origin before submission. The screenshots have been visually reviewed, but still need comparison with the actual signed build.

| File | Amazon slot | Size / format | Shows |
|---|---|---|---|
| `fire-tv-app-icon-1280x720.png` | Fire TV app icon | 1280 × 720 PNG, RGB, no transparency | Existing native TV tile; logo lockup within the 882 × 448 safe area |
| `fire-tv-background-1920x1080.jpg` | Fire TV background | 1920 × 1080 JPG | Home-screen colour arcs with twelve of the players' mascots wholly inside the centred 1214 × 830 safe area; no logo or title |
| `screenshot-1-home-shelf.jpg` | Screenshot 1 | 1920 × 1080 JPG | TV home: the logo and Start a party |
| `screenshot-2-lobby-qr.jpg` | Screenshot 2 | 1920 × 1080 JPG | Lobby: room code, QR code and six joined players |
| `screenshot-3-quiz-question.jpg` | Screenshot 3 | 1920 × 1080 JPG | Classic Quiz question with timer and answer count |
| `screenshot-4-spin-the-wheel.jpg` | Screenshot 4 | 1920 × 1080 JPG | Spin the Wheel, waiting for a player to flick it |
| `screenshot-5-so-close.jpg` | Screenshot 5 | 1920 × 1080 JPG | So Close: the answer on the ruler and the round's winner |
| `screenshot-6-hot-potato.jpg` | Screenshot 6 | 1920 × 1080 JPG | Hot Potato: six players round the clock |
| `screenshot-7-catch-up.jpg` | Screenshot 7 | 1920 × 1080 JPG | Catch Up: the two sides before a chase |
| `icon-512.png` | Large icon (tablet/website) | 512 × 512 PNG | App emblem |
| `icon-114.png` | Small icon (tablet/website) | 114 × 114 PNG | App emblem |

Rebuild: `scripts/capture-appstore-images.mjs` (screenshots and background; start a local server with `PUBLIC_URL` set to the public address so the lobby shows it) and `scripts/build-appstore-art.py` (icons, from existing art only). The quiz screenshot uses a five-question quiz written for the capture so the question is predictable; it is the normal quiz screen.

---

## 6. Content rating questionnaire: suggested honest answers

Answer for **everything reachable** in the app, including After Hours. Use the nearest option the form offers.

| Category | Answer | Why |
|---|---|---|
| Violence (realistic) | None | No realistic violence. |
| Cartoon / fantasy violence | **Review cartoon combat and frequency** | Relic Riot features fantasy card battles. Turnbuckle Tussle depicts wrestling moves with cards. Bloodmoon describes vampire bites off screen. Review frequency in a full match. |
| Drugs, alcohol, tobacco | **Mild references to alcohol** (After Hours only) | Some After Hours prompts mention drinking, wine and hangovers. No drug use shown or encouraged. |
| Nudity | None | |
| Sex / sexual content | **Mild innuendo / suggestive humour** (After Hours only) | After Hours house rules allow innuendo and grown-up jokes; sexually explicit content is banned. |
| Intolerance | None | Slurs and jokes about groups are banned in every mode. |
| Profanity / crude humour | **Mild crude humour** (After Hours only) | No strong swear words in the written decks; players' typed text passes a filter. |
| Academic | Owner's call; suggested **No** | Trivia for fun, not curriculum learning. |
| Personal information collected / account creation | **No accounts. Yes, limited personal information** | Typed nickname and typed answers are used inside a room; see section 7. |
| Advertisements | **No** | |
| Gambling | **No real-money gambling** (see decision F for simulated gambling) | Points only; nothing to buy or win. |
| Location detection | **No** | |
| User-generated content / user-to-user communication | **Yes** | Nicknames, typed answers and replies, drawings and custom quizzes are shown to the other people in the same private room. Controls: text filter, Room safety report, host removal of a game or player, 18+ self-declaration for After Hours. No chat, no public feed. |

---

## 7. User-data privacy answers

**"Does your app collect user data or transfer user data to third parties?"** → **Yes** (it collects limited data to run rooms; it does not sell or share it for advertising).

Privacy policy URL: `https://jambaloop-family-test.onrender.com/privacy`

Check these data flows in both the Fire TV app and the companion website. Use the privacy URL for the actual release origin.

| Data | Collected? | Purpose | Kept | Shared |
|---|---|---|---|---|
| Nickname | Yes (no real name required) | Show who is playing | With the room | Other players in the room |
| Email, phone, address, date of birth | No | | | |
| Photos | None. Players pick a drawn mascot | Not collected | Not collected | Nobody |
| User content (answers, replies, drawings, custom quizzes) | Yes | Run the game | Room data expires with the room. Quiz authors can keep local copies. | Visible according to the rules, including shared crew hands |
| QR camera on phone | Optional local code scan | Join a room | Frames discarded | Only the code is used |
| Tilt and shake on phone | Optional local readings | Steering and rolling | Raw readings discarded | Game actions only |
| Sound Check in Motion Lab | Optional microphone on phone | Detect sound level | No recorded or uploaded audio | Trial scores stay on the page |
| Results poster | Created locally on request | Save Game Night results with nicknames | Any saved copy remains on the device | A user can share that copy |
| Device or other IDs | Random room and player keys generated by the server; no advertising ID | Reconnect the right player | With the room and on the device | No |
| IP address | Seen by the server and hosting provider, used briefly in memory for rate limits; **not stored with problem reports** | Security, stopping abuse | About a minute in memory; hosting logs per Render | Render (hosting) |
| App activity / diagnostics | Optional "Report a problem" form (game, device type, what happened), scrubbed of contact details and codes | Fix problems | In the server log for as long as the hosting plan keeps logs | Render (hosting) |
| Location | No | | | |
| Advertising, analytics, tracking | None | | | |
| Third parties at runtime | Render hosts the server. No third-party fonts, CDNs, analytics or ad SDKs are loaded (verified by searching every page and script on 13 December 2026). ElevenLabs audio is pre-recorded and served from Jambaloop's own files. | | | |
| Encryption in transit | Yes (HTTPS only; the TV app refuses plain HTTP) | | | |
| Deletion | Rooms are deleted from memory automatically; players can clear device data; requests to the contact address (decision C) | | | |

The Fire TV APK requests internet access and network state for connectivity checks. Camera, microphone and motion options belong to the phone browser. Players can type a code and use touch controls. No player photos are taken. Motion Lab is a separate activity on the phone and does not count towards the TV game total.

---

## 8. Children / COPPA answers

Resolve decision A before answering. A nickname, free text or drawing may identify a child. There is no age collection during ordinary joining. The host's 18+ confirmation for After Hours is a self-declaration and cannot verify the age of individual players. Compare the actual audience, consent process, user content controls and optional phone features with current policy and applicable law. Review the privacy notice and listing together if the audience changes.

---

## 9. Release notes (version 1.5)

Check the actual signed package before using these update notes. The [native source](../../fire-tv-app/app/build.gradle) specifies version 1.5 (code 6). The APK offered separately for sideloading may differ. Omit release notes for a first submission if the console has no such field.

```
- A launch screen while Jambaloop connects.
- Help, privacy, terms and licences from How to play.
- A form to report a problem.
```

---

## 10. Reviewer testing instructions

Use these instructions after verifying the candidate on a physical Fire TV.

```
Use an internet-connected Fire TV and one phone with a browser. No login, payment or special test account is required. For extra players use separate devices or independent browser profiles so players keep separate sessions.

1. Open Jambaloop. Use the remote arrows and Select to choose Start a party. Look for the QR code and six-digit room code.
2. Scan the QR code on your phone, or open the address shown on the TV and enter the room code under Join a game. Enter a nickname and tap Join.
3. On the TV choose Everyone's in, start the party. Select Classic Quiz, check its settings and start. Each question stands alone for five seconds before its answers open. Then answer on the phone and watch the TV reveal the result. One player is enough.
4. With a second phone try So Close, where each phone turns a wheel to a number. With three players try Way Off or Spotlight Wheel. Press Home on the TV during a game to stop it and go back to the games. The phones stay joined.
5. In a room open Room safety to report content. Hosts can review reports and remove players. Anyone with the code may be able to join. Games marked Coming Soon cannot be opened yet. The adult After Hours setting belongs only to some of those, so nothing 18+ can be reached in this version.
6. On the home screen open How to play for the guide, Help, Privacy, Terms and Licences. Use Back to dismiss a dialog or return. Back from home leaves the app.

Motion Lab beneath the phone join form runs separately on the phone. Microphone access for Sound Check is optional and local. Tap controls work without granting access. The Fire TV app needs no microphone or camera.

If the game server is waking up, allow time for the first connection. If the offline screen appears, check the connection and press OK on the remote to try again.
```

---

## 11. Device targeting recommendation

Target the tested Fire TV models running Fire OS. Record the device model and OS version in the acceptance table in [RELEASE.md](../../fire-tv-app/RELEASE.md). The package declares `minSdk 22`. Eligibility for installation cannot establish that the WebView and graphics run smoothly. Test a complete 3D race, a large lobby, Back navigation and offline recovery on each target model.

Leave Vega OS unselected for this Android APK. Vega OS needs a separate VPKG. Leave phones and tablets unselected too. Players use those devices through the web, while this landscape app expects a TV remote.

---

## 12. Pricing and availability

- **Price** Free with no in-app purchases or adverts.
- **Language** English with British spelling and UK trivia.
- **Countries** Confirm the intended countries and review the applicable audience, consumer and privacy requirements before choosing availability.
- **Release date** Confirm the console's publication timing with the owner before submitting. Approval can trigger public availability.

---

## 13. What to check after approval

1. Search for Jambaloop on a real Fire TV and install it from the store (not by sideloading). The store copy is signed by Amazon, so remove the old Downloader test APK first if it is installed (they cannot update each other).
2. Check the store page: icon, background, screenshots, short description cut-off at 200 characters, privacy label and rating.
3. Host a room, join with two phones, play one quiz and one party game to the end.
4. Open How to play → Privacy, Terms and Licences on the TV, and check the contact email you set appears.
5. Check Back on the home screen leaves the app, and Back in a game returns to the previous screen.
6. Keep `signed-verification.json`, the APK hash and Amazon's approval email with the release record.

## 14. Before copying the listing

1. Run `node scripts/check-appstore-listing.mjs` in the candidate checkout. Use `node scripts/check-appstore-listing.mjs --json` to export the checked fields for review. These are local checks and send nothing to Amazon.
2. The TV count covers the open games only (`openGameIds` in [game-config.js](../../public/game-config.js)), and the check fails if the copy names a game that is Coming Soon. Confirm the served build offers the same games. Check 13 in Tumble Tray (Teams required). Record hardware, OS, build, player count and results. Configured limits alone do not prove real-device performance.
3. Compare every screenshot with the candidate. Rebuild stale images with section 5, check safe areas and text at TV distance, and ensure the visible address and QR code use the release origin and a disposable room. The automated check inspects headers and dimensions only.
4. Confirm the live support address, privacy notice and terms. Resolve every owner placeholder. Test joining with the camera declined, touch-only play and declining the phone microphone. Recheck the rating and privacy answers against all reachable games, including adult options.
5. Verify the signed artifact and physical test record in [RELEASE.md](../../fire-tv-app/RELEASE.md). Keep the APK and web build identifiers together. Obtain explicit release approval before submission.

## 15. Files and owner placeholders

| File | What |
|---|---|
| `public/privacy.html` | Privacy notice brought up to date (effective 13 December 2026) |
| `public/terms.html` | New terms of use (draft, not legal advice) |
| `public/licences.html` | New credits and licences, generated from `package-lock.json`, the font folder and BRANDING_ASSETS.md |
| `server.js` | `/terms`, `/licences` (also `/licenses`, `/credits`) |
| `public/support.html`, `public/index.html`, `public/site-guide.js`, `public/room-safety.js` | Links to the new pages, including the TV's How to play footer |
| `public/service-pages.css` | Styles for the licences page lists |
| `test/legal-pages.test.js` | Routes, links, every runtime package and typeface credited, no invented email, owner placeholders listed here |
| `scripts/service-pages-browser.mjs` | Phone and TV checks now cover Terms and Licences |
| `scripts/capture-appstore-images.mjs`, `scripts/build-appstore-art.py` | Rebuild the store images |
| `docs/appstore/images/` | Store images |
| `scripts/check-appstore-listing.mjs`, `test/appstore-listing.test.js` | Local listing and image checks |

Owner placeholders currently on public pages (the test checks this list is complete):

- `data-owner-placeholder="governing-law"` in `public/terms.html` (decision B).
