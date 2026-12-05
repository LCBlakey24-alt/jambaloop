// ============================================================================
//  NOT RECORDED. STAGED SCRIPTS ONLY. NOTHING LOADS THIS FILE AT RUNTIME.
// ============================================================================
// The next ElevenLabs batch, written and reviewed on 1 December 2026 for when
// the allowance resets on 26 December 2026. The recording plan, with exact
// commands and credit estimates, is docs/ELEVENLABS_STAGED_2026-12-26.md.
//
// No line here has an mp3 or caption timings, so no page, pool or trigger may
// use it (test/voice-batch-b.test.js enforces this). Lines reach the TV only
// through `scripts/generate-duo-voices.mjs --staged=<group>`, which records a
// take and only then copies the line into public/host-calls-2026-12-26.js.
//
// Rules, as for every host line: original copy in British English; no real
// living people and no impressions; each line describes only what the whole
// room can see on the TV at that moment; it never names a player, reads
// anything a player typed, or hints at a role, answer, hand, deck or ballot
// before its public reveal; finale lines never say who won.
//
// `stagedFamily` lines are family-safe and deepen pools that already exist.
// `stagedAfterHours` lines are for adults (18+), written to the house rules at
// the top of after-hours.js: grown-up life, dark humour and innuendo are in;
// slurs, anything sexually explicit, real living people and jokes at the
// expense of victims of real atrocities are out. The joke is the situation,
// never a group of people. They play only in an After Hours room, in one of
// the six After Hours games (`hostPoolFor` in public/duo-scripts.js); a Family
// room never hears them, and an After Hours room hears the family line for any
// moment whose adult lines are not recorded yet.

export const stagedStatus = 'NOT RECORDED';

/** Family lines: more variants for every regular pool. Keys follow public/duo-scripts.js. */
export const stagedFamily = {
  reactions: {
    nobody: [
      ['max', '[surprised] Nobody! That question had everyone fooled.'],
      ['poppy', "[laughs] Zero correct. Let's pretend that never happened."],
      ['max', '[amused] Not one of you. I blame the question.'],
    ],
    everybody: [
      ['poppy', '[delighted] Everyone got it! You lot are on form.'],
      ['max', '[cheerfully] A full set of right answers. Lovely.'],
      ['poppy', '[playfully] All correct! Somebody turn up the difficulty.'],
    ],
    onlyone: [
      ['max', '[impressed] Just one correct answer. Quietly brilliant.'],
      ['poppy', "[gasps] A single right answer! Who's the clever clogs?"],
      ['max', '[playfully] One out of the whole room. Not bad at all.'],
    ],
    streak: [
      ['max', "[excited] Another hat-trick! Somebody can't stop getting them right."],
      ['poppy', '[impressed] Three in a row for someone. Very tidy.'],
      ['max', '[playfully] Three straight! Keep an eye on that one.'],
    ],
    noanswers: [
      ['max', '[surprised] No answers at all? The clock wins that one.'],
      ['poppy', "[playfully] Silence! Did everyone's phone fall asleep?"],
    ],
    final: [
      ['poppy', '[excited] Here comes the final question. Everything to play for!'],
      ['max', '[tense] The final question. Phones ready.'],
    ],
    knockedout: [
      ['max', '[sympathetic] Out of hearts. Thanks for playing, and stick around!'],
      ['poppy', "[gasps] And that's a knockout! Somebody's hearts are all gone."],
    ],
    halfway: [
      ['poppy', '[cheerfully] Halfway through! Plenty still to play for.'],
      ['max', "[warmly] That's half the questions done. Here comes the second half."],
    ],
  },
  /** Knockout at ringside: each take is Baz, then Clive. */
  knockout: {
    nobody: [
      [['baz', '[shouting] Nobody laid a glove on that one!'], ['clive', '[gruff] Tough question. Tough crowd.']],
      [['baz', '[excited] All of them caught napping!'], ['clive', '[chuckles] Back to the gym, the lot of them.']],
    ],
    everybody: [
      [['baz', '[excited] Everybody slips that punch!'], ['clive', '[impressed] Good defence all round.']],
      [['baz', '[shouting] Not one of them goes down!'], ['clive', '[gruff] Fit as fiddles, this lot.']],
    ],
    onlyone: [
      [['baz', '[amazed] Only one fighter landed that!'], ['clive', '[impressed] Class shows in the end.']],
      [['baz', '[excited] One right answer, and what a shot it was!'], ['clive', '[gruff] The rest were swinging at thin air.']],
    ],
    knockedout: [
      [['baz', '[shouting] Down goes another one! It is all over for them!'], ['clive', '[sympathetic] No shame in it. Good effort.']],
      [['baz', '[dramatic] Out of hearts and out of the fight!'], ['clive', '[gruff] They will be back stronger.']],
    ],
    decider: [
      [['baz', '[tense] It all comes down to this. One question decides it!'], ['clive', '[quiet] Stay calm. Trust your gut.']],
      [['baz', '[serious] The decider! The closest number wins the bout!'], ['clive', '[gruff] No room for nerves now.']],
    ],
    levelup: [
      [['baz', '[excited] The questions step up a weight class!'], ['clive', '[chuckles] Now we find out who has trained.']],
      [['baz', '[shouting] Up a level! The punches get heavier!'], ['clive', '[gruff] Keep that guard up.']],
    ],
    firstround: [
      [['baz', '[amazed] Three questions! That is the quickest win possible!'], ['clive', '[chuckles] I barely had my tea.']],
      [['baz', '[shouting] Done and dusted in three!'], ['clive', '[gruff] Clinical. Absolutely clinical.']],
    ],
    halfway: [
      [['baz', '[excited] We are halfway through this contest!'], ['clive', '[gruff] Plenty of rounds left yet.']],
      [['baz', '[serious] Halfway, and still all to play for!'], ['clive', '[quiet] Pace yourselves.']],
    ],
    noanswers: [
      [['baz', '[surprised] No answers at all! Nobody threw a punch!'], ['clive', '[gruff] You have to swing to land one.']],
      [['baz', '[amazed] Every corner silent! Not a single answer!'], ['clive', '[chuckles] Shy fighters tonight.']],
    ],
    streak: [
      [['baz', '[excited] Three in a row! What a flurry!'], ['clive', '[impressed] Combination punching. Lovely.']],
      [['baz', '[shouting] Another hit, and another! That is three straight!'], ['clive', '[gruff] Somebody is in the zone.']],
    ],
    winner: [
      [['baz', '[shouting] The last one standing! We have a champion!'], ['clive', '[warmly] Well fought. Well deserved.']],
      [['baz', '[excited] The final bell rings, and there is our winner!'], ['clive', '[impressed] Never stopped swinging.']],
    ],
    opening: [
      [['baz', '[excited] Gloves on, phones up! Round one!'], ['clive', '[gruff] Protect yourselves at all times.']],
      [['baz', '[shouting] Seconds out! Here we go!'], ['clive', "[chuckles] Let's see who's still standing at the end."]],
    ],
  },
  /** Quiz Race: Vince in the commentary box. */
  race: {
    start: [['vince', "[shouting] And they're off! Phones at the ready!"], ['vince', '[fast, excited] Lights out, and away we go!']],
    lead: [['vince', "[shouting] There's a new leader! What a drive!"], ['vince', "[excited] They've nipped into first place!"]],
    close: [['vince', '[fast, excited] Nose to tail at the front! Tense stuff!'], ['vince', '[shouting] Nothing between the top two! Nothing!']],
    ram: [['vince', "[shouting] Crunch! That's a proper nudge!"], ['vince', "[laughs] Bumped from behind! That's racing!"]],
    boost: [['vince', "[shouting] Boost engaged! They're away!"], ['vince', '[fast, excited] Zoom! That boost was well timed!']],
    miss: [['vince', '[laughs] A nudge at nothing! The road was clear!'], ['vince', '[amused] Missed them completely! Back to the answers!']],
    fire: [['vince', '[shouting] Five right in a row! That kart is ablaze!'], ['vince', '[excited] What a streak! Flames out the back!']],
    blocked: [['vince', '[shouting] Shield up! That bump bounces off!'], ['vince', '[excited] Blocked! That shield was worth having!']],
    turbo: [['vince', "[excited] Three in a row! The turbo's ready!"], ['vince', "[shouting] Turbo charged! Somebody's on a roll!"]],
    sprint: [['vince', '[shouting] The final stretch! Give it everything!'], ['vince', '[fast, excited] Here comes the finish! Flat out now!']],
    finish: [['vince', '[shouting] Across the line! What a race that was!'], ['vince', '[excited] The chequered flag! Brilliant driving!']],
  },
  /** Bloodmoon: Count Vesper names only public developments. */
  vesper: {
    roles: [['vesper', '[ominous] Your phones hold your secrets now. Guard them well.'], ['vesper', '[whispers] Look, learn, and say nothing. Hollowmere is listening.']],
    night: [['vesper', '[ominous] Night falls on Hollowmere. Lock your doors.'], ['vesper', '[whispers] The moon rises. Eyes closed, everyone.']],
    bitten: [['vesper', '[sorrowfully] Morning breaks, and one villager is missing.'], ['vesper', '[ominous] The night was hungry. One fewer at breakfast.']],
    safe: [['vesper', '[surprised] Everyone wakes! The night passed quietly.'], ['vesper', '[amused] Not a single bite. The vampires must be on a diet.']],
    day: [['vesper', '[dramatic] Daylight, Hollowmere. Who among you is lying?'], ['vesper', '[curious] The sun is up. Share your suspicions.']],
    vote: [['vesper', '[ominous] Time to choose. Vote on your phone.'], ['vesper', '[dramatic] The village must decide. Who do you accuse?']],
    caught: [['vesper', '[triumphant] A vampire unmasked! Well done, Hollowmere.'], ['vesper', '[impressed] You found one! The night just got safer.']],
    wrong: [['vesper', '[sorrowfully] An innocent villager. The vampires are smiling.'], ['vesper', '[ominous] Wrong choice. Somewhere, a vampire laughs.']],
    nobody: [['vesper', '[amused] No decision at all. The vampires thank you.'], ['vesper', '[ominous] The village could not agree. Night is coming.']],
    onevampire: [['vesper', '[whispers] Just one vampire remains. Alone, and very hungry.'], ['vesper', '[ominous] One vampire left in Hollowmere. Find it.']],
    village: [['vesper', '[triumphant] The vampires are gone! Hollowmere is saved!'], ['vesper', '[warmly] Dawn belongs to the villagers. Well played.']],
    vampires: [['vesper', '[ominous] The vampires rule Hollowmere now.'], ['vesper', '[dramatic] The village has fallen. The night wins.']],
  },
  board: {
    corner: [['poppy', '[cheerfully] A corner landing! Power-up earned.'], ['max', '[excited] Bang on the corner square!']],
    junction: [['max', '[curious] Junction time. Short cut or long road?'], ['poppy', '[playfully] Choose your path wisely!']],
    fifty: [['poppy', '[cheerfully] Fifty-fifty played! Two wrong answers gone.'], ['max', '[playfully] Half the options vanish. Handy!']],
    skip: [['max', "[cheerfully] Question swapped! Here's a fresh one."], ['poppy', "[playfully] Didn't fancy that one? New question!"]],
    points: [['poppy', '[excited] Double points are armed!'], ['max', '[tense] Double points on this. No pressure.']],
    half: [['max', "[amused] Ooh, a rival's points are halved. Ruthless!"], ['poppy', "[gasps] Halved! Somebody's playing tough."]],
    finish: [['poppy', "[excited] They've reached the centre! What a race!"], ['max', "[delighted] Into the middle! That's the finish!"]],
  },
  wayoff: {
    out: [['max', "[sympathetic] The furthest guess goes. That's the end for them."], ['poppy', '[mock sad] Way off! Off you go.']],
    finaltwo: [['poppy', '[tense] Two left! The closer guess stays in.'], ['max', '[dramatic] The final two. One more number decides it.']],
    winner: [['max', '[cheerfully] The last one standing! Never way off.'], ['poppy', '[delighted] Our winner! Close when it counted.']],
  },
  catchup: {
    target: [['poppy', '[excited] The runners have set their score. Chasers, catch it!'], ['max', "[tense] There's the target. Can the chasers get there?"]],
    caught: [['max', '[excited] Caught! The chasers did it!'], ['poppy', '[gasps] Got them! What a chase.']],
    escaped: [['poppy', '[delighted] They got away! Well run.'], ['max', '[impressed] The chasers fall short! Runners win.']],
  },
  close: {
    exact: [['poppy', '[amazed] Spot on! The exact number!'], ['max', '[impressed] Not one out! A perfect guess.']],
    tie: [['max', '[surprised] A tie for closest! Great guessing.'], ['poppy', '[cheerfully] Joint closest! Nothing to split them.']],
  },
  moments: {
    potato: {
      start: [['max', '[excited] The potato is hot! Answer fast and pass it on.'], ['poppy', "[playfully] Here comes the potato. Don't hold on too long!"]],
      minute: [['poppy', '[tense] One minute left! Keep it moving.'], ['max', '[urgent] Sixty seconds! Pass that potato!']],
      twenty: [['max', "[urgent] Twenty seconds! Who's holding it?"], ['poppy', '[tense] Twenty seconds to go! Hot, hot, hot!']],
      burned: [['poppy', "[laughs] Time's up! That potato is well done."], ['max', '[amused] Burned! Somebody needs oven gloves.']],
    },
    funny: {
      write: [['max', '[cheerfully] Write your funniest answer. No pressure!'], ['poppy', '[playfully] Phones out, comedians. Make us laugh.']],
      final: [['poppy', '[excited] Last round! Every vote counts double.'], ['max', '[dramatic] Final round, double points. Bring your best.']],
      vote: [['max', '[playfully] All the answers are in. Vote for your favourite.'], ['poppy', '[cheerfully] Voting time! Which one made you laugh?']],
      landslide: [['max', '[amazed] Every vote! The whole room agrees.'], ['poppy', '[delighted] A clean sweep! What a winner.']],
      tie: [['poppy', "[laughs] A tie! The room can't split them."], ['max', '[amused] Level pegging! Equally funny.']],
      votes: [['max', '[cheerfully] Here are the results. Take a bow, writers.'], ['poppy', '[excited] Votes in! Time to unmask the comedians.']],
    },
    tracks: {
      start: [['poppy', "[excited] The trolley's coming! Build your track."], ['max', '[dramatic] A runaway trolley! Defend your side.']],
      sabotage: [['max', '[mischievously] Sabotage time. Make the other track hard to spare.'], ['poppy', '[playfully] Be sneaky. Add something to the other track.']],
      judge: [['poppy', '[tense] Over to the Driver. Make your case.'], ['max', "[curious] Driver, you've heard both sides. Choose."]],
      lever: [['max', '[dramatic] The lever is pulled!'], ['poppy', '[gasps] The Driver has decided. Off it goes!']],
    },
    bluff: {
      write: [['poppy', '[playfully] Answer the question. Bluffer, keep calm.'], ['max', '[curious] Write your answer. One of you is improvising.']],
      vote: [['max', '[curious] Which answer is the bluff? Vote now.'], ['poppy', '[playfully] Spot the fake! Cast your vote.']],
      caught: [['poppy', '[delighted] Caught! Bluffer found.'], ['max', '[impressed] Rumbled! Great detective work.']],
      escaped: [['max', '[amazed] The bluffer got away with it!'], ['poppy', '[laughs] Nobody spotted the fake. Sneaky!']],
    },
    samepage: {
      write: [['max', '[cheerfully] Think like the room. Write your answer.'], ['poppy', '[playfully] Match as many people as you can!']],
      all: [['poppy', '[amazed] Everyone said the same thing!'], ['max', '[delighted] One answer, the whole room. Brilliant.']],
      none: [['max', '[laughs] Nobody matched anybody! Wonderful.'], ['poppy', '[amused] All different! What a varied bunch.']],
      big: [['poppy', '[impressed] A big crowd on one answer.'], ['max', '[cheerfully] Lots of you matched there. Lovely.']],
    },
    spotlight: {
      contestant: [['poppy', '[warmly] Into the spotlight you go.'], ['max', '[cheerfully] A new contestant steps up.']],
      expert: [['max', "[curious] Here's our expert. What do you reckon?"], ['poppy', '[playfully] Expert, share your wisdom.']],
      over: [['poppy', '[tense] The advice is in. Contestant, decide.'], ['max', '[whispers] Trust the advice, or go it alone?']],
      right: [['max', '[delighted] Correct! Lovely stuff.'], ['poppy', "[excited] That's right! The spotlight shines bright."]],
      wrong: [['poppy', '[sympathetic] Not quite. Better luck next time.'], ['max', '[wincing] Wrong answer. So close.']],
    },
    brain: {
      level: [['poppy', '[cheerfully] The first rung. Nice and steady.'], ['max', "[warmly] Let's start climbing. First puzzle."]],
      top: [['max', '[dramatic] The very top of the ladder. Last puzzle!'], ['poppy', '[tense] The final rung. The hardest one.']],
      allright: [['poppy', '[delighted] Everyone solved it! Clever climbers.'], ['max', '[impressed] All correct. Up you all go.']],
      nobody: [['max', '[sympathetic] Nobody got that one. A real brain teaser.'], ['poppy', '[surprised] Not a single solve! Tricky.']],
      out: [['poppy', '[sympathetic] No lives left. Off the ladder.'], ['max', '[warmly] Out of lives. A good climb, though.']],
      last: [['max', '[tense] Only one climber left! How high can they go?'], ['poppy', '[excited] One climber remains. Keep going!']],
    },
    top: {
      poll: [['max', '[cheerfully] Pick your favourite. Be honest!'], ['poppy', '[playfully] Choose the answer you like best.']],
      guess: [['poppy', '[curious] Which answer did most people pick? Guess now.'], ['max', "[playfully] Predict the room's top pick."]],
      unanimous: [['poppy', '[amazed] Everyone picked the same! Unanimous.'], ['max', '[impressed] The whole room agrees!']],
      tie: [['max', '[surprised] Two answers level at the top!'], ['poppy', "[cheerfully] Joint favourites! Can't split them."]],
      clear: [['poppy', "[excited] There's the favourite!"], ['max', '[cheerfully] A clear top answer. Did you guess it?']],
    },
    rare: {
      write: [['max', '[curious] Think of something nobody else will.'], ['poppy', '[playfully] Go rare! Avoid the obvious.']],
      review: [['poppy', "[curious] Let's check a few answers."], ['max', '[amused] Some unusual ones there. Checking now.']],
      unique: [['max', '[delighted] Totally unique! Lovely thinking.'], ['poppy', '[excited] One of a kind! Nobody else went there.']],
      shared: [['poppy', '[amused] Great minds, all thinking alike.'], ['max', '[cheerfully] Everyone shared answers. Nothing rare this time.']],
    },
    sketch: {
      draw: [['poppy', '[cheerfully] Artist, pick up your pen!'], ['max', '[excited] Time to draw. Everyone else, guess!']],
      first: [['max', '[excited] First right guess!'], ['poppy', '[delighted] Somebody got it! Keep guessing.']],
      nobody: [['max', '[amused] Nobody guessed it. A masterpiece, clearly.'], ['poppy', '[laughs] No correct guesses! Let us see what it was.']],
      cracked: [['poppy', '[impressed] Everyone got it quickly! Great drawing.'], ['max', '[delighted] Guessed in no time! What an artist.']],
    },
    wheel: {
      spin: [['max', '[cheerfully] Here we go, round it goes!'], ['poppy', '[curious] Where will the wheel stop?'], ['max', '[playfully] Spin! Come on, something nice.']],
    },
    dice: {
      triple: [['poppy', '[excited] Triple points! Big question.'], ['max', '[dramatic] Times three! This one really matters.']],
      double: [['max', '[cheerfully] Double points this time.'], ['poppy', '[playfully] Doubled! Worth getting right.']],
      single: [['poppy', '[cheerfully] A single. Nice and calm.'], ['max', '[amused] Just a single. Steady as she goes.']],
    },
    showdown: {
      lead: [['max', '[excited] A new team takes the lead!'], ['poppy', '[impressed] The lead changes hands!']],
      level: [['poppy', '[tense] The teams are level!'], ['max', '[excited] Scores tied! Anything can happen.']],
    },
    pause: {
      paused: [['max', '[cheerfully] Paused. Back in a moment.'], ['poppy', '[playfully] Time out! Grab a drink.']],
      resumed: [['poppy', "[cheerfully] We're back! Let's go."], ['max', "[warmly] And we're off again."]],
    },
    shade: {
      clue: [['max', "[curious] Here's the first clue. Find the colour."], ['poppy', '[playfully] One word, one colour. Where is it?']],
      final: [['poppy', '[tense] Last clue! Final guesses.'], ['max', '[curious] One more clue. Make it count.']],
      bullseye: [['max', '[amazed] Bullseye! Right on the colour.'], ['poppy', '[delighted] Exactly the right shade!']],
      near: [['poppy', '[cheerfully] So close! Lovely guessing.'], ['max', '[warmly] Near the mark. Points on the board.']],
      miles: [['max', '[laughs] Miles off! That colour was hiding.'], ['poppy', '[surprised] Nowhere near! A sneaky shade.']],
    },
    look: {
      speak: [['poppy', '[cheerfully] Words only! No actions.'], ['max', '[playfully] Talk it through. Hands down!']],
      act: [['max', '[playfully] Act it out. No talking!'], ['poppy', '[excited] Silent round! Show us.']],
      both: [['poppy', '[excited] Talk and act! Anything but the word.'], ['max', "[cheerfully] Everything goes this round. Just don't say it!"]],
      haul: [['max', '[amazed] What a haul of words!'], ['poppy', '[delighted] That team was on fire!']],
      blank: [['poppy', '[sympathetic] None this time. Tricky words.'], ['max', '[amused] Zero! The words won that round.']],
    },
    grid: {
      big: [['max', '[tense] The six hundred tile! Big moment.'], ['poppy', '[excited] Top tile! The biggest points on the board.']],
      right: [['poppy', '[delighted] Correct! Big points!'], ['max', "[impressed] That's right! Bold and brilliant."]],
      wrong: [['max', "[sympathetic] Wrong, I'm afraid. Brave choice."], ['poppy', '[wincing] Not quite! Those points get away.']],
      timeout: [['poppy', '[surprised] Out of time on that tile!'], ['max', '[amused] The clock beat everyone there.']],
    },
    moreless: {
      open: [['poppy', '[curious] Two answers. Which is more?'], ['max', '[cheerfully] More or less? Make your call.']],
      allright: [['max', '[impressed] Everyone right! Nicely judged.'], ['poppy', '[cheerfully] A full house of right answers!']],
      out: [['poppy', '[sympathetic] A few of you are out.'], ['max', '[wincing] Wrong side. Off to the sidelines.']],
      reprieve: [['max', '[relieved] Everyone wrong, so everyone stays!'], ['poppy', '[laughs] Nobody goes! What luck.']],
      lastone: [['poppy', '[excited] One player left! What a finish.'], ['max', '[impressed] The last one standing!']],
      shared: [['max', '[warmly] They share the win!'], ['poppy', '[cheerfully] A shared finish! Lovely.']],
    },
    floor: {
      second: [['poppy', '[warmly] And now, the second speaker.'], ['max', '[cheerfully] Over to the other side.']],
      vote: [['max', '[curious] Who convinced you? Vote now.'], ['poppy', '[cheerfully] Audience, cast your votes.']],
      tie: [['max', '[surprised] A tie! Nobody wins the floor.'], ['poppy', '[amused] Perfectly split. How diplomatic.']],
      landslide: [['poppy', '[amazed] Every vote! What a speech.'], ['max', '[impressed] A unanimous win! Brilliant arguing.']],
      close: [['max', '[tense] Won by one vote!'], ['poppy', '[excited] So close! Just one vote in it.']],
      verdict: [['poppy', '[cheerfully] The room has decided. A clear winner!'], ['max', '[warmly] A convincing win. Well spoken.']],
    },
    bank: {
      banked: [['max', '[cheerfully] Banked! Safe at last.'], ['poppy', '[warmly] Points in the bank. Smart.'], ['max', '[relieved] Tucked away nicely.']],
      bust: [['poppy', '[gasps] Oh! The run is lost.'], ['max', '[sympathetic] Wrong call. Bye bye, run.'], ['poppy', '[wincing] Ooh, that run slipped away.']],
      joker: [['max', '[gasps] The Joker! Everything gone!'], ['poppy', '[dramatic] Joker! Bank and run wiped out.']],
      streak: [['poppy', '[excited] Four correct! Bank or carry on?'], ['max', '[tense] A big run. Do you dare?']],
      stretch: [['max', '[tense] The final stretch! Nearly there.'], ['poppy', '[excited] So close to the target now!']],
    },
    // Relic Riot has heroes and monsters (rules original-2026-12-05), so no call names everyone a hero.
    relic: {
      start: [['max', '[excited] Heroes and monsters, enter the arena!'], ['poppy', '[cheerfully] Cards dealt. Let the riot begin!']],
      down: [['poppy', '[gasps] Someone falls!'], ['max', '[sympathetic] Out of the arena. Brave fight.']],
      storm: [['poppy', '[dramatic] The storm is here!'], ['max', "[tense] Storm's rising! Everyone takes damage."]],
    },
    circuit: {
      start: [['poppy', '[cheerfully] Cards are dealt. Match the colour!'], ['max', "[excited] Let's play Colour Circuit!"]],
      lastcard: [['max', '[excited] One card left!'], ['poppy', '[tense] Last card! Stop them!']],
      surge: [['poppy', '[gasps] A Surge! Four more cards!'], ['max', '[wincing] Ouch! Four extra cards.']],
    },
    /** As the final scores arrive. Never names or hints at the winner. */
    finale: {
      classic: [['max', "[cheerfully] That's the quiz done! Final scores coming up."], ['poppy', "[excited] Pens down! Let's see how everyone did."]],
      wheel: [['poppy', '[cheerfully] The wheel stops for the last time! Final scores.'], ['max', "[warmly] That's the last spin. Here's how it went."]],
      dice: [['max', '[cheerfully] The last roll is done. Final scores!'], ['poppy', "[playfully] Dice down! Let's see the totals."]],
      punchline: [['poppy', "[laughs] That's the last joke! Final scores."], ['max', "[cheerfully] What a funny lot. Let's see the results."]],
      cards: [['max', '[cheerfully] The last blank is filled. Final scores!'], ['poppy', '[playfully] Cards away! Here come the results.']],
      tracks: [['poppy', '[relieved] The trolley has stopped. Final scores!'], ['max', "[amused] Last lever pulled. Let's see the results."]],
      bluff: [['max', '[cheerfully] No more bluffing! Final scores.'], ['poppy', '[playfully] All the fibs are out. Here are the results.']],
      showdown: [['poppy', "[excited] That's the Showdown done! Team scores!"], ['max', "[cheerfully] Full time! Let's see the teams."]],
      samepage: [['max', '[warmly] What a lot of matching minds. Final scores!'], ['poppy', "[cheerfully] That's the game! Who matched the most?"]],
      spotlight: [['poppy', '[cheerfully] The spotlight switches off. Final scores!'], ['max', "[warmly] That's every contestant. Here are the results."]],
      brain: [['max', '[cheerfully] The ladder is climbed! Final scores.'], ['poppy', "[impressed] What clever climbing. Here's how it went."]],
      topanswers: [['poppy', "[cheerfully] That's the last poll! Final scores."], ['max', "[warmly] How well do you know each other? Let's see."]],
      rare: [['max', '[cheerfully] The last rare find! Final scores.'], ['poppy', "[playfully] Let's count up the treasures."]],
      soclose: [['poppy', "[cheerfully] That's the final guess! Who was nearest?"], ['max', '[warmly] All the numbers are in. Final scores.']],
      catchup: [['max', '[excited] The chase is over! Final result.'], ['poppy', "[cheerfully] What a chase! Let's see how it ended."]],
      shade: [['poppy', "[cheerfully] That's the final shade! Let's see the scores."], ['max', '[warmly] What a colourful game. Here are the results.']],
      dontlook: [['max', "[cheerfully] Eyes open! That's the game."], ['poppy', '[laughs] No more looking away! Final scores.']],
      sketch: [['poppy', '[cheerfully] The last drawing is done! Final scores.'], ['max', '[warmly] What an art show. Here are the results.']],
      moreless: [['max', "[cheerfully] That's the last question! Final results."], ['poppy', "[playfully] More or less, that's the game! Scores."]],
      gridgambit: [['poppy', '[cheerfully] The grid is cleared! Final scores.'], ['max', "[warmly] Every tile picked. Let's see the totals."]],
      debate: [['max', '[cheerfully] The final verdict is in! Scores, please.'], ['poppy', '[warmly] What a lot of good arguments. Final scores.']],
      bank: [['poppy', "[cheerfully] The target's been reached! That's Bank."], ['max', "[warmly] Cards away. That's the game of Bank."]],
      relicriot: [['max', "[dramatic] The arena falls quiet. That's the game!"], ['poppy', "[cheerfully] What a battle! That's Relic Riot."]],
      colourcircuit: [['poppy', "[cheerfully] The last card is played! That's the game."], ['max', '[warmly] All the colours are done. What a game!']],
    },
    /** After the title sting, for games without an opening call. */
    kickoff: {
      classic: [['poppy', '[excited] Phones ready! Here comes the first question.'], ['max', "[cheerfully] Let's get this quiz started!"]],
      wheel: [['max', "[excited] Let's spin the wheel and get started!"], ['poppy', '[cheerfully] Here we go! First spin coming up.']],
      dice: [['poppy', "[excited] Let's roll the dice!"], ['max', '[cheerfully] First roll coming up. Good luck!']],
      soclose: [['max', '[cheerfully] Get your guessing heads on. Closest wins!'], ['poppy', "[excited] Numbers ready! Let's see who gets close."]],
      wayoff: [['poppy', "[tense] Stay close to stay in. Let's go!"], ['max', "[cheerfully] Way Off begins! Don't be the furthest."]],
      showdown: [['max', "[excited] Teams ready! Let's have a Showdown."], ['poppy', "[cheerfully] It's team against team. Here we go!"]],
      gridgambit: [['poppy', '[cheerfully] The grid is ready. Choose wisely!'], ['max', "[excited] Let's open the first tile!"]],
      debate: [['max', '[cheerfully] Floor Time begins! Speakers, get ready.'], ['poppy', '[excited] Let the debating begin!']],
      bank: [['poppy', "[excited] The deck is ready. Let's play Bank!"], ['max', '[cheerfully] Time for Bank. Know when to stop!']],
      catchup: [['max', '[excited] Runners ready! The chase begins.'], ['poppy', '[cheerfully] Ready, set, chase!']],
    },
    /** As the last round opens. */
    last: {
      shade: [['max', '[tense] Final round! One last colour.'], ['poppy', '[cheerfully] Last round of colours. Make it count!']],
      sketch: [['poppy', '[cheerfully] Last drawing of the game!'], ['max', '[excited] Final artist, final drawing!']],
      samepage: [['max', '[cheerfully] Last round! Think like everyone else.'], ['poppy', '[playfully] One more round. Match the room!']],
      topanswers: [['poppy', '[cheerfully] Final poll! Pick your favourite.'], ['max', '[warmly] Last round. Read the room one more time.']],
      rare: [['max', '[curious] Last round. Find the rarest answer!'], ['poppy', '[playfully] Final round! Go somewhere nobody else will.']],
      spotlight: [['poppy', '[warmly] The last contestant takes the spotlight.'], ['max', '[cheerfully] Final turn in the spotlight!']],
      bluff: [['max', '[curious] Final round! One last bluffer to spot.'], ['poppy', '[playfully] Last round. Bluffer, keep it together!']],
      tracks: [['poppy', '[excited] The final trolley! Defend your track.'], ['max', '[dramatic] Last round on the tracks!']],
      moreless: [['max', '[tense] The final question! More or less?'], ['poppy', '[excited] Last one! Which way will it go?']],
      debate: [['poppy', '[cheerfully] Final debate! Make it your best.'], ['max', '[warmly] Last argument of the game. Speakers, ready?']],
      dontlook: [['max', '[excited] One last turn! Make it a big one.'], ['poppy', '[cheerfully] Last turn of the game. Go for it!']],
      gridgambit: [['poppy', '[tense] One tile left!'], ['max', '[excited] The very last tile on the grid!']],
    },
  },
};

/**
 * After Hours (adults only, 18+): host lines for the six After Hours games.
 * Keys are the moments momentFor returns for those games (public/moment-calls.js):
 * Punchline Party and Fill the Blank share `funny`; Fork in the Tracks is
 * `tracks`; Spot the Bluff is `bluff`; Same Page is `samepage`; Floor Time is `floor`.
 */
export const stagedAfterHours = {
  funny: {
    write: [
      ['max', "[mischievously] After Hours rules. Write the answer you'd never say at work."],
      ['poppy', '[playfully] Grown-ups only tonight. Be rude, be clever, be quick.'],
      ['max', '[amused] Write something your nan must never see.'],
      ['poppy', "[whispers] Go on. Write the one you're thinking of."],
      ['max', '[chuckles] Cheeky minds welcome. Keep it clever.'],
    ],
    final: [
      ['poppy', '[excited] Last round, double points. Save your naughtiest for now.'],
      ['max', '[dramatic] Final round! Double points for the worst best answer.'],
      ['poppy', '[playfully] Final round. Leave nothing in the tank.'],
      ['max', '[mischievously] Double points. This is where reputations go to die.'],
      ['poppy', '[laughs] Last chance to shock the room. Double points!'],
    ],
    vote: [
      ['max', "[amused] They're all in. Vote for the one you'll pretend you didn't laugh at."],
      ['poppy', '[playfully] Vote for the funniest. Your secrets are safe.'],
      ['max', "[mischievously] Pick your favourite. We won't tell anyone."],
      ['poppy', '[laughs] Read them all, then try to keep a straight face.'],
      ['max', '[chuckles] Voting time. Judge them. Harshly.'],
    ],
    landslide: [
      ['poppy', "[gasps] Every vote! You're all terrible people. Lovely."],
      ['max', '[laughs] Unanimous! The whole room is going to the same bad place.'],
      ['poppy', '[delighted] A clean sweep! That one hit a nerve.'],
      ['max', "[amused] Every single vote. Somebody's mum would be appalled."],
      ['poppy', "[laughs] The whole room agrees! I'm not sure that's a good sign."],
    ],
    tie: [
      ['max', '[amused] A tie! Equally shameless.'],
      ['poppy', '[laughs] Level on votes. Both equally wrong, both equally funny.'],
      ['max', "[chuckles] Dead heat! We'll call it a joint disgrace."],
      ['poppy', "[playfully] Tied! The room can't pick which is worse."],
      ['max', '[amused] Split vote. Clearly a room of connoisseurs.'],
    ],
    votes: [
      ['poppy', "[mischievously] Votes counted. Let's find out who wrote those."],
      ['max', '[chuckles] Time to unmask the culprits.'],
      ['poppy', '[laughs] The names are coming. Brace yourselves.'],
      ['max', "[amused] Results! Somebody's about to go very red."],
      ['poppy', "[playfully] Let's see who's been hiding that sense of humour."],
    ],
  },
  tracks: {
    start: [
      ['max', '[dramatic] A runaway trolley, and tonight the stakes are grown-up.'],
      ['poppy', "[mischievously] After Hours trolley. Somebody's dignity is on the line."],
      ['max', "[amused] The trolley's loose and the morals are optional."],
      ['poppy', '[playfully] Build your track. Make it shameless.'],
      ['max', '[chuckles] Strap in. This trolley has had a few.'],
    ],
    sabotage: [
      ['poppy', '[mischievously] Sabotage time. Make the other track deliciously awful.'],
      ['max', '[playfully] Load the other track with something regrettable.'],
      ['poppy', "[whispers] Be wicked. Nobody's watching. Well, everyone is."],
      ['max', "[amused] Time to ruin someone's evening. Sabotage away."],
      ['poppy', '[laughs] Make the other track look like a Monday morning.'],
    ],
    judge: [
      ['max', '[tense] Driver, you have the lever and no excuses.'],
      ['poppy', '[playfully] Plead your case. Shamelessly.'],
      ['max', '[amused] Driver, listen closely. Then judge them all.'],
      ['poppy', '[mischievously] Bribes are not allowed. Charm is.'],
      ['max', '[curious] Driver, who deserves saving? Be honest.'],
    ],
    lever: [
      ['poppy', '[gasps] Lever pulled! No regrets. Some regrets.'],
      ['max', "[dramatic] The Driver has spoken. Somebody's track is toast."],
      ['poppy', '[laughs] Off it goes! Somebody will need a stiff drink.'],
      ['max', '[amused] Decision made. Therapy bills to follow.'],
      ['poppy', "[mischievously] And the trolley goes exactly where you'd expect from this lot."],
    ],
  },
  bluff: {
    write: [
      ['max', '[mischievously] Write your answer. Bluffer, lie through your teeth.'],
      ['poppy', '[whispers] One of you is winging it. As usual.'],
      ['max', '[amused] Answers in. Bluffer, use your best excuse for being late.'],
      ['poppy', '[playfully] Blend in, bluffer. Like you do at work.'],
      ['max', '[chuckles] One of you is faking it. Make it convincing.'],
    ],
    vote: [
      ['poppy', "[mischievously] Who's the liar? Point the finger."],
      ['max', '[amused] One of these is a fib. Vote with your gut.'],
      ['poppy', "[playfully] Spot the faker. You've had practice."],
      ['max', "[curious] Who's bluffing? Trust nobody."],
      ['poppy', '[laughs] Vote now. Accuse your friends.'],
    ],
    caught: [
      ['max', '[laughs] Caught! Terrible liar. Never play poker.'],
      ['poppy', '[delighted] Busted! Somebody fetch the lie detector.'],
      ['max', '[amused] Rumbled. That poker face needs work.'],
      ['poppy', '[gasps] Caught out! I bet that happens a lot.'],
      ['max', "[chuckles] Found out! Don't try that at home."],
    ],
    escaped: [
      ['poppy', '[gasps] They got away with it! Worryingly good at that.'],
      ['max', '[amused] Fooled the lot of you. Should we be concerned?'],
      ['poppy', '[laughs] A flawless lie. Remember that, everyone.'],
      ['max', '[impressed] Not caught! What else are they hiding?'],
      ['poppy', '[mischievously] Slippery! Nobody will trust them now.'],
    ],
  },
  samepage: {
    write: [
      ['max', "[mischievously] Think like the room. Tonight, that's a scary thought."],
      ['poppy', '[playfully] Great minds think alike. Dirty minds, even more so.'],
      ['max', "[amused] Write what everyone else is thinking. Yes, that."],
      ['poppy', "[laughs] Match the room. Don't overthink it."],
      ['max', '[chuckles] Go with your first thought. We all know what it was.'],
    ],
    all: [
      ['poppy', '[laughs] Everyone said the same thing! What does that say about you?'],
      ['max', '[amused] One answer, the whole room. Worrying.'],
      ['poppy', "[gasps] All of you! That's a group therapy session."],
      ['max', '[chuckles] The whole room, one dirty mind.'],
      ['poppy', "[delighted] Perfect match! You've clearly been out together."],
    ],
    none: [
      ['max', '[amused] Nobody matched. Different kinds of trouble.'],
      ['poppy', '[laughs] All different! Each one more alarming.'],
      ['max', '[chuckles] Not one match. You lot have very different problems.'],
      ['poppy', '[playfully] Zero matches. I want to hear about every single one.'],
      ['max', '[surprised] All different! This room has range.'],
    ],
    big: [
      ['poppy', '[mischievously] A big crowd on that one. Interesting.'],
      ['max', "[amused] Lots of you thought that. We won't judge. We will."],
      ['poppy', "[laughs] A popular answer! Nobody's innocent here."],
      ['max', "[chuckles] That's a busy page. Shameless lot."],
      ['poppy', '[playfully] Plenty of matching minds there. Naughty minds.'],
    ],
  },
  floor: {
    second: [
      ['max', '[cheerfully] And now, the other side. Brace yourselves.'],
      ['poppy', '[playfully] Over to our second speaker. Keep it classy. Ish.'],
      ['max', '[amused] Rebuttal time. Go on, make it persuasive.'],
      ['poppy', '[mischievously] Second speaker, the floor is yours. Mind the gutter.'],
      ['max', '[chuckles] Second speaker. Same rules: no shame.'],
    ],
    vote: [
      ['poppy', '[playfully] Who won you over? Vote on your phone.'],
      ['max', "[amused] Time to vote. Don't let friendship cloud your judgement."],
      ['poppy', "[mischievously] Vote with your heart. Or whatever's left of it."],
      ['max', '[curious] Both sides heard, for better or worse. Vote now.'],
      ['poppy', '[laughs] Cast your vote. No bribes.'],
    ],
    tie: [
      ['max', '[amused] A tie! Equally persuasive, equally questionable.'],
      ['poppy', '[laughs] Split down the middle. Like a bad divorce.'],
      ['max', '[chuckles] Level votes. Nobody wins, everybody loses.'],
      ['poppy', '[playfully] Perfectly split. Very diplomatic, for a bunch of reprobates.'],
      ['max', '[surprised] Dead heat! Take it outside. Politely.'],
    ],
    landslide: [
      ['poppy', '[gasps] Every vote! That speech could start a cult.'],
      ['max', "[impressed] Unanimous! Somebody's wasted in their day job."],
      ['poppy', '[delighted] A landslide! Remind me never to argue with you.'],
      ['max', '[laughs] Every vote. The other speaker needs a drink.'],
      ['poppy', '[amused] The whole room! What a persuasive menace.'],
    ],
    close: [
      ['max', '[tense] One vote in it! Recount, anyone?'],
      ['poppy', '[excited] So close! One vote did it.'],
      ['max', "[amused] By a whisker. Someone's sulking tonight."],
      ['poppy', "[laughs] Won by one. Who's buying that voter a drink?"],
      ['max', '[chuckles] Squeaked it! Narrow, but it counts.'],
    ],
    verdict: [
      ['poppy', '[cheerfully] A clear winner. Shameless, but convincing.'],
      ['max', "[amused] The room has spoken, and it's not proud of itself."],
      ['poppy', '[playfully] Convincing win. Should we be worried?'],
      ['max', '[warmly] Well argued. Morally, less so.'],
      ['poppy', '[laughs] Verdict in! Persuasive and slightly alarming.'],
    ],
  },
  /** As the final scores arrive. Never names or hints at the winner. */
  finale: {
    punchline: [
      ['max', "[amused] That's the last laugh. Some of you should be ashamed. Final scores!"],
      ['poppy', '[laughs] Punchline Party, After Hours, is over. What a cheeky few rounds.'],
      ['max', "[chuckles] That's the lot. Let's see who's the room's worst influence."],
      ['poppy', '[playfully] Final scores! The funniest, and the most worrying.'],
      ['max', "[warmly] What a night. Here's who made you laugh most."],
    ],
    cards: [
      ['poppy', '[laughs] Every blank filled, and none of it repeatable. Scores!'],
      ['max', "[amused] That's the last card. Your secrets die in this room."],
      ['poppy', '[mischievously] Final scores. Now delete your memories.'],
      ['max', '[chuckles] Blanks filled, reputations emptied. Results!'],
      ['poppy', "[cheerfully] That's the game. Who had the naughtiest mind?"],
    ],
    tracks: [
      ['max', '[dramatic] The trolley stops. Morally, nobody wins. Scores, though.'],
      ['poppy', "[laughs] That's the last runaway trolley. Some questionable choices there."],
      ['max', "[amused] Final scores! Let's see who defended the indefensible."],
      ['poppy', '[playfully] The tracks are clear. The consciences are not.'],
      ['max', "[chuckles] That's the game. Somebody hide the lever."],
    ],
    bluff: [
      ['poppy', '[mischievously] Every lie told. Final scores, liars.'],
      ['max', "[amused] That's the end. Never trust anyone in this room again."],
      ['poppy', "[laughs] Bluffing's over. Check your friends' noses."],
      ['max', '[chuckles] Final scores. Remember who lied best.'],
      ['poppy', "[playfully] That's the game. Trust issues for everyone!"],
    ],
    samepage: [
      ['max', "[amused] Final scores. You think alike, and that's concerning."],
      ['poppy', "[laughs] That's the game! One very dirty shared brain."],
      ['max', '[chuckles] Same page, same gutter. Results!'],
      ['poppy', "[playfully] Final scores! Who knows this room's mind best?"],
      ['max', '[warmly] What a game. You know each other far too well.'],
    ],
    debate: [
      ['poppy', '[cheerfully] The floor is closed. What a lot of shameless arguing.'],
      ['max', "[amused] Final scores. Nobody's changed their mind, but some were persuasive."],
      ['poppy', "[laughs] That's the debate! Remind me never to argue with any of you."],
      ['max', '[chuckles] Floor Time is over. Somebody missed their calling.'],
      ['poppy', '[playfully] Final scores! Who talked their way to the top?'],
    ],
  },
  /** As the last round opens. */
  last: {
    bluff: [
      ['max', '[mischievously] Last round. One final lie.'],
      ['poppy', '[playfully] Final round! Lie well, or not at all.'],
      ['max', '[amused] Last chance to fool your friends.'],
      ['poppy', '[laughs] Final round. Keep that face straight.'],
      ['max', '[chuckles] One more bluff. Make it a good one.'],
    ],
    samepage: [
      ['poppy', '[mischievously] Last round. Think dirty, think together.'],
      ['max', '[amused] Final round! Read the room one last time.'],
      ['poppy', '[playfully] Last one! Same page, same gutter.'],
      ['max', "[chuckles] Final round. Don't let us down. Or do."],
      ['poppy', '[laughs] Last round! Match the room.'],
    ],
    tracks: [
      ['max', '[dramatic] The final trolley. Make it count.'],
      ['poppy', '[mischievously] Last track! Be as wicked as you like.'],
      ['max', '[amused] Final round. Morals, optional.'],
      ['poppy', '[playfully] Last trolley of the night. Defend your track.'],
      ['max', '[chuckles] One more trolley. Choose wisely.'],
    ],
    debate: [
      ['poppy', '[excited] Final debate! Make it outrageous.'],
      ['max', '[amused] Last argument of the night. No holding back.'],
      ['poppy', '[playfully] Final round. Persuade us, shamelessly.'],
      ['max', '[chuckles] Last debate. Bring your worst opinions.'],
      ['poppy', '[mischievously] One last argument. Make it count.'],
    ],
  },
  /** Floor Time is the only After Hours game with a kick-off call. */
  kickoff: {
    debate: [
      ['max', '[amused] Floor Time, After Hours. Arguments for grown-ups.'],
      ['poppy', "[mischievously] The floor is open, and nothing's sacred."],
      ['max', '[chuckles] Speakers ready. Shame optional.'],
      ['poppy', '[playfully] Let the arguing begin! Keep it clever.'],
      ['max', '[cheerfully] After Hours debates. Persuade us, if you dare.'],
    ],
  },
  /** Pauses in an After Hours game. */
  pause: {
    paused: [
      ['poppy', '[playfully] Paused. Top up your glass.'],
      ['max', '[amused] Break time. Go on, refill.'],
      ['poppy', '[laughs] Paused! Toilet, drinks and gossip. Off you go.'],
      ['max', '[chuckles] Time out. Somebody check on the snacks.'],
      ['poppy', "[mischievously] Pause. Don't say anything you'll regret."],
    ],
    resumed: [
      ['max', "[cheerfully] We're back! Glasses down, phones up."],
      ['poppy', '[playfully] Right, where were we? Ah yes, misbehaving.'],
      ['max', '[amused] Back to it, you lot.'],
      ['poppy', "[laughs] And we're back. Try to focus."],
      ['max', '[chuckles] Break over. Back to the shameless fun.'],
    ],
  },
};

/**
 * Read-aloud recordings staged for 26 December (text to speech, eleven_v3).
 * The exact words are the live banks at recording time, so an edited prompt
 * is never recorded from a stale copy: Brain Ladder's are in brain-ladder.js,
 * and the After Hours prompts stay in the server-only banks (after-hours.js:
 * "These stay on the server until a round uses them"), so their adult text is
 * never published as a static file. Clip names hash the deck and the exact
 * prompt (public/prompt-recordings.js), so nothing needs listing by key.
 * Counts and characters were measured on 1 December 2026 from main a0295b3.
 */
export const stagedReadAloud = Object.freeze([
  { deck: 'brain-upper', clips: 'brain', source: 'brain-ladder.js, rungs 3 to 10', prompts: 288, characters: 24137, reader: 'Max and Poppy, alternating' },
  { deck: 'ah-punchline', clips: 'ah-punchline', source: 'after-hours.js afterHoursPunchlines', prompts: 292, characters: 19608, reader: 'Max and Poppy, alternating' },
  { deck: 'ah-cards', clips: 'ah-cards', source: 'after-hours.js afterHoursBlanks', prompts: 279, characters: 14714, reader: 'Max and Poppy, alternating' },
  { deck: 'ah-samepage', clips: 'ah-samepage', source: 'after-hours.js afterHoursSamePage', prompts: 266, characters: 11881, reader: 'Max and Poppy, alternating' },
  { deck: 'ah-debate', clips: 'ah-debate', source: 'after-hours.js afterHoursDebates (premises)', prompts: 104, characters: 7543, reader: 'Max' },
  { deck: 'ah-debate-option', clips: 'ah-debate-option', source: 'after-hours.js afterHoursDebates (choices)', prompts: 322, characters: 8026, reader: 'Max' },
]);

/** Every staged pool of one group as { path: lines }, the form the recorder and the tests use. */
export function stagedLines(group) {
  if (group === 'afterHours') {
    return Object.fromEntries(Object.entries(stagedAfterHours).flatMap(([game, kinds]) =>
      Object.entries(kinds).map(([kind, lines]) => [`${game}.${kind}`, lines])));
  }
  if (group !== 'family') throw new Error('Unknown staged group: ' + group);
  return Object.fromEntries(Object.entries(stagedFamily).flatMap(([pool, kinds]) => pool === 'moments'
    ? Object.entries(kinds).flatMap(([game, inner]) => Object.entries(inner).map(([kind, lines]) => [`moments.${game}.${kind}`, lines]))
    : Object.entries(kinds).map(([kind, lines]) => [`${pool}.${kind}`, lines])));
}
