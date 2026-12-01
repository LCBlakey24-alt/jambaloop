// The second 1 December 2026 ElevenLabs batch (docs/ELEVENLABS_BATCH_2026-12-01B.md):
// more variants for the calls a normal game night hears most often, where a
// single game already cycled through the whole pool. public/duo-scripts.js
// appends these after the existing variants, so every earlier recording key
// keeps its number. Same rules as before: fixed original text recorded in
// advance; each line describes only what the whole room can see on the TV;
// it never names a player, reads anything a player typed, or hints at a role,
// answer, hand, deck or ballot before its public reveal.

export const fifthPass = {
  /** Quiz-round reveals, shared by every quiz-style game. */
  reactions: {
    everybody: [
      ['max', '[delighted] All of you! I may have to start writing harder questions.'],
      ['poppy', '[cheerfully] Every phone says yes. What a clever lot.'],
      ['max', '[amused] A perfect round. Nobody look smug, please.'],
      ['poppy', '[impressed] Full marks for the whole room. Impressive.'],
    ],
    streak: [
      ['poppy', '[excited] Three right in a row! Somebody is in the zone.'],
      ['max', '[impressed] Another one for the hot streak. Keep it rolling.'],
      ['poppy', '[playfully] Three on the trot! Can anyone catch them?'],
    ],
    nobody: [
      ['max', "[amused] Not a soul. I'll let the answer speak for itself."],
      ['poppy', '[sympathetic] That one beat the whole room. On to the next!'],
    ],
    onlyone: [
      ['max', '[impressed] One correct answer out of the lot. Very nice.'],
      ['poppy', "[playfully] Only one of you! Look around, it's somebody here."],
    ],
  },
  /** Quiz Race: the calls a single race repeats most. */
  race: {
    ram: [
      ['vince', "[shouting] Bang! They've given them a nudge!"],
      ['vince', '[fast, excited] A cheeky shunt from behind! Bumper cars rules!'],
      ['vince', "[laughs] Ooh, that'll leave a dent!"],
    ],
    boost: [
      ['vince', '[shouting] Boost! They are absolutely flying now!'],
      ['vince', '[fast, excited] Foot to the floor, and the boost kicks in!'],
      ['vince', '[excited] Whoa! Somebody has found an extra gear!'],
    ],
    lead: [
      ['vince', '[shouting] Swapping places at the front! What a race!'],
      ['vince', '[fast, excited] A new name at the head of the pack!'],
    ],
  },
  /** Board Race corner rewards. */
  board: {
    corner: [
      ['poppy', '[cheerfully] Right on the corner! Enjoy that power-up.'],
      ['max', '[excited] Corner reached! Something useful for later.'],
    ],
  },
  /** Game moments heard every round, or several times a round. */
  moments: {
    funny: {
      vote: [
        ['poppy', "[cheerfully] Everyone's in! Read them, then vote for the funniest."],
        ['max', '[playfully] Voting time. Laugh first, then tap.'],
        ['poppy', '[curious] Which one made you snort? Vote for it.'],
        ['max', '[warmly] All the answers are up. Pick the best one.'],
      ],
      votes: [
        ['max', "[excited] The votes are counted! Let's see who wrote them."],
        ['poppy', "[playfully] Results time. Let's find out who's been so funny."],
        ['max', '[cheerfully] And the room has spoken! Here come the names.'],
      ],
    },
    sketch: {
      first: [
        ['poppy', "[cheerfully] There's the first right guess! Keep at it, everyone."],
        ['max', '[delighted] Somebody spotted it! The rest of you, keep looking.'],
        ['poppy', '[impressed] Got it already! Lovely bit of guessing.'],
        ['max', "[excited] One correct guess! There's still time for more."],
      ],
    },
    bank: {
      banked: [
        ['poppy', "[warmly] Banked! Those points aren't going anywhere."],
        ['max', '[cheerfully] Safe and sound in the bank.'],
        ['poppy', '[impressed] Banked at just the right moment.'],
        ['max', '[relieved] Into the vault! Well played.'],
        ['poppy', '[cheerfully] Banked! Nice and tidy.'],
      ],
      bust: [
        ['poppy', '[gasps] Oh no! That whole run slips away.'],
        ['max', '[sympathetic] Wrong call. The run is gone, but the bank stays.'],
        ['poppy', '[wincing] Ouch! That run is gone.'],
      ],
      streak: [
        ['max', '[tense] Four correct calls. The bank is calling!'],
        ['poppy', '[excited] What a run! Push your luck, or play it safe?'],
      ],
    },
    top: {
      guess: [
        ['max', '[curious] The poll is in. Now, what did most of the room pick?'],
        ['poppy', '[playfully] Time to read the room. Guess the favourite answer.'],
        ['max', '[cheerfully] Guessing time! What was the most popular pick?'],
      ],
    },
    rare: {
      review: [
        ['max', '[curious] One or two answers need a quick look.'],
        ['poppy', '[playfully] Ooh, a few surprises in there. Checking now.'],
        ['max', '[amused] Some imaginative answers. Let me just check them.'],
      ],
      unique: [
        ['poppy', '[excited] Nobody else had that one! A true rare find.'],
        ['max', '[impressed] Only one of you went there. Lovely and rare.'],
      ],
    },
    tracks: {
      sabotage: [
        ['max', '[mischievously] Your turn to cause trouble on the other track.'],
        ['poppy', '[playfully] Something tempting for the other track, please.'],
      ],
      judge: [
        ['poppy', '[tense] Driver, the lever is yours. Listen carefully.'],
        ['max', '[curious] Two tracks, one Driver. Time to plead your case.'],
      ],
      lever: [
        ['max', '[gasps] The lever moves! The trolley rolls on.'],
        ['poppy', "[dramatic] Decision made! There's no taking that back."],
      ],
    },
    spotlight: {
      over: [
        ['poppy', '[curious] The advice is in. Now it is all on you, contestant.'],
        ['max', '[tense] Trust the expert, or trust yourself?'],
      ],
    },
    floor: {
      second: [
        ['max', '[warmly] Thank you. Now, the case for the other side.'],
        ['poppy', '[cheerfully] And over to the second speaker.'],
      ],
      vote: [
        ['poppy', '[playfully] Both speeches done. Who won you over?'],
        ['max', '[cheerfully] Over to the audience. Vote on your phone.'],
      ],
    },
    shade: {
      final: [
        ['poppy', '[curious] One last clue. Where will you place your final guess?'],
        ['max', '[tense] Final clue! Time to commit.'],
      ],
    },
    wheel: {
      spin: [
        ['max', '[playfully] Round she goes. No peeking!'],
        ['poppy', '[excited] Spinning! Fingers crossed for a good one.'],
      ],
    },
    moreless: {
      out: [
        ['poppy', '[sympathetic] Wrong side for a few of you. Off to the sidelines.'],
        ['max', '[wincing] Ooh. That one caught some of you out.'],
      ],
    },
    circuit: {
      lastcard: [
        ['poppy', '[excited] Last card! Everybody watch out.'],
        ['max', '[tense] Down to one card. This could end any moment.'],
      ],
    },
    dice: {
      triple: [['max', '[excited] Triple points! Get this right and it counts three times.']],
      double: [['poppy', "[cheerfully] Double points! It's worth twice as much."]],
    },
  },
};

/** The next most repeated calls: every-round reveals in the party games, and a few in-play calls. */
export const sixthPass = {
  race: {
    close: [['vince', '[fast, excited] Bumper to bumper at the front! Who will blink first?']],
    miss: [['vince', '[laughs] Missed! That nudge went nowhere.']],
    fire: [['vince', '[shouting] Five on the spin! This kart is burning up the track!']],
  },
  board: {
    junction: [
      ['max', '[curious] A fork in the road. Which way, team?'],
      ['poppy', '[playfully] Junction ahead! Quick and risky, or slow and steady?'],
    ],
  },
  moments: {
    bluff: {
      vote: [
        ['max', '[curious] One of these answers is a fib. Spot it.'],
        ['poppy', '[playfully] Somebody made theirs up. Vote for the fake.'],
      ],
    },
    funny: {
      tie: [
        ['max', '[amused] A dead heat! The room really could not decide.'],
        ['poppy', '[laughs] Level on votes! Equally brilliant.'],
      ],
      landslide: [
        ['poppy', '[excited] Every single vote! What a line.'],
        ['max', '[impressed] Unanimous! That one had the whole room laughing.'],
      ],
    },
    samepage: {
      big: [
        ['poppy', '[cheerfully] A big group thinking alike. Lovely!'],
        ['max', '[impressed] Look at that crowd on the same page.'],
      ],
      none: [['poppy', '[laughs] Not one match! Every answer different.']],
    },
    top: {
      clear: [
        ['max', "[cheerfully] There's the room's top answer! Who saw it coming?"],
        ['poppy', '[excited] A clear favourite! Did you read the room?'],
      ],
    },
    spotlight: {
      right: [
        ['max', '[delighted] Correct! The spotlight suits you.'],
        ['poppy', '[cheerfully] Right answer! Nicely done.'],
      ],
      wrong: [
        ['poppy', '[sympathetic] Not this time. A tricky one, that.'],
        ['max', "[wincing] Oh, wrong answer. Can't win them all."],
      ],
    },
    shade: {
      near: [
        ['max', '[warmly] Close! A few guesses right around it.'],
        ['poppy', '[cheerfully] Near enough for points. Lovely judging.'],
      ],
      miles: [['max', '[amused] Nowhere near! That shade was hiding well.']],
    },
    floor: {
      verdict: [['poppy', '[cheerfully] The votes are in. A clear winner this time!']],
      close: [['max', '[tense] One vote in it! That could have gone either way.']],
      tie: [['poppy', '[playfully] Level! The room is perfectly split.']],
    },
    brain: {
      out: [
        ['max', '[sympathetic] Out of lives, and off the ladder.'],
        ['poppy', '[sympathetic] That is the end of the climb for somebody. Well done.'],
      ],
    },
    look: {
      haul: [['poppy', '[excited] What a turn! So many words.']],
      blank: [['max', '[sympathetic] Nothing on the board this time. Tricky cards.']],
    },
    potato: {
      burned: [['max', '[laughs] Time! Somebody is left holding a very hot potato.']],
    },
    grid: {
      right: [['poppy', '[delighted] Correct! What a brave pick.']],
      wrong: [['max', '[sympathetic] Oh, wrong answer. A tough tile, that one.']],
    },
    relic: {
      down: [['max', '[dramatic] A hero is out! The arena gets smaller.']],
    },
    sketch: {
      nobody: [['poppy', '[laughs] Nobody guessed it! A true mystery drawing.']],
    },
  },
};
