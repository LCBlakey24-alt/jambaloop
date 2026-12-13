# Jambaloop: Amazon Appstore (Fire TV) submission pack

Prepared **13 December 2026** on branch `claude/appstore-pack` (from `main` a3355d5), at the owner's request: *"let's get all the legal stuff up and running and then we can upload, and any issues we can update."*

**Status.** Everything here is prepared and committed locally. Nothing has been pushed, merged, deployed, uploaded or submitted. No Amazon account, signing key, secret or password was created, requested or handled. The privacy notice, terms of use and licences pages are **drafts written by Claude, not legal advice**; a solicitor's glance is recommended (checklist step 15).

This pack supersedes the listing copy in [AMAZON_LISTING_DRAFT_2026-11-30.md](../AMAZON_LISTING_DRAFT_2026-11-30.md) and the open-questions list in [APPSTORE_CONTENT_SAFETY_2026-11-30.md](../APPSTORE_CONTENT_SAFETY_2026-11-30.md). Those files remain the record of how the content controls work. [FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md](../FIRE_TV_APPSTORE_PREPARATION_2026-11-29.md) and [fire-tv-app/RELEASE.md](../../fire-tv-app/RELEASE.md) remain the build and signing records.

---

## 1. Owner checklist

Only the owner can do these. Do them in order. Steps marked **DECIDE** need a decision first; section 2 explains each one.

1. **Create the Amazon Developer account** at developer.amazon.com (free). Use the legal name you want shown as the developer.
2. **Fill in the account's identity, tax and payee details** as Amazon asks. Amazon may still ask for tax and payment information for a free app; follow the console's prompts. Do not paste any of it into chat.
3. **DECIDE the public contact email** (decision C). On Render, open the `jambaloop-family-test` service → Environment, and set `SUPPORT_EMAIL` (and `PRIVACY_CONTACT_EMAIL` if you want a separate one). The Help, Privacy and Terms pages show the address automatically; no code change is needed. Optionally set `PUBLIC_OPERATOR_NAME` to the legal name of whoever runs Jambaloop (decision C).
4. **DECIDE the governing law** (decision B). Tell Claude the answer, and Claude will replace the placeholder paragraph marked `data-owner-placeholder="governing-law"` in `public/terms.html`.
5. **Create the permanent release key** on your own computer, following [fire-tv-app/RELEASE.md section 1](../../fire-tv-app/RELEASE.md). Back it up in two safe places. Never put it in the repository or in chat. Losing it means you cannot update the app.
6. **Add the four GitHub secrets** (Settings → Secrets and variables → Actions → Secrets): `FIRE_TV_KEYSTORE_BASE64`, `FIRE_TV_STORE_PASSWORD`, `FIRE_TV_KEY_ALIAS`, `FIRE_TV_KEY_PASSWORD`. Then add the repository **variable** `FIRE_TV_CERT_SHA256` (the public fingerprint; RELEASE.md section 2 shows how to read it).
7. **Merge the reviewed branches you want in the first release** (this one, and the 1.5 launch-splash branch if it is ready), and let Render deploy. Check the live `/privacy`, `/terms`, `/licences` and `/support` pages open on your Fire Stick.
8. **Run the signed release workflow**: GitHub → Actions → *Fire TV signed release candidate* → Run workflow → branch `main`, paste the full 40-character SHA of current `main`.
9. **Download the signed APK** (`jambaloop-fire-tv-signed-candidate-<SHA>` → `app-release.apk`) and keep its `signed-verification.json`. Install it on your own Fire TV and play one game before uploading (Amazon requires a physical-device test).
10. **Create the app record** in the Developer Console: *Add new app* → Android (Fire OS). Package must be `com.rookiequest.jambaloop.tv`. Upload the APK in the Fire OS release track.
11. **DECIDE device targeting** (decision H, section 11). Select only the Fire TV models you have tested or are confident about. Leave Vega OS devices unselected.
12. **Paste the listing text** from section 4 and **upload the images** from section 5 (`docs/appstore/images/`).
13. **Answer the content rating questionnaire** using section 6. **DECIDE** the two marked answers: simulated gambling (decision F) and how to describe After Hours.
14. **DECIDE the audience / children answer** (decision A) and answer the target-audience and user-data privacy questions using sections 7 and 8. Privacy policy URL: `https://jambaloop-family-test.onrender.com/privacy` (or your final address, decision G).
15. *(Optional, recommended)* **Ask a solicitor to glance over** `/privacy` and `/terms`, especially the liability section, the "your rights" section and the lawful-basis question (decision D).
16. **Paste the reviewer notes** from section 10 into *Testing instructions*. Set price **Free** and choose countries (section 12).
17. **Consider Live App Testing first** (optional): Amazon's private beta lets you install the store-delivered build on your own Stick before going public.
18. **Submit.** Then **tell Claude about any Amazon feedback**, word for word if you can (screenshots are fine, with any personal details cropped out). Claude will fix what it can and prepare a new version.

---

## 2. Owner decisions

### A. Audience and children (changes Amazon's COPPA answers)

What the project records say: Jambaloop is a **family party game** with family-safe defaults, Easy questions and kids' TV trivia, played on a shared screen in a room. Nothing in the repository says it is made primarily for children under 13, and nothing says it is adults-only (After Hours is an opt-in adult mode).

Amazon's [child-directed app policy](https://developer.amazon.com/docs/policy-center/privacy-children.html) says an app aimed at several audiences **including children** counts as child-directed *"unless you confirm children are not using the app"*. Children are under 13 (under 16 in the EU, Australia and Japan). A child-directed app must have age-appropriate content, comply with COPPA, and must not use Amazon advertising aimed at children.

Your choices:

| Option | What you would tell Amazon | Consequences |
|---|---|---|
| **1. General / family audience, not directed at children** (Claude's suggestion if true to your intent) | The app is for groups and families, hosted by an adult; not designed for children to use on their own. | Honest only if you are not marketing it to children. The privacy page is already written neutrally for this: it asks a grown-up to host and collects no ages, names or contact details. |
| 2. Directed at children (including mixed audience) | Children are part of the intended audience. | COPPA obligations apply. The optional photo and free-text answers from children would need a parental-consent approach, and the 18+ After Hours mode would sit badly in a child-directed app. Expect much stricter review. |
| 3. Adults only | 18+. | Would contradict the family defaults and the family listing copy. |

Claude has not chosen for you. Whatever you choose, answer the same way everywhere (target audience, privacy questions, rating).

### B. Governing law for the terms

Your location is not recorded in the repository. The game is written in British English and its trivia is UK-centred, but that does not settle where you are based. `public/terms.html` currently says the governing law "will be confirmed here before Jambaloop's public release" and keeps consumers' local rights. Typical wording for someone in England: *"These terms are governed by the law of England and Wales, and the courts of England and Wales may hear any dispute, unless the law where you live gives you the right to bring a claim there."* Scotland and Northern Ireland have their own law and courts.

### C. Legal operator and public contact

Amazon asks for a support email, and the privacy notice needs a working contact. The pages show nothing invented: they read `SUPPORT_EMAIL`, `PRIVACY_CONTACT_EMAIL` and `PUBLIC_OPERATOR_NAME` from the server ([public-info.js](../../public-info.js)) and fall back to the tester wording until you set them. "Rookie Quest Games" is a brand, not a company name ([brand record](../ROOKIE_QUEST_GAMES_JAMBALOOP_BRAND.md)); set `PUBLIC_OPERATOR_NAME` to the real legal name (yours, or a company's) if you want it shown.

### D. Lawful basis (UK GDPR) and rights wording

The privacy notice says what is used and why ("only to run the game you have chosen to play, keep it working and keep rooms safe"), and covers rights and complaints in general terms. It does **not** name a lawful basis for each purpose, because that is a business decision. A common approach for a game like this is *legitimate interests* for running rooms and stopping abuse, and *consent* for the optional photo, but a solicitor or the ICO's guidance should confirm it. Tell Claude what you decide and it will add a short table.

### E. Amazon's age-verification expectation for user-generated content

Amazon's [content policy](https://developer.amazon.com/docs/policy-center/understanding-content-policy) says apps with user-generated content *"must include a method for filtering objectionable content, an age verification system, and a mechanism to report and remove offensive content."* Jambaloop has filtering (text baseline), reporting and removal (Room safety), and an **18+ self-declaration** before After Hours. It has no independent age verification. Rooms are private (joined by code, no public feed), and the reviewer notes say so plainly. Amazon may accept this or ask for more; if it asks, the likely fixes are to remove After Hours from the Fire TV build's reach or to add a stronger age gate. This is a known risk, not a hidden one.

### F. Simulated gambling answer

There is no real-money gambling, no wagering and nothing to buy. Two games use push-your-luck rules with **points only**: **Bank** (call higher or lower on playing cards, then bank your points or risk them) and **Dice Rally** (keep a safe score or roll for double or nothing). Claude's suggestion: answer **no gambling** if the form asks only about real money or casino-style games, and answer **"simulated gambling: mild/infrequent"** (or the nearest wording) if the form asks about simulated gambling or playing-card betting themes at all. Over-declaring is safer than a rejection.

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

All plain text, British English. Character counts checked on 13 December 2026.

**App title:** `Jambaloop`

**Category:** Games → the closest party / trivia / family category the console offers (Amazon shows its own category list; "Trivia" or "Board & Card" are the nearest if no "Party" category exists).

**Short description** (294 characters, well within 1,200; Fire TV shows the first 200, which end at "cards"):

```
Party games for your TV, played on your phones. Host on the big screen, then everyone joins by scanning a QR code: no app download or account needed. Quizzes, estimates, funny replies, drawing, cards and a marble race. Needs an internet connection and a phone or tablet browser for each player.
```

**Long description** (2,305 characters, within 4,000):

```
Bring everyone around one screen. Jambaloop turns your TV into a game show, and every player uses their own phone as a controller.

HOW IT WORKS
Open Jambaloop on your Fire TV and choose Host a party. A room code and QR code appear on the TV. Each player scans the code with their phone camera, or goes to the address on screen and types the code, then picks a nickname. No app to install on the phones and no accounts. A photo is optional.

The TV shows the questions, the reveals and the scores. Each phone shows only that player's answers, votes, cards or turn, so hidden answers stay hidden.

WHAT YOU CAN PLAY
More than 30 games, including:
- Classic Quiz, Knockout, Spin the Wheel, Board Race and Dice Rally: trivia in different shapes, from straight quizzes to last-player-standing.
- So Close, Way Off and More or Less: guess the number or pick which is bigger.
- Punchline Party, Fill the Blank, Same Page and Top Answers: write funny replies, match your friends and vote for favourites.
- Sketch Sprint and Don't Look!: draw it or describe it while your team guesses.
- Bank, Relic Riot and Colour Circuit: card games on your phone, with the table on the TV.
- Bloodmoon: a village, a few hidden vampires and a lot of accusing.
- Marble Race: everyone picks a marble, then gravity decides. A short 3D race to watch together.

Games explain their rules on the TV, and many have a recorded how-to-play guide with captions. Group sizes vary by game: some work with one player, others need three or more.

MADE FOR GAME NIGHT
- Set timers, difficulty and number of rounds, including untimed play for a relaxed pace.
- Plan a Game Night line-up and see the group's results at the end.
- Write your own quiz in My quizzes.
- Room safety: anyone can report a nickname, answer, photo or drawing, and the host can remove it or remove a player.

AFTER HOURS (18+)
Some party games have an optional After Hours setting with grown-up humour for adults only. It is off by default and the host must confirm everyone playing is 18 or over before turning it on.

GOOD TO KNOW
- Needs an internet connection on the TV and on every phone. Games do not work offline.
- Each player needs a phone, tablet or computer with a web browser.
- Free, with no adverts and nothing to buy.
- Navigate the TV with your remote.
```

**Feature bullets** (5):

```
One TV for everyone, with private controls on each player's phone
Join by QR code or six-digit room code: no app download or account needed
More than 30 games: quizzes, estimates, funny replies, drawing, cards and a marble race
Adjustable timers, difficulty and rounds, plus Game Night line-ups and results
Free, with no adverts or in-app purchases
```

**Keywords:**

```
party games, trivia, quiz, game night, family games, multiplayer, phone controller, drawing game, card games, marble race, pub quiz, icebreaker
```

Do not add other companies' game or show names. The phrase "More than 30 games" stays true as games are added; check it if games are ever removed.

---

## 5. Images

All in [`docs/appstore/images/`](images/). Screenshots were captured on 13 December 2026 from the real game on `main` (local server, Fire TV user agent, 1280 × 720 layout at 1.5× pixel density) with invented player names (Maya, Theo, Priya, Sam, Jules, Ravi). Room codes are random throwaway codes. Every image was opened and checked by eye.

| File | Amazon slot | Size / format | Shows |
|---|---|---|---|
| `fire-tv-app-icon-1280x720.png` | Fire TV app icon | 1280 × 720 PNG, RGB, no transparency | Existing native TV tile; logo lockup within the 882 × 448 safe area |
| `fire-tv-background-1920x1080.jpg` | Fire TV background | 1920 × 1080 JPG | Home-screen colour arcs with the twelve Relic Riot portraits wholly inside the centred 1214 × 830 safe area (portraits, rings and shadows); no logo or title |
| `screenshot-1-home-shelf.jpg` | Screenshot 1 | 1920 × 1080 JPG | TV home: the game shelf, Host a party |
| `screenshot-2-lobby-qr.jpg` | Screenshot 2 | 1920 × 1080 JPG | Lobby: room code, QR code and six joined players |
| `screenshot-3-quiz-question.jpg` | Screenshot 3 | 1920 × 1080 JPG | Classic Quiz question with timer and answer count |
| `screenshot-4-punchline-party.jpg` | Screenshot 4 | 1920 × 1080 JPG | Punchline Party voting on players' replies |
| `screenshot-5-bank.jpg` | Screenshot 5 | 1920 × 1080 JPG | Bank card game mid-turn |
| `screenshot-6-marble-race.jpg` | Screenshot 6 | 1920 × 1080 JPG | Marble Race in 3D with the race order |
| `screenshot-7-relic-riot.jpg` | Screenshot 7 | 1920 × 1080 JPG | Relic Riot character select |
| `icon-512.png` | Large icon (tablet/website) | 512 × 512 PNG | App emblem |
| `icon-114.png` | Small icon (tablet/website) | 114 × 114 PNG | App emblem |

Rebuild: `scripts/capture-appstore-images.mjs` (screenshots; start a local server with `PUBLIC_URL` set to the public address so the lobby shows it) and `scripts/build-appstore-art.py` (background and icons, from existing art only). The quiz screenshot uses a five-question quiz written for the capture so the question is predictable; it is the normal quiz screen.

---

## 6. Content rating questionnaire: suggested honest answers

Answer for **everything reachable** in the app, including After Hours. Use the nearest option the form offers.

| Category | Answer | Why |
|---|---|---|
| Violence (realistic) | None | No realistic violence. |
| Cartoon / fantasy violence | **Mild, infrequent** | Relic Riot: cartoon heroes and monsters "attack" with cards, take hits and fall over; no blood. Bloodmoon: a spooky social-deduction story where vampires "bite" villagers off screen; described in words, no gore. |
| Drugs, alcohol, tobacco | **Mild references to alcohol** (After Hours only) | Some After Hours prompts mention drinking, wine and hangovers. No drug use shown or encouraged. |
| Nudity | None | |
| Sex / sexual content | **Mild innuendo / suggestive humour** (After Hours only) | After Hours house rules allow innuendo and grown-up jokes; sexually explicit content is banned. |
| Intolerance | None | Slurs and jokes about groups are banned in every mode. |
| Profanity / crude humour | **Mild crude humour** (After Hours only) | No strong swear words in the written decks; players' typed text passes a filter. |
| Academic | Owner's call; suggested **No** | Trivia for fun, not curriculum learning. |
| Personal information collected / account creation | **No accounts. Yes, limited personal information** | Typed nickname, optional photo and typed answers are used inside a room; see section 7. |
| Advertisements | **No** | |
| Gambling | **No real-money gambling** (see decision F for simulated gambling) | Points only; nothing to buy or win. |
| Location detection | **No** | |
| User-generated content / user-to-user communication | **Yes** | Nicknames, typed answers and replies, drawings, optional photos and custom quizzes are shown to the other people in the same private room. Controls: text filter, Room safety report, host removal of a photo, game or player, 18+ self-declaration for After Hours. No chat, no public feed. |

---

## 7. User-data privacy answers

**"Does your app collect user data or transfer user data to third parties?"** → **Yes** (it collects limited data to run rooms; it does not sell or share it for advertising).

Privacy policy URL: `https://jambaloop-family-test.onrender.com/privacy`

Facts to answer the questionnaire with (all from the code on `main`, and stated on the privacy page):

| Data | Collected? | Purpose | Kept | Shared |
|---|---|---|---|---|
| Name / real identity | No (players type a nickname) | Show who is playing | With the room | Other players in the room |
| Email, phone, address, date of birth | No | | | |
| Photos | Optional small avatar | Show a player's face in the room | With the room; removable by host | Other players in the room |
| User content (answers, replies, drawings, custom quizzes) | Yes | Run the game | With the room; custom quizzes stay on the device that made them | Other players in the room |
| Device or other IDs | Random room and player keys generated by the server; no advertising ID | Reconnect the right player | With the room and on the device | No |
| IP address | Seen by the server and host; used briefly in memory for rate limits; **not stored with problem reports** | Security, stopping abuse | About a minute in memory; hosting logs per Render | Render (hosting) |
| App activity / diagnostics | Optional "Report a problem" form (game, device type, what happened), scrubbed of contact details and codes | Fix problems | In the server log for as long as the hosting plan keeps logs | Render (hosting) |
| Location | No | | | |
| Advertising, analytics, tracking | None | | | |
| Third parties at runtime | Render hosts the server. No third-party fonts, CDNs, analytics or ad SDKs are loaded (verified by searching every page and script on 13 December 2026). ElevenLabs audio is pre-recorded and served from Jambaloop's own files. | | | |
| Encryption in transit | Yes (HTTPS only; the TV app refuses plain HTTP) | | | |
| Deletion | Rooms are deleted from memory automatically; players can clear device data; requests to the contact address (decision C) | | | |

---

## 8. Children / COPPA answers

Depends on **decision A**. If you choose option 1 (family audience, not directed at children), the honest answers are:

- Target audience: general / family, with an adult hosting. Not designed for children to use alone.
- The app does not knowingly collect personal information from children beyond the nickname, optional photo and typed answers needed to run a room, and it collects no ages, contact details or location from anyone.
- No advertising of any kind, so no ads are directed at children.
- An 18+ After Hours mode exists, off by default, behind a host confirmation.

If you choose option 2 or 3, tell Claude first: the privacy page and listing copy need changes before submitting.

---

## 9. Release notes (version 1.5)

Amazon shows release notes only for **updates**. If 1.5 is the first version submitted, the field will not appear; keep these for the next update. Confirm the splash branch is merged before using its line.

```
- A new launch screen while Jambaloop connects to the game.
- Privacy notice, terms of use, and credits and licences pages, reachable from How to play on the TV.
- Help page: report a problem in under a minute.
```

The native package version (`versionName`, `versionCode`) is set on the 1.5 branch, not here.

---

## 10. Reviewer testing instructions

Paste into **Testing instructions** (plain text):

```
Jambaloop is a party game: the Fire TV shows the shared game screen and each player uses their own phone's web browser as a controller. No login or test account is needed. The app needs an internet connection.

To test with one person you need the Fire TV and one phone (or a second device with a web browser, such as a laptop). For games that need more players, open the same address in more browser tabs or devices.

1. Open Jambaloop on the Fire TV. The short opening can be skipped. Use the remote's arrows and Select to move around.
2. Choose Host a party. The TV shows a six-digit room code, a QR code and the website address.
3. On a phone, scan the QR code with the camera. Or open https://jambaloop-family-test.onrender.com in any browser, choose Join a party and type the code. Enter any nickname and join. A photo is optional; skip it.
4. On the TV, choose Start the party (or Skip the intro and go to the games), pick Classic Quiz, and start. Answer on the phone; watch the reveal and scores on the TV. Classic Quiz and More or Less work with one player.
5. With two players, try Bank (a higher-or-lower card game) or So Close (guess the number). With three players, try Punchline Party (write a funny reply, then vote). Marble Race is on the game shelf: each phone picks a marble, the host starts, and gravity decides the race.
6. Back button: on every screen except the home screen, Back closes the open dialog or returns to the previous screen. On the home screen it leaves the app.
7. How to play (on the home screen's top bar) opens a recorded guide with captions, and links to Help, Privacy, Terms and Licences. These pages can be read with the remote: select a section, then use Up and Down.
8. Room safety (top bar in a room) lets players report content and lets the host remove a photo, clear the game or remove a player.

After Hours (adult humour, 18+) is OFF by default. It only appears in selected party games after the host confirms that everyone playing is 18 or over. Rooms are private: joined only by code, with no chat and no public content.

The first load after a quiet period can take up to a minute while the game server wakes up. If the TV shows an offline or loading message, wait and use Retry.
```

---

## 11. Device targeting recommendation

- **Submit to Fire TV (Fire OS) only.** The package declares `minSdk 22`, so it can install on Fire OS 5 and later, but only claim the models you have actually tested.
- **Select:** the Fire TV Stick or Cube models you own and have tested (record the model and Fire OS version in RELEASE.md's acceptance table). Newer Fire OS 7 and 8 devices are the most likely to give a smooth 3D Marble Race (which model runs which Fire OS version was not verified here; the console's device list shows it).
- **Do not select Vega OS devices.** This is an Android APK; Vega OS needs a separate VPKG built with Amazon's Vega tools. The console marks Vega devices; leave them unticked. A Vega version would be a separate project.
- **Fire tablets and phones:** suggest **not targeting** them with this TV build. Players already use any phone or tablet browser; the TV app is a landscape TV shell with no touch UI.
- Older Fire OS 5 sticks (1st/2nd generation) may struggle with 3D games; target them only if tested.

---

## 12. Pricing and availability

- **Price: Free.** No in-app purchases, no ads.
- **Countries:** suggest starting with **United Kingdom** (the content is British English and UK-centred: pounds, UK trivia, Rare Find's UK study), then adding Ireland, the US, Canada, Australia and New Zealand once you are happy. Selling in the EU brings the under-16 child threshold (section 3).
- **Release date:** leave blank to go live as soon as it passes review, or set a date if you want to announce it.
- **Language:** English.

---

## 13. What to check after approval

1. Search for Jambaloop on a real Fire TV and install it from the store (not by sideloading). The store copy is signed by Amazon, so remove the old Downloader test APK first if it is installed (they cannot update each other).
2. Check the store page: icon, background, screenshots, short description cut-off at 200 characters, privacy label and rating.
3. Host a room, join with two phones, play one quiz and one party game to the end.
4. Open How to play → Privacy, Terms and Licences on the TV, and check the contact email you set appears.
5. Check Back on the home screen leaves the app, and Back in a game returns to the previous screen.
6. Keep `signed-verification.json`, the APK hash and Amazon's approval email with the release record.

## 14. Refresh the listing when these ship

Four more games and computer players are being built on other branches and are **not on `main`**. This pack describes only what is on `main` today. When they ship:

- add them to the long description's game list and, if they are visually distinct, replace or add a screenshot;
- re-check the content rating answers if any new game adds violence, adult content or new kinds of player content;
- update the privacy page if computer players or new games use any new data;
- remember that ratings change only with a new app file, and that changing listing text alone does not need a new APK.

## 15. Files in this change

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

Owner placeholders currently on public pages (the test checks this list is complete):

- `data-owner-placeholder="governing-law"` in `public/terms.html` (decision B).
