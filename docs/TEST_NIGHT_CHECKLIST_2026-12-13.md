# Test night checklist

**13 December 2026.** One evening, 4–6 people,
the Fire Stick TV and everyone's phones.
About 45–60 minutes of play,
plus 10 minutes to get ready.

This is P0 item 3 of
[the handoff audit](JAMBALOOP_HANDOFF_AUDIT_2026-12-11.md).
The aim is not to play well.
The aim is to find what goes wrong
on real phones and a real TV.

Nothing here needs any technical knowledge.
If something goes wrong, that is a result:
write it down and carry on.

---

## What's new since the last test

These are merged and live on the website:

- **Hot Potato:** someone whose phone was away
  when the game started now watches that game
  and cannot win it ([#233](https://github.com/LCBlakey24-alt/jambaloop/pull/233)).
- **Marble Race:** a marble picked by someone
  who then leaves can now be freed,
  so it doesn't race without them ([#234](https://github.com/LCBlakey24-alt/jambaloop/pull/234)).
- **Fire Stick:** a newer test app
  is ready to try ([#235](https://github.com/LCBlakey24-alt/jambaloop/pull/235)).
  From 16 December it is version 1.5,
  which also shows the Jambaloop logo
  the moment it opens.
- Phone app look, After Hours prompts,
  home screen wording and new questions
  (#236–#239).

None of this has been tried on a real
Fire Stick or real phones yet. Tonight is that test.

---

## 1. Before the night (about 10 minutes)

### The Fire Stick

Use the **1.5 test app** tonight.
Tonight is its first real-device check.

- [ ] Uninstall the old Jambaloop app first
  (this includes the 1.4 test app, if you installed it):
  **Settings → Applications →
  Manage Installed Applications →
  Jambaloop → Uninstall**.
  The new one will not install over the old one
  ("App not installed").
- [ ] In **Downloader**, go to
  `jambaloop-family-test.onrender.com/tv-test.apk`
  and install it.
  Full steps: [installing with Downloader](FIRE_STICK_DOWNLOADER_INSTALL_2026-12-12.md).
- [ ] Open Jambaloop. Check the tile shows
  the wide Jambaloop picture.
- [ ] Check the Jambaloop logo shows
  straight away when the app opens,
  with no plain blue screen first.
- [ ] Write down the Fire OS version:
  **Settings → My Fire TV → About**.
- [ ] If 1.5 won't install or won't open:
  install the old app from
  `jambaloop-family-test.onrender.com/tv.apk`
  instead, and write down that you did.

Do this 10 minutes early.
If the site has been asleep,
the first page can take up to a minute to open.

### The phones

- [ ] Any network works: home Wi-Fi,
  4G or 5G. Phones don't need
  the same Wi-Fi as the TV.
- [ ] Open `jambaloop-family-test.onrender.com`
  in the phone's browser.
- [ ] Optional: add it to the home screen.
  - **Android:** tap **Install Jambaloop**,
    or the browser's ⋮ menu → **Install app**
    (or **Add to Home screen**).
  - **iPhone:** in Safari, tap Share →
    **Add to Home Screen**.
  - Try a mix: some phones installed,
    some in the browser.
- [ ] Charge everything. Plug in the Fire Stick
  to the wall, not the TV's USB port, if you can.
- [ ] If anyone has a small phone
  (an iPhone SE or similar), bring it.
- [ ] Ask one person to make their phone's
  text **bigger** before you start, and keep it
  big all night:
  - **iPhone:** Settings → Display & Brightness →
    Text Size.
  - **Android:** Settings → Display → Font size.

### People

- [ ] Pick one **note-taker**. They play too,
  but they keep this page open.
- [ ] Pick a **host** who holds the remote.
  Ideally someone who has never hosted before.
- [ ] Ask one person **not** to read
  any game guide in advance.
- [ ] Ask Claude not to merge or deploy
  anything during the night.
  A deploy restarts the server mid-game.

### Write down at the start

- [ ] Date and start time.
- [ ] How many players.
- [ ] Fire Stick model and Fire OS version.
- [ ] Which app: 1.5 test or 1.1.
- [ ] Each phone: make and model,
  and Safari, Chrome or installed app.

No names, room codes or screenshots needed.
Call phones by type ("Samsung A52", "iPhone 13").

---

## 2. Running order

Six games, each on a different kind of game,
covering the riskiest parts from the audit.
Stay in **one room** all night.
After each game, on the results screen,
choose **Choose another game**.

| # | Game | Time |
|---|---|---|
| 1 | Classic Quiz | 5 min |
| 2 | Hot Potato | 6 min |
| 3 | Spot the Bluff | 10 min |
| 4 | Sketch Sprint | 7 min |
| 5 | Bank | 12 min |
| 6 | Marble Race | 6 min |

About 46 minutes of play,
plus a minute or two between games.

The ☐ stress tests are woven into the games
(section 3 says exactly what to do).

### Game 1 · Classic Quiz (5 min)

**Why:** the simplest start. Tests joining,
the first thing to do, timers and reveals.

**Settings:**
- Category: **Mixed Bag**
- Question difficulty: **Easy · levels 1–2**
- Questions: **5**
- Answer timer: **On**, **20 seconds**
- Question types: leave all four ticked

**Joining:**
- [ ] The host chooses **Host a party** with the remote.
- [ ] One person joins by **scanning the QR code**.
- [ ] One person joins by **typing the code**.
- [ ] One person (the late joiner) waits.
- [ ] Note how long from **Host a party**
  to the first question on screen.

**Stress tests in this game:**
- ☐ Late joiner (test A)
- ☐ Phone locks mid-question (test B)
- ☐ Everyone taps at once (test H)

### Game 2 · Hot Potato (6 min)

**Why:** just fixed so an away phone
can't win. Needs checking on real phones.

**Settings:**
- Potatoes per game: **Three potatoes**
- Potato timer: **On**
- Time per potato: **1 minute**
- Question difficulty: **Easy · levels 1–2**

**Stress tests in this game:**
- ☐ Phone away when the game starts (test C)
- ☐ The holder's phone drops (test D)

### Game 3 · Spot the Bluff (10 min)

**Why:** secret prompts. The best test of
"does anyone see what they shouldn't".
Needs at least 3 people.

**Settings:**
- Rounds: **3**
- Before voting: **Vote straight away**
- After Hours: **off** (family prompts)
- Timers: leave as they are

**Stress tests in this game:**
- ☐ Wi-Fi to mobile data (test E)
- ☐ Privacy checks (section 4)

**Swap if you have 5–6 people and time:**
**Bloodmoon** instead (needs at least 5,
takes 15–20 minutes). Same privacy checks.

### Game 4 · Sketch Sprint (7 min)

**Why:** live drawing on the phone,
typing guesses, turning the phone sideways.
Needs at least 3 people.

**Settings:**
- Rounds: **3**
- Drawing prompts: **Easy · objects and places**

**Stress tests in this game:**
- ☐ Landscape phone (test F)
- ☐ Two right guesses at once (test H)
- ☐ Small phone and big text (test G)

**Swap if drawing doesn't suit:**
**Don't Look!** (team guessing, 2+ people).

### Game 5 · Bank (12 min)

**Why:** a card game with a private deck,
turn by turn. No timers, so it's the safest
place to test the TV itself.

**Settings:**
- Winning target: **20 points**
- Jokers in the deck: **2 Jokers**

**Stress tests in this game:**
- ☐ Fire Stick remote Back (test I)
- ☐ Restart the TV app (test J)
- ☐ Someone leaves for good (test K)
- ☐ Screensaver watch (test L)

### Game 6 · Marble Race (6 min)

**Why:** watch-only race, just fixed so
a marble whose owner leaves can be freed.

**How:** **Choose another game** → **Marble Race**.
Everyone picks a different marble.

**Settings:**
- Course: **Random** (the default)

Run one race, then **Race again** for a rematch.

**Stress tests in this game:**
- ☐ Marble picked, then the phone goes (test M)
- ☐ Phone locks after picking, comes back (test N)
- ☐ Fire Stick sleep (test O)

When you're done: **Back to games night**.

---

## 3. Stress tests

Each one says what to do
and what **good** looks like.
Anything else: write it down (section 5).

"Aeroplane mode" means: swipe down
on the phone and tap the aeroplane.
It cuts Wi-Fi and data in one go.

### A · Someone joins late (Classic Quiz)

**Do:** after question 1 appears,
the late joiner joins with the code.

**Good:**
- [ ] Their phone says "You're on the list"
  and that they'll join the next lobby.
  It doesn't drop them into this quiz.
- [ ] The TV shows "1 joining next game".
- [ ] They're playing in Hot Potato.

### B · A phone locks mid-round (Classic Quiz)

**Do:** one person answers a question,
then presses the side button to lock the phone.
Wait about 30 seconds. Unlock it.

**Good:**
- [ ] The phone is back on the current
  question or reveal within a few seconds.
- [ ] Nobody had to type the code again.
- [ ] Their answer still counted.
- [ ] If it says "Reconnecting to this room…",
  that clears by itself.

If it lands on the home screen, tap
**Resume** (or **Join a party** →
**Resume a recent room**),
and write that down.

### C · Phone away when the game starts (Hot Potato)

**Do:** before the captain starts Hot Potato,
one person turns on aeroplane mode.
Wait 30 seconds. Then start.
Once the first potato is going,
they turn aeroplane mode off.

**Good:**
- [ ] Their phone says they're watching this one
  because they were away, and they're in
  the next game.
- [ ] Their seat on the TV is dimmed.
- [ ] They are never handed the potato.
- [ ] At the end they are **not** a winner
  and not in the standings.
- [ ] Everyone else plays normally.

### D · The holder's phone drops (Hot Potato)

**Do:** later in the game, whoever is holding
the potato turns on aeroplane mode.

**Good:**
- [ ] After about 20 seconds the TV says
  they appear disconnected and offers
  **Move potato to another player**.
- [ ] The host presses it with the remote.
  The potato moves to someone else.
- [ ] When the phone comes back, it says
  the host moved the potato and they can
  rejoin the next turn.

### E · Wi-Fi to mobile data (Spot the Bluff)

**Do:** while replies are being written,
one person turns **Wi-Fi off**
(leave mobile data on).

**Good:**
- [ ] The phone carries on within about
  10 seconds, on the same screen.
- [ ] Anything they had already sent is kept.
- [ ] Nobody had to type the code again.

Turn Wi-Fi back on afterwards and check again.

### F · Landscape phone (Sketch Sprint)

**Do:** the artist turns their phone sideways
while drawing, then back. One guesser plays
the whole game sideways.

**Good:**
- [ ] The drawing isn't wiped.
- [ ] The drawing area and buttons all fit.
  Nothing hidden off the edge.
- [ ] The guess box and **Guess** button
  stay visible when the keyboard is up.

### G · Small phone and big text (all games)

**Do:** the person with big text
(and the small phone, if you have one)
says out loud if anything doesn't fit.

**Good:**
- [ ] Every button can be read and tapped.
- [ ] No words cut off or overlapping.
- [ ] They never have to scroll sideways.

Note which game and screen if not.

### H · Two people tap at the same moment

**Classic Quiz:** on a count of three,
everyone taps their answer at once.

**Sketch Sprint:** two guessers send
the right word at the same moment.

**Good:**
- [ ] Every tap counts once.
- [ ] Nobody scores twice.
- [ ] The game moves on once, not twice.
- [ ] In Sketch Sprint both get credit,
  and the artist's points go up once.

### I · Fire Stick remote Back (Bank)

**Do:** open a guide or a pop-up on the TV
(for example the game guide). Press **Back** once.
Later, on the normal game screen, press **Back** once.

**Good:**
- [ ] The first Back closes the guide or pop-up
  and stays in the room.
- [ ] After the second Back: the room is not lost.
  If it left the app, open Jambaloop again.
  It should go straight back to the same room.
- [ ] The phones keep playing throughout.

### J · Restart the TV app (Bank)

**Do:** in the middle of Bank, on the Fire Stick:
**Settings → Applications →
Manage Installed Applications →
Jambaloop → Force stop**.
Then open Jambaloop again.

**Good:**
- [ ] It opens straight back into the same room.
- [ ] Same game, same scores,
  same person's turn.
- [ ] The phones carry on without rejoining.
- [ ] Note roughly how many seconds it took.

### K · Someone leaves for good (Bank)

**Do:** near the end of Bank, one person
closes the browser (or the app) and turns on
aeroplane mode. They sit out the rest of Bank.

**Good:**
- [ ] When it's their turn, after a short wait,
  the TV offers **End disconnected turn**.
- [ ] The host presses it. The game carries on.
- [ ] Their saved points stay on the board.
- [ ] If they were the captain, after about
  2 minutes another phone becomes captain.

**Then:** before Marble Race, they come back:
open the site → **Join a party** →
**Resume a recent room**.

- [ ] They're back in with the same name.

### L · Screensaver watch (Bank)

**Do:** nobody touches the remote
for the whole of Bank.

**Good:**
- [ ] No Fire Stick screensaver appears
  while Jambaloop is open.

If one does, note the time and press a button
to wake it. Check the room is still there.

### M · Marble picked, then the phone goes (Marble Race)

**Do:** one person picks a marble,
then turns on aeroplane mode.
Wait about 30 seconds.

**Good:**
- [ ] Their row on the TV says **Away**.
- [ ] The TV shows a **Free** button on that row.
- [ ] The host frees it with the remote.
- [ ] Someone else can now pick that marble
  (or leave it free).
- [ ] When the phone comes back, it says
  their marble was freed and to pick again.
  They can pick a free marble and race.

If nobody presses **Free**, it should free itself
after about 2 minutes.

### N · Lock after picking, come back (Marble Race)

**Do:** for the **Race again** heat,
one person picks a marble, then locks the phone
for about 30 seconds. **Don't** press Free.
Unlock it.

**Good:**
- [ ] They still have their marble.
- [ ] They race in that heat.
- [ ] The TV and every phone show
  the same finishing order.

### O · Fire Stick sleep (Marble Race)

**Do:** at the end, on the results screen,
hold the remote's **Home** button →
**Sleep**. Wait a minute. Wake the Stick.

**Good:**
- [ ] Jambaloop comes back to the same room.
- [ ] Phones are still in, perhaps after
  a short "Reconnecting to this room…".

If it opens the Jambaloop home screen instead,
write that down, with the Fire OS version.

---

## 4. Privacy checks

Ask everyone to keep an eye out all night.
If any of these happens, it's the most
important thing to write down.
Don't photograph secret roles or prompts.

**The TV must never show, before the reveal:**
- [ ] The Spot the Bluff prompt. The TV should
  only say one of you can't see it.
- [ ] Who the bluffer is.
- [ ] The Sketch Sprint word.
- [ ] Any card still in the Bank deck.
- [ ] The quiz answer (until it's revealed).
- [ ] Bloodmoon roles, if you play it.

**Your phone must never show
someone else's secret:**
- [ ] The bluffer's phone must **not**
  show the prompt.
- [ ] Guessers' phones must **not**
  show the Sketch Sprint word.
- [ ] Nobody else's phone shows
  that you are the bluffer.
- [ ] In Bank, only the person whose turn it is
  can choose.

**Also watch for:**
- [ ] Anything secret shown for a second
  when a phone is unlocked, turned or reconnected.
- [ ] Anyone finishing much faster than others
  in a way that gives away a secret role.

---

## 5. When something goes wrong

If the **Report a problem** link is there
on the screen, use it.
Otherwise, the note-taker writes it here.

For each problem, write five things:

- **Game:** e.g. Hot Potato, 2nd potato
- **Device:** e.g. iPhone 13, Safari; or the TV
- **What you did:** e.g. locked the phone
  for 30 seconds
- **What happened:** e.g. came back
  to the join screen
- **Time:** e.g. 19:42

Also put a star (★) by anything that
**stopped the game** for everyone.

No room codes, names, answers or
pictures of secret screens needed.

### Problems

1. Game:
   Device:
   Did:
   Happened:
   Time:
2. Game:
   Device:
   Did:
   Happened:
   Time:
3. Game:
   Device:
   Did:
   Happened:
   Time:

(Add more as needed.)

### Quick log per game

For each game, jot down:
- how long it took,
- the first moment anyone asked
  "what do I do now?", and on which screen.

- Classic Quiz:
- Hot Potato:
- Spot the Bluff:
- Sketch Sprint:
- Bank:
- Marble Race:

---

## 6. Three questions at the end

Ask everyone. One word answers are fine.

1. **Was the first thing to do clear?**
   (When you joined, and at the start
   of each game.)
2. **Did your phone recover**
   when something went wrong?
3. **Would you play it again?**
   Which game first?

Answers:

-
-
-

---

## 7. After the night

- [ ] Send the notes to Claude in a new message.
  A photo of a paper copy is fine too,
  or just type what you remember.
- [ ] Include the Fire Stick app version
  (1.5 test or 1.1) and the Fire OS version.
- [ ] Nothing needs to be technical.
  "The quiz froze on Gran's phone after
  she locked it" is perfect.

Claude will turn each problem into a fix
with a test, and tell you what's
fixed, what's live and what still needs
another real test.
