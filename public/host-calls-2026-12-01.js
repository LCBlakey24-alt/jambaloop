// The 1 December 2026 ElevenLabs batch: more variants for existing reaction
// pools and new pools for the games, pauses and finales that had none.
// public/duo-scripts.js appends these to its pools, so every existing
// recording key (react-<pool>-<kind>-<n>) keeps its number and new lines take
// the next numbers. The same rules apply as everywhere else: fixed original
// text recorded in advance; a line describes only what the whole room can see
// on the TV; it never names a player, reads anything a player typed, or hints
// at a role, answer, hand or ballot before its public reveal.

/** Quiz-round reactions (Max and Poppy), appended to `reactions`. */
export const moreReactions = {
  nobody: [
    ['poppy', "[laughs] Well, that one went over everybody's head."],
    ['max', '[mock serious] A moment of silence for that question. It beat you all.'],
    ['poppy', '[gasps] Nobody! I am genuinely shocked. Mildly.'],
  ],
  everybody: [
    ['max', '[impressed] Clean sweep! Not a single slip.'],
    ['poppy', "[laughs] Everyone got it! Is this room cheating? I'm joking."],
    ['max', '[warmly] Every one of you. Lovely stuff.'],
  ],
  onlyone: [
    ['poppy', "[gasps] One right answer! Somebody knows something the rest of you don't."],
    ['max', '[impressed] A lone genius in the room. Well done, whoever you are.'],
    ['poppy', '[playfully] Just the one. A smug face is allowed, briefly.'],
  ],
  streak: [
    ['max', '[excited] Three on the bounce! Somebody is warming up nicely.'],
    ['poppy', "[impressed] That's a hat-trick for somebody. Lovely."],
    ['max', "[playfully] Three in a row. Somebody fetch a fire extinguisher, they're on fire."],
  ],
  noanswers: [
    ['poppy', '[curious] Not one answer? Did everyone nod off?'],
    ['max', '[amused] The phones are silent. Even a wild guess would have been nice.'],
    ['poppy', "[laughs] Nothing at all! I'll pretend I didn't see that."],
  ],
  final: [
    ['max', '[tense] Final question. Deep breaths, everybody.'],
    ['poppy', '[dramatic] The very last one. Make it a good one!'],
    ['max', '[excited] Here it is, the last question. Anything can still happen!'],
  ],
  knockedout: [
    ['poppy', "[sympathetic] Out of hearts, I'm afraid. Brilliant effort, though."],
    ['max', "[dramatic] And that's the last heart gone. Down they go!"],
    ['poppy', '[gasps] Knocked out! Grab a snack and cheer on the rest.'],
  ],
  halfway: [
    ['max', "[cheerfully] We're halfway there. The second half starts now."],
    ['poppy', '[playfully] Halfway! Time to make your move.'],
    ['max', '[warmly] Half the questions done. Plenty of points still up for grabs.'],
  ],
};

/** Knockout at ringside (Baz and Clive), appended to `knockoutReactions`. */
export const moreKnockout = {
  nobody: [
    [['baz', '[shouting] Wiped out! Every one of them caught cold!'], ['clive', '[gruff] Nobody had their guard up for that.']],
    [['baz', '[excited] What a haymaker of a question! Nobody came through it clean!'], ['clive', "[chuckles] I'd have got it. Probably."]],
  ],
  everybody: [
    [['baz', '[excited] Not a glove laid on anyone! Everybody through!'], ['clive', '[gruff] Lovely footwork, the lot of them.']],
    [['baz', '[impressed] Every single one of them slips the punch!'], ['clive', "[chuckles] They've been training, this lot."]],
  ],
  onlyone: [
    [['baz', '[shouting] One right answer, and the rest are on the canvas!'], ['clive', '[impressed] Proper fighter, that one.']],
    [['baz', '[excited] Just the one still swinging after that!'], ['clive', '[gruff] The rest of them want to get back down the gym.']],
    [['baz', '[amazed] A lone right answer in a storm of wrong ones!'], ['clive', "[chuckles] Somebody's been doing their homework."]],
  ],
  knockedout: [
    [['baz', '[shouting] Timber! Down they go!'], ['clive', '[gruff] Never saw it coming. Shame.']],
    [['baz', "[dramatic] The referee is waving it off! That's a knockout!"], ['clive', '[sympathetic] Hold your head up. You gave it a go.']],
  ],
  decider: [
    [['baz', '[tense] Here we go. The decider. Closest guess takes the lot.'], ['clive', '[quiet] Breathe. Think. Then commit.']],
    [['baz', '[serious] All the way to the very end! One number settles it.'], ['clive', '[gruff] Nerves of steel needed now.']],
  ],
  levelup: [
    [['baz', '[excited] Up a level! The questions are throwing harder punches now!'], ['clive', '[gruff] Keep your chin down.']],
    [['baz', '[shouting] Level up! Into the heavyweight division!'], ['clive', "[chuckles] This is where it gets interesting."]],
  ],
  firstround: [
    [['baz', '[shocked] Over already! Three questions and the bout is done!'], ['clive', "[laughs] Blink and you'd have missed it."]],
  ],
  halfway: [
    [['baz', '[excited] Halfway through the fight, and what a fight it is!'], ['clive', '[gruff] Second wind time. Dig in.']],
    [['baz', "[dramatic] That's the halfway bell!"], ['clive', '[chuckles] Somebody fetch me a stool.']],
  ],
  noanswers: [
    [['baz', '[surprised] Nobody laid a glove on that question!'], ['clive', '[gruff] All bark and no bite tonight.']],
    [['baz', "[amazed] Not a single answer! They're all just circling!"], ['clive', '[sighs] Somebody throw something.']],
  ],
  streak: [
    [['baz', '[shouting] Three clean hits in a row! What a combination!'], ['clive', '[impressed] Left, right, left. Textbook.']],
    [['baz', "[excited] Somebody's on a three-question streak!"], ['clive', '[gruff] Watch that one. Dangerous.']],
  ],
  // New: the final bell, when the game ends.
  winner: [
    [['baz', '[shouting] Still standing at the final bell! We have our champion!'], ['clive', '[impressed] Earned every bit of that, they did.']],
    [['baz', "[excited] It's all over! What a contest!"], ['clive', '[chuckles] My knees ache just from watching.']],
    [['baz', '[dramatic] The fight is done! Raise that arm!'], ['clive', '[gruff] Champion. Proper champion.']],
  ],
};

/** Vince in the Quiz Race commentary box, appended to `raceCalls`. */
export const moreRace = {
  start: [
    ['vince', '[shouting] Green light! Foot down, everyone!'],
    ['vince', '[fast, excited] And we are racing! Lovely clean getaway!'],
  ],
  lead: [
    ['vince', '[shouting] Into the lead! What a move that is!'],
    ['vince', '[fast, excited] The lead changes again! I can barely keep up!'],
  ],
  close: [
    ['vince', '[fast, excited] Side by side at the front! Neither will give an inch!'],
    ['vince', '[shouting] You could throw a picnic blanket over the top two!'],
  ],
  ram: [
    ['vince', '[shouting] Bonk! Right in the rear bumper!'],
  ],
  boost: [
    ['vince', '[shouting] Whoosh! Turbo time!'],
    ['vince', '[fast, excited] That boost has fired them up the road!'],
  ],
  miss: [
    ['vince', '[laughs] Swing and a miss! The road was empty!'],
    ['vince', '[amused] Nudged thin air. Better luck next time.'],
  ],
  fire: [
    ['vince', '[shouting] Smoking hot! Five right on the trot!'],
    ['vince', '[fast, excited] That kart is glowing! What a run of answers!'],
  ],
  blocked: [
    ['vince', '[shouting] Bounced off the shield! Not today!'],
    ['vince', '[laughs] The shield holds! That ram went nowhere!'],
  ],
  turbo: [
    ['vince', '[excited] Three on the spin, and the turbo is charged!'],
    ['vince', '[fast, excited] Turbo earned! Here comes the power!'],
  ],
  sprint: [
    ['vince', '[shouting] Last stretch! Give it everything!'],
    ['vince', '[fast, excited] Final sprint! Every answer counts now!'],
  ],
  finish: [
    ['vince', '[shouting] Across the line! What a finish!'],
    ['vince', "[excited] And that's the race! What a drive from the winner!"],
  ],
};

/** Count Vesper in Hollowmere, appended to `bloodmoonCalls`. Public beats only. */
export const moreVesper = {
  roles: [
    ['vesper', '[whispers] A card for each of you. Read it. Then hide it in your heart.'],
    ['vesper', '[slow] Hollowmere sleeps tonight with secrets. Yours is on your phone.'],
  ],
  night: [
    ['vesper', '[whispers] Close your eyes, Hollowmere. Something stirs among the rooftops.'],
    ['vesper', '[ominous] The candles gutter. The night has teeth.'],
  ],
  bitten: [
    ['vesper', '[grave] The bell tolls at dawn. One door did not open this morning.'],
    ['vesper', '[slow, ominous] A cold bed in Hollowmere. The night took its due.'],
  ],
  safe: [
    ['vesper', '[surprised] Every door opens at dawn. How very disappointing.'],
    ['vesper', '[amused] Not a drop spilled tonight. Someone was clever. Or lucky.'],
  ],
  day: [
    ['vesper', '[slow] The fog lifts. Speak your suspicions, Hollowmere.'],
    ['vesper', '[amused] Daylight. Everyone looks so innocent in daylight.'],
  ],
  vote: [
    ['vesper', '[grave] The square is full. Point your finger, on your phone.'],
    ['vesper', '[slow, ominous] Choose wisely. The wrong choice feeds the night.'],
  ],
  caught: [
    ['vesper', '[grave] The village chose well. One creature of the night is gone.'],
    ['vesper', '[sighs] Caught in the light. A vampire leaves Hollowmere.'],
  ],
  wrong: [
    ['vesper', '[amused] Oh dear. An honest soul, sent packing.'],
    ['vesper', '[slow] The village cheers. The vampires cheer louder.'],
  ],
  nobody: [
    ['vesper', '[amused] Arguments, but no agreement. Everyone stays. For now.'],
    ['vesper', '[whispers] No one leaves the square today. The night is patient.'],
  ],
  onevampire: [
    ['vesper', '[whispers] Only one vampire left. It is very, very careful now.'],
    ['vesper', '[grave] One hunter remains in the dark. Hollowmere is close.'],
  ],
  village: [
    ['vesper', '[grave] Hollowmere is free. The dawn is yours, villagers.'],
    ['vesper', '[sighs] Every vampire found. Well played, village. Annoyingly well.'],
  ],
  vampires: [
    ['vesper', '[laughs darkly] Hollowmere falls. Sleep tight, if you can.'],
    ['vesper', '[whispers] The village is ours. How delicious.'],
  ],
};

/** Board Race, Way Off, Catch Up and closest-number calls (Max and Poppy). */
export const moreBoard = {
  corner: [['max', '[cheerfully] Corner square! Power-up collected.']],
  junction: [['poppy', '[curious] Left or right? The junction awaits.']],
  fifty: [
    ['max', '[whispers] Fifty-fifty. Two answers gone. No pressure now.'],
    ['poppy', '[playfully] Fifty-fifty! The odds just got a lot friendlier.'],
  ],
  skip: [
    ['poppy', '[cheerfully] Swapped! A brand new question coming up.'],
    ['max', '[amused] Out with the old question, in with the new.'],
  ],
  points: [
    ['poppy', '[dramatic] Double points armed. Get this one right and it really counts.'],
    ['max', '[excited] Double points! Big moment coming.'],
  ],
  half: [
    ['max', '[gasps] Half points dropped on a rival. Cheeky!'],
    ['poppy', "[laughs] Halved! That's going to cause an argument."],
  ],
  finish: [
    ['max', "[excited] Into the centre! That's the race won!"],
    ['poppy', '[delighted] Home at last! What a board race!'],
  ],
};
export const moreWayoff = {
  out: [
    ['poppy', "[sympathetic] Furthest from the answer. That's the end of the road."],
    ['max', '[wincing] Way, way off. Off you pop.'],
  ],
  finaltwo: [['poppy', '[tense] Two players left. The closer guess survives.']],
  winner: [
    ['poppy', '[delighted] Never way off when it mattered. Our winner!'],
    ['max', '[excited] Last one standing! Lovely guessing.'],
  ],
};
export const moreCatchup = {
  target: [['max', "[dramatic] There's the target. Chasers, go and get it."]],
  caught: [
    ['max', '[excited] Gotcha! The chasers reel them in!'],
    ['poppy', '[impressed] Caught at the line! What a chase.'],
  ],
  escaped: [
    ['poppy', '[relieved] They made it! The chasers fall short.'],
    ['max', '[excited] Escaped! Not caught this time.'],
  ],
};
export const moreClose = {
  exact: [
    ['max', '[amazed] Exactly right! Not a single digit out.'],
    ['poppy', '[excited] Dead on! That is uncanny.'],
  ],
  // New: more than one guess shares the closest distance (and none is exact).
  tie: [
    ['poppy', '[surprised] Joint closest! Nobody could split those guesses.'],
    ['max', '[amused] A tie for closest. Great minds, it seems.'],
    ['poppy', '[cheerfully] Level pegging for closest! Equally near.'],
  ],
};

/** More variants for the existing moment pools (Max and Poppy). */
export const moreMoments = {
  potato: {
    start: [
      ['poppy', '[urgent] Hot potato incoming! Answer quick to pass it on.'],
      ['max', '[excited] The clock is ticking. Nobody wants to be left holding it!'],
    ],
    minute: [
      ['max', '[tense] Sixty seconds on the clock. Keep it moving!'],
      ['poppy', '[urgent] One minute! Hot hands, everybody.'],
    ],
    twenty: [
      ['poppy', "[urgent] Twenty seconds! Who's going to be left holding it?"],
      ['max', '[tense] Twenty left. Quick answers, quick passes!'],
    ],
    burned: [
      ['max', '[laughs] Too hot to handle! Burned!'],
      ['poppy', "[wincing] Sizzle! That's one very burnt potato."],
    ],
  },
  funny: {
    write: [
      ['poppy', '[playfully] Write something funny. Or at least something.'],
      ['max', '[cheerfully] Get scribbling. The room is waiting to laugh.'],
    ],
    final: [
      ['poppy', '[dramatic] Final round! Double points for every vote.'],
      ['max', '[excited] Last round. Save your best line for now.'],
    ],
    vote: [['max', '[curious] Read them all. Then vote for the best.']],
    landslide: [
      ['max', '[amazed] Every vote! That one brought the house down.'],
      ['poppy', '[laughs] A clean sweep! That line was a winner.'],
    ],
    tie: [
      ['poppy', '[surprised] Tied! Equally funny. Or equally daft.'],
      ['max', "[laughs] A tie! The room couldn't choose."],
    ],
    votes: [
      ['max', "[cheerfully] Votes counted! Let's meet the writers."],
      ['poppy', '[excited] Here come the results. Who wrote what?'],
    ],
  },
  tracks: {
    start: [
      ['max', '[urgent] The trolley is loose! Defend your track.'],
      ['poppy', '[dramatic] Runaway trolley! Make your track impossible to hit.'],
    ],
    sabotage: [
      ['poppy', '[mischievously] Sabotage time! Make the other track look tempting.'],
      ['max', '[playfully] Now for the dirty tricks. Be creative.'],
    ],
    judge: [
      ['max', '[tense] The Driver has the lever. Make your case!'],
      ['poppy', '[curious] Driver, you decide. Which track gets spared?'],
    ],
    lever: [
      ['poppy', '[dramatic] Lever pulled! The trolley has chosen its path.'],
      ['max', "[gasps] There it goes! Somebody's track is in trouble."],
    ],
  },
  bluff: {
    write: [
      ['poppy', '[whispers] One of you is in the dark. Act natural.'],
      ['max', '[playfully] Write your answer. Bluffer, blend in nicely.'],
    ],
    vote: [['poppy', '[suspicious] Somebody is fibbing. Who could it be?']],
    caught: [
      ['poppy', '[triumphant] Caught red-handed! Nice detective work.'],
      ['max', '[laughs] Rumbled! The room saw right through it.'],
      ['poppy', '[excited] The bluffer is unmasked!'],
    ],
    escaped: [
      ['max', '[amazed] Fooled you all! What a performance.'],
      ['poppy', '[laughs] Got away with it! Award-winning bluffing.'],
      ['max', '[impressed] Nobody spotted the bluffer. Sneaky!'],
    ],
  },
  samepage: {
    write: [['max', '[playfully] Great minds think alike. Prove it.']],
    all: [
      ['poppy', '[amazed] All the same! Are you sharing a brain?'],
      ['max', '[delighted] Total agreement. Perfect harmony!'],
    ],
    none: [
      ['max', '[laughs] Everybody different! Not a match in the house.'],
      ['poppy', '[amused] All on different pages. Different books, even.'],
    ],
    big: [
      ['poppy', '[delighted] A big crowd agreed on that one!'],
      ['max', '[cheerfully] Lots of matching answers. Nicely done.'],
    ],
  },
  spotlight: {
    contestant: [
      ['max', "[smoothly] Step into the light. It's your turn."],
      ['poppy', '[excited] A new face in the spotlight! Good luck.'],
    ],
    expert: [
      ['poppy', "[curious] Here's the expert. Let's hear that advice."],
      ['max', '[playfully] The wheel picked an expert. Hopefully a good one.'],
    ],
    over: [
      ['max', '[whispers] The advice is given. Do you trust it?'],
      ['poppy', '[tense] Decision time, contestant. Go with your gut.'],
    ],
    right: [
      ['poppy', '[delighted] Correct! The spotlight shines on you.'],
      ['max', '[excited] Right answer! Good advice, or good instinct?'],
    ],
    wrong: [
      ['max', '[sympathetic] Not quite. Was it the advice, or the instinct?'],
      ['poppy', '[wincing] Wrong answer! Somebody might need to apologise.'],
    ],
  },
  brain: {
    level: [
      ['poppy', '[curious] First puzzle. Think it through.'],
      ['max', '[warmly] The bottom rung. Steady now.'],
    ],
    top: [
      ['max', '[dramatic] The top rung. The hardest one yet.'],
      ['poppy', '[tense] Final puzzle! This is the big one.'],
    ],
    allright: [
      ['poppy', '[impressed] Everyone solved it! Big brains.'],
      ['max', '[delighted] All correct! What a clever lot.'],
    ],
    nobody: [
      ['max', '[wincing] Nobody cracked that one. Tough puzzle.'],
      ['poppy', '[amused] That puzzle won. Lives lost all round.'],
    ],
    out: [
      ['poppy', '[sympathetic] Out of lives. Off the ladder they go.'],
      ['max', "[softly] And that's the end of the climb for somebody."],
    ],
    last: [
      ['max', '[excited] One climber left! Can they reach the top?'],
      ['poppy', '[impressed] The last one on the ladder! No pressure.'],
    ],
  },
  top: {
    poll: [
      ['max', '[cheerfully] Pick your favourite. Be honest now.'],
      ['poppy', '[playfully] Vote for real. No tactical voting!'],
    ],
    guess: [
      ['poppy', "[curious] Now guess the room's top answer."],
      ['max', '[playfully] How well do you know these people? Guess the favourite.'],
    ],
    unanimous: [
      ['max', '[amazed] Unanimous! Everyone picked the same.'],
      ['poppy', '[delighted] All for one! The room agrees.'],
    ],
    tie: [
      ['poppy', '[surprised] Joint top answers! The room is split.'],
      ['max', '[cheerfully] A tie at the top. Both count!'],
    ],
    clear: [
      ['max', "[excited] There's the room's favourite!"],
      ['poppy', '[cheerfully] A clear winner! Did you call it?'],
    ],
  },
  rare: {
    write: [
      ['poppy', '[whispers] Think different. Think rare.'],
      ['max', '[playfully] Find an answer nobody else will think of.'],
    ],
    review: [['poppy', "[curious] Hmm, some interesting answers. Let's check."]],
    unique: [
      ['poppy', '[delighted] A rare find! Nobody else thought of it.'],
      ['max', "[impressed] Unique! That's a gem."],
    ],
    shared: [
      ['max', '[laughs] All great minds this time. Nothing rare.'],
      ['poppy', '[amused] No rare finds. Everyone thought alike!'],
    ],
  },
  sketch: {
    draw: [
      ['max', '[cheerfully] Artist, off you go! Everyone else, guess away.'],
      ['poppy', "[playfully] New drawing. Let's see a masterpiece."],
    ],
    first: [
      ['poppy', '[excited] Got it! First correct guess.'],
      ['max', '[impressed] Somebody cracked it! Keep going, everyone.'],
    ],
    nobody: [
      ['max', '[laughs] Nobody guessed it! Abstract art, perhaps?'],
      ['poppy', "[amused] Not one right guess. Let's call it modern art."],
    ],
    cracked: [
      ['poppy', '[delighted] Everyone got it early! Lovely drawing.'],
      ['max', '[cheerfully] Quick guessing all round. Great work.'],
    ],
  },
  wheel: {
    spin: [
      ['max', '[excited] Spin it! Where will it stop?'],
      ['poppy', '[playfully] Round and round... please land on something nice.'],
    ],
  },
  dice: {
    triple: [
      ['poppy', '[excited] Triple! This question is worth a lot.'],
      ['max', '[dramatic] Times three! Big points on the line.'],
    ],
    double: [
      ['max', '[cheerfully] Doubled! Make it count.'],
      ['poppy', '[playfully] Double points. Concentrate!'],
    ],
    single: [
      ['poppy', '[amused] A single. Nice and gentle.'],
      ['max', '[playfully] Just the one this time. Save the luck for later.'],
    ],
  },
  showdown: {
    lead: [
      ['max', '[excited] New leaders! The tables have turned.'],
      ['poppy', '[impressed] A new team on top!'],
    ],
    level: [
      ['poppy', '[tense] All square! Nothing between the teams.'],
      ['max', '[excited] Level pegging at the top!'],
    ],
  },
};

/** New moment pools (Max and Poppy) for games and beats that had no calls. */
export const newMoments = {
  // The TV is paused or resumed by the captain or host.
  pause: {
    paused: [
      ['max', '[cheerfully] Paused! Perfect time to put the kettle on.'],
      ['poppy', "[playfully] Game paused. Stretch your legs, we'll wait."],
      ['max', "[warmly] A little break. Don't go far."],
      ['poppy', '[laughs] Paused! Quick, everybody top up the snacks.'],
    ],
    resumed: [
      ['poppy', "[excited] And we're back! Eyes on the screen."],
      ['max', '[cheerfully] Here we go again. Phones at the ready!'],
      ['poppy', "[playfully] Break's over. Back to it!"],
      ['max', "[warmly] Welcome back, everyone. Let's carry on."],
    ],
  },
  shade: {
    clue: [
      ['poppy', '[curious] One clue, one colour. Where on earth is it hiding?'],
      ['max', '[warmly] The first clue is in. Place your guess on the grid.'],
      ['poppy', '[playfully] Four hundred and eighty squares, and only one is right. Good luck!'],
    ],
    final: [
      ['max', '[tense] Third and final clue. Last chance to get close.'],
      ['poppy', '[curious] The last clue! Does it change your mind?'],
      ['max', '[playfully] Final clue. Spread your bets wisely.'],
      ['poppy', '[excited] Last clue, last guess. Make it count!'],
    ],
    bullseye: [
      ['poppy', '[amazed] Bang on the colour! What an eye!'],
      ['max', '[impressed] Spot on! That square was exactly right.'],
      ['poppy', '[delighted] A perfect match! Somebody can really see colours.'],
      ['max', '[astonished] Right on target. Lovely clue-giving, too.'],
    ],
    near: [
      ['max', '[warmly] Close! Some lovely guesses around the target.'],
      ['poppy', '[cheerfully] Not perfect, but close enough for points.'],
      ['max', '[curious] Near misses all round. Nicely judged.'],
    ],
    miles: [
      ['poppy', '[laughs] Miles away! Was that clue a bit cryptic?'],
      ['max', '[amused] Nobody near it. That colour was well hidden.'],
      ['poppy', '[sympathetic] Not a single point. Tricky shade, that one.'],
    ],
  },
  look: {
    speak: [
      ['poppy', '[excited] Words only this round! Hands still, describers.'],
      ['max', '[playfully] Talking round. Hands in your pockets, everyone.'],
      ['poppy', '[warmly] Describe it out loud. No acting yet!'],
    ],
    act: [
      ['max', '[playfully] Actions only now! Not a single word, not a peep.'],
      ['poppy', '[laughs] Charades time. Silence, please. Mostly.'],
      ['max', '[excited] Mime it! No words and no sound effects.'],
    ],
    both: [
      ['poppy', '[excited] Anything goes! Talk, act, make the noises.'],
      ['max', '[playfully] Final round. Everything is allowed except the word itself.'],
      ['poppy', '[cheerfully] Words and actions together. Go wild!'],
    ],
    haul: [
      ['max', '[impressed] What a haul! That team was flying.'],
      ['poppy', '[excited] So many right! Brilliant describing.'],
      ['max', '[delighted] Word after word! Lovely teamwork.'],
    ],
    blank: [
      ['poppy', '[laughs] Not a single word! Tough crowd.'],
      ['max', '[sympathetic] Zero on the board. Next time, surely.'],
      ['poppy', '[amused] None at all? Somebody owes the guesser an apology.'],
    ],
  },
  grid: {
    big: [
      ['poppy', '[dramatic] The top tile! Six hundred points on the line.'],
      ['max', '[tense] Going for the big one. Brave move.'],
      ['poppy', '[excited] Highest level! This is where legends are made.'],
    ],
    right: [
      ['max', '[impressed] Correct! Big points on the board.'],
      ['poppy', "[excited] That's right! A bold pick pays off."],
      ['max', '[delighted] Nailed it! Lovely stuff.'],
      ['poppy', '[cheerfully] Right answer! The grid rewards the brave.'],
    ],
    wrong: [
      ['poppy', '[wincing] Oh, not this time. That was a tough tile.'],
      ['max', "[sympathetic] Wrong answer, I'm afraid. Brave try, though."],
      ['poppy', '[sighs] The grid bites back! Unlucky.'],
      ['max', '[amused] Too ambitious? Maybe. Fun to watch, though.'],
    ],
    timeout: [
      ['max', '[surprised] Out of time! That tile goes unanswered.'],
      ['poppy', '[playfully] The clock won that one. Next turn!'],
    ],
  },
  moreless: {
    open: [
      ['max', '[curious] Two answers. Which is more, and which is less?'],
      ['poppy', '[playfully] Read it twice. The wording matters!'],
      ['max', "[warmly] Pick on your phone. Trust your instincts. Or don't."],
    ],
    allright: [
      ['poppy', '[impressed] Everyone got it! Too easy?'],
      ['max', '[delighted] A clean sweep. Nicely judged, everyone.'],
      ['poppy', '[cheerfully] All correct! What a sharp-eyed room.'],
    ],
    out: [
      ['max', "[sympathetic] Wrong side, I'm afraid. A few of you are watching now."],
      ['poppy', '[mock sad] Some of you picked wrong. To the sidelines!'],
      ['max', '[wincing] Ouch. That gap fooled a few of you.'],
    ],
    reprieve: [
      ['poppy', '[relieved] Everyone missed, so everyone stays in! Lucky escape.'],
      ['max', '[laughs] Nobody got it, so nobody goes. Phew!'],
      ['poppy', '[playfully] A free pass! You all live to guess again.'],
    ],
    lastone: [
      ['max', '[excited] Only one left standing! What a call.'],
      ['poppy', '[amazed] One survivor! They saw right through it.'],
      ['max', '[impressed] The last one in. Brilliant judgement.'],
    ],
    shared: [
      ['poppy', '[warmly] The survivors share the win! Lovely.'],
      ['max', '[cheerfully] Out of rounds, and still standing together. A shared victory!'],
      ['poppy', '[delighted] A joint finish! Everyone left takes the crown.'],
    ],
  },
  floor: {
    second: [
      ['poppy', '[warmly] Thank you! Over to our second speaker.'],
      ['max', '[cheerfully] Lovely stuff. Now for the other side.'],
      ['poppy', "[playfully] Right, let's hear the reply!"],
    ],
    vote: [
      ['max', '[cheerfully] Both sides heard. Audience, vote on your phone.'],
      ['poppy', '[curious] Who convinced you? Cast your vote.'],
      ['max', '[playfully] Time to choose. Be honest, not polite.'],
      ['poppy', "[warmly] Audience, it's over to you."],
    ],
    landslide: [
      ['poppy', '[amazed] A unanimous verdict! What a speech.'],
      ['max', '[impressed] Every vote on one side. Very persuasive.'],
      ['poppy', '[laughs] A landslide! The other speaker might want a rematch.'],
    ],
    tie: [
      ['max', '[surprised] A dead heat! The room is split.'],
      ['poppy', '[laughs] Level votes. Nobody wins the floor this time.'],
      ['max', '[amused] Perfectly balanced. Very diplomatic of you all.'],
    ],
    close: [
      ['poppy', '[tense] Won by a single vote! Close one.'],
      ['max', "[excited] One vote in it! That was a nail-biter."],
      ['poppy', '[relieved] By a whisker! What a close debate.'],
    ],
    verdict: [
      ['max', '[warmly] The audience has spoken. Points to the winner.'],
      ['poppy', '[cheerfully] A clear winner! Well argued.'],
      ['max', '[impressed] Convincing stuff. The floor has decided.'],
    ],
  },
  bank: {
    joker: [
      ['poppy', '[gasps] The Joker! Bank and run, all gone!'],
      ['max', '[wincing] Oh no. The Joker strikes again.'],
      ['poppy', '[mock horror] Not the Joker! Everything wiped.'],
      ['max', '[sighs] Joker. Back to zero. Cruel, cruel card.'],
      ['poppy', '[nervous laugh] There he is, grinning. Points wiped.'],
    ],
    banked: [
      ['max', '[relieved] Banked! Safe from a wrong call, at least.'],
      ['poppy', '[cheerfully] Into the bank they go. Sensible!'],
      ['max', '[warmly] Banked. Nice and steady.'],
      ['poppy', '[impressed] Cashed in! Lovely bit of timing.'],
    ],
    bust: [
      ['max', '[wincing] Oof! The run is gone.'],
      ['poppy', '[sympathetic] Oh, so close. That run vanishes.'],
      ['max', '[sighs] Should have banked! The run disappears.'],
      ['poppy', '[gasps] Ooh! A whole run, gone in a flash.'],
      ['max', '[amused] Greedy? Maybe a little. Run lost.'],
    ],
    streak: [
      ['poppy', '[excited] Four in a row! Bank it or push on?'],
      ['max', '[tense] A lovely run building. Do you dare keep going?'],
      ['poppy', '[playfully] Four correct calls! Feeling lucky?'],
      ['max', '[curious] That run is getting big. Decisions, decisions.'],
    ],
    stretch: [
      ['max', '[dramatic] Past the last bank! Now they have to push on.'],
      ['poppy', "[tense] No more banking! It's all or nothing now."],
      ['max', '[excited] The final stretch! Nerves of steel, please.'],
    ],
  },
  relic: {
    start: [
      ['max', '[excited] The Moonmoss Arena is open! Heroes, to your phones.'],
      ['poppy', '[playfully] Cards in hand. Let the riot begin!'],
      ['max', '[cheerfully] Choose your moves carefully. A little trouble awaits.'],
    ],
    down: [
      ['poppy', '[gasps] A hero falls! Out of the arena.'],
      ['max', '[dramatic] Down they go! One less hero in the riot.'],
      ['poppy', '[sympathetic] Knocked out of the arena. Brave fight!'],
      ['max', '[wincing] Ooh! That hero is down for good.'],
    ],
    storm: [
      ['max', '[dramatic] The storm has arrived! Everyone takes a hit now.'],
      ['poppy', '[tense] Here comes the storm! It only gets stronger.'],
      ['max', "[urgent] The storm's up! Time to finish this battle."],
    ],
  },
  circuit: {
    start: [
      ['poppy', '[cheerfully] Cards are dealt! Match that centre card.'],
      ['max', '[playfully] Colours, numbers, symbols. Off you go!'],
      ['poppy', '[excited] The circuit is live! Who empties their hand first?'],
    ],
    lastcard: [
      ['max', '[excited] Last card! Somebody is one away.'],
      ['poppy', '[tense] One card left! Stop them if you can.'],
      ['max', '[dramatic] Final card alert!'],
      ['poppy', '[gasps] Down to one card! The pressure is on.'],
    ],
    surge: [
      ['poppy', '[gasps] A Surge! Four extra cards. Ouch!'],
      ['max', "[laughs] Plus four! That's a handful."],
      ['poppy', "[wincing] Surge played. Somebody's hand just got heavier."],
    ],
  },
  // The game is over: one line as the final scores arrive. Never names a winner.
  // Games with their own finishing calls (Board Race, Way Off, Bloodmoon,
  // Quiz Race, Hot Potato, Knockout) keep those instead.
  finale: {
    classic: [
      ['poppy', "[excited] That's the final whistle on the quiz! Let's see the scores."],
      ['max', '[warmly] Every question answered. Time to find out who knew the most.'],
      ['poppy', '[dramatic] Pens down! The final standings are coming up.'],
    ],
    wheel: [
      ['max', "[cheerfully] The wheel has stopped for good. Let's see who it favoured."],
      ['poppy', '[excited] Last spin done! Here come the final scores.'],
      ['max', "[playfully] Round and round, and now it's over. Drum roll, please."],
    ],
    dice: [
      ['poppy', '[excited] The dice are back in the box. Final scores, please!'],
      ['max', '[warmly] Luck has had its say. Now for the results.'],
      ['poppy', "[playfully] No more rolls! Let's see who rode their luck."],
    ],
    punchline: [
      ['max', "[laughs] That's the last laugh. Let's see the funniest person here."],
      ['poppy', '[excited] Jokes done! Time to see who got the biggest laughs.'],
      ['max', '[warmly] What a lot of nonsense. Lovely nonsense. Here are the scores.'],
    ],
    cards: [
      ['poppy', '[laughs] Every blank filled. Some of them... interestingly.'],
      ['max', "[cheerfully] That's the last card played. Let's see the scores."],
      ['poppy', "[excited] Final votes counted! Who was the room's favourite?"],
    ],
    tracks: [
      ['max', '[relieved] The trolley has finally stopped. Phew.'],
      ['poppy', "[excited] End of the line! Let's see who kept their track safe."],
      ['max', '[playfully] All aboard for the final scores!'],
    ],
    bluff: [
      ['poppy', '[suspicious] Every bluff exposed. Or was it? Final scores!'],
      ['max', '[impressed] What a lot of convincing fibs. Here are the results.'],
      ['poppy', '[laughs] Trust nobody. But do trust these final scores.'],
    ],
    showdown: [
      ['max', '[excited] Full time in the Showdown! Which team takes it?'],
      ['poppy', "[dramatic] Teams, that's the match! Let's see the final table."],
      ['max', '[warmly] Great teamwork, everyone. Now for the result.'],
    ],
    samepage: [
      ['poppy', "[warmly] What a lot of like minds. Let's see the final scores."],
      ['max', "[cheerfully] That's the last answer. Who was most in tune?"],
      ['poppy', '[playfully] Same page, same scoreboard. Here it comes!'],
    ],
    spotlight: [
      ['max', "[smoothly] The spotlight dims. Let's see how everyone did."],
      ['poppy', "[excited] That's our final contestant! Here are the scores."],
      ['max', '[warmly] Plenty of advice, some of it good. Final scores!'],
    ],
    brain: [
      ['poppy', '[impressed] The climbing is over. Brains all round! Final scores.'],
      ['max', '[warmly] What a workout for the old grey matter. Here are the results.'],
      ['poppy', "[excited] That's the ladder done! Let's see the standings."],
    ],
    topanswers: [
      ['max', '[cheerfully] Survey complete! Who knows this room best?'],
      ['poppy', "[excited] That's the last poll. Here come the final scores."],
      ['max', '[playfully] The people have spoken. Repeatedly. Final scores!'],
    ],
    rare: [
      ['poppy', "[delighted] The treasure hunt is over. Let's count the gems."],
      ['max', '[curious] Some very rare finds tonight. Here are the final scores.'],
      ['poppy', '[excited] Last answer in! Who dug up the most treasure?'],
    ],
    soclose: [
      ['max', "[cheerfully] That's the last number. Who was closest all game?"],
      ['poppy', '[excited] Final guesses done! Here are the scores.'],
      ['max', "[playfully] Close, closer, closest. Let's see who measured up."],
    ],
    catchup: [
      ['poppy', "[breathless] What a chase! Let's see the final result."],
      ['max', "[excited] That's the final leg run. Here are the scores."],
      ['poppy', '[relieved] Everybody can catch their breath now. Final scores!'],
    ],
    shade: [
      ['max', '[warmly] The last colour is found. What a palette!'],
      ['poppy', "[excited] Final clue given! Let's see who had the best eye."],
      ['max', '[playfully] Every shade spotted. Here are the final scores.'],
    ],
    dontlook: [
      ['poppy', "[laughs] You can all look now! That's the game."],
      ['max', "[excited] That's the last turn! Let's see which team won."],
      ['poppy', '[cheerfully] What a lot of acting! Here are the final scores.'],
    ],
    sketch: [
      ['max', "[cheerfully] Pencils down, artists! That's the last drawing."],
      ['poppy', '[laughs] Some masterpieces there. Some... less so. Final scores!'],
      ['max', "[warmly] The gallery is closed. Let's see the scores."],
    ],
    moreless: [
      ['poppy', "[excited] That's the last comparison. Here are the final results."],
      ['max', "[warmly] More or less, we're finished. Final scores!"],
      ['poppy', '[cheerfully] Every gap measured. Who judged it best?'],
    ],
    gridgambit: [
      ['max', "[cheerfully] That's the grid done! Let's see the final scores."],
      ['poppy', "[excited] That's the final turn! Who made the boldest moves?"],
      ['max', '[warmly] Game over on the grid. Here come the results.'],
    ],
    debate: [
      ['poppy', '[warmly] The floor is closed. What a lot of persuasive talk!'],
      ['max', "[cheerfully] That's the last debate. Let's see who won the room."],
      ['poppy', '[laughs] Order, order! Final scores, please.'],
    ],
    bank: [
      ['max', "[excited] The target is reached! That's the game of Bank."],
      ['poppy', "[impressed] Nerve and timing. That's how you win at Bank!"],
      ['max', '[warmly] The cards are put away. What a game of Bank.'],
    ],
    relicriot: [
      ['poppy', '[excited] The dust settles in the Moonmoss Arena!'],
      ['max', "[impressed] What a riot! Let's see who survived."],
      ['poppy', "[cheerfully] Swords down, heroes. That's the battle!"],
    ],
    colourcircuit: [
      ['max', "[excited] Circuit complete! That's the game."],
      ['poppy', "[cheerfully] Cards down! Let's see the final places."],
      ['max', '[playfully] What a lot of colours. Here are the results.'],
    ],
  },
};

/** More quips for when the captain skips the welcome (skip-4 onwards). */
export const moreSkipQuips = [
  [['poppy', '[surprised] Straight in? Fair enough. You know the drill.'], ['max', "[laughs] We'll just be over here, then. Have fun!"]],
  [['max', '[mock hurt] Skipped again. I practised that welcome all week.'], ['poppy', "[chuckles] There, there, Max. Let's play!"]],
  [['poppy', '[cheerfully] No tour needed? Brilliant.'], ['max', '[excited] Captain, the games are yours. Good luck, everyone!']],
];

/* ------------------------------------------------ second recording pass -- */

/** Kick-off and last-round pools (Max and Poppy), keyed by game. */
export const showBeats = {
  // The game has just started, after its title sting. Games with an opening call of their own are left out.
  kickoff: {
    classic: [
      ['max', '[excited] Phones at the ready. Here comes question one!'],
      ['poppy', "[cheerfully] Let's get quizzing! First question, coming up."],
      ['max', '[warmly] Fingers on buttons, everybody. Good luck!'],
    ],
    wheel: [
      ['poppy', "[excited] Time to spin! Let's see where we start."],
      ['max', '[cheerfully] The wheel is ready. Here we go!'],
      ['poppy', '[playfully] Fingers crossed for a good topic!'],
    ],
    dice: [
      ['max', "[excited] Let's roll! Big numbers, big points."],
      ['poppy', '[playfully] Dice at the ready. Feeling lucky?'],
      ['max', '[cheerfully] Here we go. May the dice be kind.'],
    ],
    soclose: [
      ['poppy', '[curious] Get your best guess ready. Closest wins!'],
      ['max', '[warmly] No need to be exact. Just be closer than everyone else.'],
      ['poppy', '[playfully] Numbers time! Trust your gut.'],
    ],
    wayoff: [
      ['max', "[dramatic] Stay close, stay in. Way off, and you're out!"],
      ['poppy', "[tense] Every guess counts. Don't be the furthest away."],
      ['max', "[excited] Let's find out who's way off!"],
    ],
    showdown: [
      ['poppy', "[excited] Teams, it's showtime! Every answer counts."],
      ['max', '[cheerfully] Let the Showdown begin! Play for your team.'],
      ['poppy', '[dramatic] Team against team. Here we go!'],
    ],
    gridgambit: [
      ['max', '[cheerfully] The grid is set. Pick your first tile!'],
      ['poppy', '[playfully] Easy points or big points? Your choice.'],
      ['max', '[curious] Thirty-six tiles. Where will we start?'],
    ],
    debate: [
      ['poppy', '[warmly] The floor is open! Speakers, get ready.'],
      ['max', '[cheerfully] Let the debating begin. Audience, listen closely.'],
      ['poppy', '[playfully] Persuade us! Best argument wins.'],
    ],
    bank: [
      ['max', "[warmly] Cards shuffled. Let's play Bank!"],
      ['poppy', '[playfully] Higher or lower? Choose wisely.'],
      ['max', '[tense] Keep your nerve, and watch out for that Joker.'],
    ],
    catchup: [
      ['poppy', '[excited] Let the chase begin!'],
      ['max', '[cheerfully] Runners first. Set a score worth chasing.'],
      ['poppy', '[playfully] Quick answers win this one. Ready?'],
    ],
  },
  // The last round opens.
  last: {
    shade: [
      ['poppy', '[dramatic] Last round! One more colour to find.'],
      ['max', '[excited] Final round of Shade. Make it count!'],
      ['poppy', "[warmly] One last clue-giver. Let's see that colour."],
    ],
    sketch: [
      ['max', '[excited] Last drawing! Make it a good one.'],
      ['poppy', '[playfully] Final artist! No pressure at all.'],
      ['max', '[cheerfully] One more masterpiece to go.'],
    ],
    samepage: [
      ['poppy', '[dramatic] Last round! Think like the room one more time.'],
      ['max', '[warmly] Final question. Stay in tune, everyone.'],
      ['poppy', '[excited] Last chance to match!'],
    ],
    topanswers: [
      ['max', '[excited] Last poll! Make it count.'],
      ['poppy', '[playfully] Final survey. Be honest one last time.'],
      ['max', '[warmly] One last question for the room.'],
    ],
    rare: [
      ['poppy', '[whispers] Last round. Find something nobody else will.'],
      ['max', '[excited] Final hunt for a rare find!'],
      ['poppy', '[playfully] One last chance to be unique.'],
    ],
    spotlight: [
      ['max', '[smoothly] Our final contestant steps into the spotlight.'],
      ['poppy', '[excited] Last turn in the spotlight!'],
      ['max', '[warmly] One last contestant. Make it a good one.'],
    ],
    bluff: [
      ['poppy', '[suspicious] Last round. One more bluffer to catch.'],
      ['max', '[dramatic] Final round! Keep those faces straight.'],
      ['poppy', '[playfully] Last chance to fool the room!'],
    ],
    tracks: [
      ['max', '[dramatic] Last trolley of the game! Defend your track.'],
      ['poppy', '[urgent] Final round! One more runaway trolley.'],
      ['max', '[excited] Last ride. Make it count!'],
    ],
    moreless: [
      ['poppy', '[dramatic] Final question! Which way will it go?'],
      ['max', '[tense] Last comparison. Read it carefully.'],
      ['poppy', '[excited] Last one! Trust that second look.'],
    ],
    debate: [
      ['max', '[warmly] Our final debate. Speakers, make it your best.'],
      ['poppy', '[excited] Last topic of the game!'],
      ['max', '[cheerfully] One more debate, and then the verdict.'],
    ],
    dontlook: [
      ['poppy', '[excited] Last turn! Make every word count.'],
      ['max', '[dramatic] Final turn of the game. Describers, ready?'],
      ['poppy', "[playfully] Last chance for points. Don't look!"],
    ],
    gridgambit: [
      ['max', '[dramatic] Last tile on the board!'],
      ['poppy', '[excited] One tile left. The final pick!'],
      ['max', '[tense] The final tile. Make it count!'],
    ],
  },
};

/** Knockout's opening bell (Baz and Clive), the second pass. */
export const knockoutOpening = [
  [['baz', '[shouting] Ding ding! Round one, and we are under way!'], ['clive', '[gruff] Keep your guard up, the lot of you.']],
  [['baz', '[excited] Welcome to ringside! Three hearts each, and no mercy.'], ['clive', "[chuckles] Let's see who's still standing."]],
  [['baz', '[dramatic] The fighters are in the ring. Here we go!'], ['clive', '[gruff] No hugging. Answer the questions.']],
];

/** Second-pass variants for the most-heard pools. */
export const secondPass = {
  reactions: {
    nobody: [
      ['max', '[laughs] Not one of you! I almost admire it.'],
      ['poppy', '[sympathetic] Ooh, that was a tricky one. Nobody got it.'],
    ],
    everybody: [
      ['poppy', '[cheerfully] Everyone right! Gold stars all round.'],
      ['max', '[impressed] One hundred per cent. Brilliant.'],
    ],
    onlyone: [
      ['max', '[whispers] Only one of you knew that. Interesting.'],
      ['poppy', '[excited] Just one correct answer! Lovely work, that person.'],
    ],
  },
  vesper: {
    night: [
      ['vesper', '[whispers] Shutters closed. Breath held. Choose.'],
      ['vesper', '[slow, ominous] Night again. Hollowmere holds its breath.'],
    ],
    day: [
      ['vesper', '[grave] Morning. Time for questions, and for answers.'],
      ['vesper', '[whispers] Listen closely. Lies sound different in daylight.'],
    ],
    vote: [
      ['vesper', '[slow] Every voice counts. Every vote is final.'],
      ['vesper', '[ominous] The gates are open. Whom do you send away?'],
    ],
  },
  moments: {
    bank: {
      bust: [
        ['poppy', '[nervous laugh] Oh dear. That run is history.'],
        ['max', '[wincing] So near, and yet so far. Run gone.'],
      ],
      banked: [
        ['poppy', '[relieved] Safely tucked away. Good call.'],
        ['max', '[cheerfully] In the bank! Wise move.'],
      ],
      joker: [
        ['max', '[gasps] The Joker! He always turns up at the worst moment.'],
        ['poppy', '[sighs] Joker. Wiped clean. Start again.'],
      ],
    },
    grid: {
      right: [
        ['poppy', '[delighted] Correct! Big tile, big points.'],
        ['max', '[excited] Right! What a confident pick.'],
      ],
      wrong: [
        ['max', '[wincing] Not quite! Those points slip away.'],
        ['poppy', '[sympathetic] Wrong answer. Brave pick, though.'],
      ],
    },
    circuit: {
      lastcard: [['max', '[urgent] One card left! Somebody act fast.']],
    },
  },
};

/* ------------------------------------------------- third recording pass -- */

/** Third pass: two more variants for each kick-off, last round, finale and new game pool. */
export const thirdPass = {
  kickoff: {
    classic: [['poppy', '[excited] Quiz time! Read carefully, answer quickly.'], ['max', "[cheerfully] Right, let's see what you all know."]],
    wheel: [['max', '[excited] Let it spin! Every topic is up for grabs.'], ['poppy', "[cheerfully] Here we go. Wherever it lands, you're answering it!"]],
    dice: [['poppy', "[excited] Let's get rolling! The dice decide the points."], ['max', '[playfully] Shake, rattle and answer. Here we go!']],
    soclose: [['max', "[curious] Numbers at the ready! Let's see who can get closest."], ['poppy', '[warmly] Big guess, small guess, it only has to be the nearest.']],
    wayoff: [['poppy', "[dramatic] The furthest guess goes. Let's begin!"], ['max', '[tense] Keep your guesses close. Here we go.']],
    showdown: [['max', '[excited] Teams, assemble! The Showdown starts now.'], ['poppy', "[cheerfully] Let's see which team works best together!"]],
    gridgambit: [['poppy', '[curious] So many tiles. Which one first?'], ['max', '[playfully] Safe and steady, or straight for the big points?']],
    debate: [['max', '[warmly] Speakers ready, audience listening. Let the floor open!'], ['poppy', '[excited] Time to argue! Nicely, please.']],
    bank: [['poppy', "[excited] Let's play Bank! Higher or lower, and know when to stop."], ['max', "[warmly] Here we go. The first card's on the table."]],
    catchup: [['max', '[excited] The chase is on! Runners, off you go.'], ['poppy', "[cheerfully] Let's see who can run, and who can catch!"]],
  },
  last: {
    shade: [['max', '[warmly] The final colour. Eyes sharp, everyone.'], ['poppy', "[excited] Last round! Let's find one more shade."]],
    sketch: [['poppy', '[excited] Last drawing of the game! Pencils ready.'], ['max', '[playfully] Final sketch. Make it a memorable one.']],
    samepage: [['max', '[excited] One more round! Great minds, think alike.'], ['poppy', '[warmly] Final round. Think like everybody else.']],
    topanswers: [['poppy', '[excited] Last survey of the game!'], ['max', '[playfully] One more vote. Then we find out who knows the room.']],
    rare: [['max', '[curious] Last round! Go somewhere nobody else will.'], ['poppy', "[excited] Final chance for a rare find. Make it a gem!"]],
    spotlight: [['poppy', '[excited] Last contestant of the game!'], ['max', '[smoothly] The final turn in the light. Good luck.']],
    bluff: [['max', "[suspicious] Final round. Somebody's bluffing one last time."], ['poppy', '[excited] Last chance to spot the bluffer!']],
    tracks: [['poppy', '[dramatic] One last runaway trolley!'], ['max', '[urgent] Final round! Protect that track.']],
    moreless: [['max', "[excited] Last question! Let's see who judged it best."], ['poppy', '[curious] Final comparison. More, or less?']],
    debate: [['poppy', '[warmly] The final topic. Make it count, speakers.'], ['max', '[excited] Last debate! Audience, get ready to vote.']],
    dontlook: [['max', '[excited] Final turn! Every word counts.'], ['poppy', '[playfully] Last turn. Guesser, no peeking!']],
    gridgambit: [['poppy', '[dramatic] The very last tile!'], ['max', '[excited] Final tile. Make it a good one.']],
  },
  finale: {
    classic: [['max', '[excited] What a quiz! Let me get my glasses on for these scores.'], ['poppy', "[warmly] That's the lot! Let's see how you all did."]],
    wheel: [['poppy', "[cheerfully] The wheel has had its fun. Now for the scores!"], ['max', "[excited] Spun out! Let's see who came out on top."]],
    dice: [['max', '[cheerfully] Every roll rolled. Final scores!'], ['poppy', '[excited] The luck has run out. Here are the results.']],
    punchline: [['poppy', '[laughs] My sides hurt. Let us see the final scores.'], ['max', '[cheerfully] The comedy club is closing. Final scores, please!']],
    cards: [['max', "[laughs] What a lot of filled blanks. Let's see the scores."], ['poppy', '[cheerfully] Cards down! Here come the results.']],
    tracks: [['poppy', '[relieved] No more runaway trolleys. Final scores!'], ['max', '[cheerfully] That is the last trolley. Here are the results.']],
    bluff: [['max', "[suspicious] No more fibbing. Let's see the final scores."], ['poppy', '[excited] Bluffing over! Who fooled the most?']],
    showdown: [['poppy', '[excited] What a Showdown! Final scores coming up.'], ['max', '[dramatic] The teams have given everything. Here is the result.']],
    samepage: [['max', "[warmly] What a lot of matching answers. Let's see the scores."], ['poppy', '[excited] Final round done! Who was most on the same page?']],
    spotlight: [['poppy', '[smoothly] And the lights come down. Final scores!'], ['max', "[cheerfully] That's the last turn in the spotlight. Here are the results."]],
    brain: [['max', '[impressed] What a lot of clever thinking. Final scores!'], ['poppy', '[cheerfully] Puzzles done! Let us see the standings.']],
    topanswers: [['poppy', '[warmly] That is the last vote. Who read the room best?'], ['max', '[excited] Polls closed! Here are the final scores.']],
    rare: [['max', '[excited] The hunt is over! Final scores, please.'], ['poppy', '[curious] What a collection of finds. Here are the results.']],
    soclose: [['poppy', "[warmly] Close guesses all round. Let's see the scores."], ['max', '[excited] Measured to the last! Final scores.']],
    catchup: [['max', "[excited] The chase is over! Let's see the result."], ['poppy', '[cheerfully] Runners and chasers, well played. Here are the scores.']],
    shade: [['poppy', '[cheerfully] What a colourful game! Final scores.'], ['max', "[warmly] Every clue given. Let's see who saw it best."]],
    dontlook: [['max', '[laughs] What a lot of describing! Let us see the final scores.'], ['poppy', '[excited] Game over! Which team takes it?']],
    sketch: [['poppy', '[cheerfully] The art show is over! Final scores.'], ['max', '[laughs] I will treasure some of those drawings. Here are the results.']],
    moreless: [['max', '[cheerfully] Every comparison made. Final scores!'], ['poppy', "[excited] That's More or Less finished. Let's see the results."]],
    gridgambit: [['poppy', "[cheerfully] The grid has had its say. Let's see the scores."], ['max', '[excited] Game over! Who played the grid best?']],
    debate: [['max', '[warmly] What a lot of persuasive speeches. Final scores!'], ['poppy', "[excited] That's the floor closed! Here are the results."]],
    bank: [['poppy', "[excited] That's the winning hand! What a game of Bank."], ['max', '[impressed] Target reached. What nerve!']],
    relicriot: [['max', '[excited] The riot is over! What a battle.'], ['poppy', "[warmly] Heroes, rest your swords. Let's see the final places."]],
    colourcircuit: [['poppy', "[excited] That's the circuit closed! Final places, please."], ['max', '[cheerfully] Cards played, colours matched. What a game!']],
  },
  moments: {
    pause: {
      paused: [['max', '[warmly] Pause button pressed. Take five, everyone.']],
      resumed: [['poppy', '[excited] Right, where were we? Back to the game!']],
    },
    shade: {
      bullseye: [['poppy', '[excited] Bullseye! That colour was found perfectly.']],
      near: [['poppy', '[warmly] Lovely and close. Points on the board.']],
      miles: [['max', '[laughs] Way out! That shade was a tough one.']],
    },
    look: {
      haul: [['poppy', '[impressed] What a turn! The words were flying.']],
      blank: [['max', '[amused] Nothing this time. The cards were not kind.']],
    },
    moreless: {
      allright: [['max', '[impressed] Everybody saw it! Nicely done.']],
      out: [['poppy', '[sympathetic] Some of you are out. Cheer on the rest!']],
      reprieve: [['max', '[relieved] Everyone wrong, so everyone survives. Lucky!']],
    },
    floor: {
      verdict: [['poppy', '[impressed] A convincing win! Well spoken.']],
      tie: [['poppy', '[surprised] Split down the middle! What a debate.']],
    },
    relic: {
      down: [['poppy', '[gasps] And another hero leaves the arena!']],
      storm: [['poppy', '[urgent] The storm rolls in! Nobody is safe now.']],
    },
    circuit: {
      surge: [['max', '[wincing] Surge! Four cards for somebody.']],
    },
    bank: {
      streak: [['max', '[excited] Four correct! That run is looking lovely.']],
      stretch: [['poppy', '[dramatic] The last bank is behind them. Push on!']],
    },
  },
};

/* ------------------------------------------------ fourth recording pass -- */

/** Fourth pass: one or two more variants for the pools heard every round. */
export const fourthPass = {
  wayoff: {
    out: [['poppy', '[mock sad] The furthest guess, so off you go. Thanks for playing!'], ['max', "[chuckles] Not close enough, I'm afraid. Better luck next game."]],
    finaltwo: [['max', '[tense] Just the two of you now. Nearest guess stays in.']],
  },
  catchup: {
    target: [['poppy', '[dramatic] The score is on the board. Chasers, can you catch it?']],
    caught: [['poppy', '[excited] Caught them! The chase is complete.']],
    escaped: [['max', '[impressed] They held on! The runners escape.']],
  },
  moments: {
    look: {
      speak: [['max', '[cheerfully] Describe it out loud. Arms by your sides!']],
      act: [['poppy', '[playfully] Silent acting only. Not a whisper!']],
      both: [['max', '[excited] Talk, act, do whatever it takes. Just not the word!']],
    },
    relic: { start: [['poppy', '[excited] Heroes, the arena awaits. Good luck!']] },
    circuit: { start: [['max', '[cheerfully] Seven cards each. Let the colours fly!']] },
    grid: { timeout: [['poppy', "[surprised] Time's up! No answer on that tile."], ['max', '[amused] The clock ran out. On to the next pick.']] },
    moreless: {
      open: [['poppy', '[curious] Look closely. Which one is it?']],
      lastone: [['poppy', '[excited] A single survivor! What judgement.']],
      shared: [['max', '[warmly] They made it to the end together. Shared win!']],
    },
    floor: {
      second: [['max', '[warmly] Lovely. And now the other side of the argument.']],
      landslide: [['max', '[amazed] Every single vote! That speech won the room.']],
      close: [['max', '[tense] Just one vote between them. So close!']],
    },
    bluff: { vote: [['max', '[curious] One of these was made up. Which one?']] },
    spotlight: {
      right: [['max', '[delighted] Spot on! Take a bow in the spotlight.']],
      wrong: [['poppy', '[sympathetic] Oh, not quite. Still, a brave choice.']],
    },
    sketch: { first: [['max', '[excited] We have a correct guess! Who will be next?']] },
    samepage: {
      all: [['max', '[amazed] Every answer the same! What a room.']],
      none: [['poppy', '[laughs] No matches at all! Wonderfully different.']],
    },
    top: { clear: [['poppy', '[excited] There it is! The room has a favourite.']] },
    potato: { burned: [['poppy', '[laughs] Time! Somebody has a scorched potato.']] },
    funny: { votes: [['poppy', "[cheerfully] The votes are in! Let's meet the comedians."]] },
  },
};
