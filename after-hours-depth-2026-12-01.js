// After Hours depth pack 2, 1 December 2026: more adults-only (18+) prompts for the four
// main After Hours party games, more reply cards, and more grown-up Floor Time debates.
// Imported only by after-hours.js, whose banks are used only when a room has After Hours
// switched on; never mixed with Family.
//
// House rules (as after-hours.js): grown-up life, dark humour and innuendo are in;
// slurs, anything sexually explicit, real living people and jokes about victims of
// real atrocities are out. The joke is the situation, never a group of people. All original.
//
// IDs are stable: never renumber or reuse one. Remove a cut prompt's entry rather than
// rewording it under the same ID. Party rounds still record history by prompt text
// (questionHistoryId); Floor Time history uses the scene ID and side positions, so a
// debate's sides must never be reordered once released.

const entry = (id, text) => Object.freeze({id, text});
const shaped = (id, hint, text) => Object.freeze({id, hint, text});
const scene = (id, premise, choices) => Object.freeze({id, premise, choices: Object.freeze(choices)});
const texts = rows => Object.freeze(rows.map(row => row.text));

/** Punchline Party: open set-ups the room finishes. */
export const depth2PunchlineEntries = Object.freeze([
  // Parenting fatigue.
  entry('ahd2-punchline-001', 'Your toddler has been promoted to your line manager. What is the first new policy?'),
  entry('ahd2-punchline-002', 'It is 11pm before World Book Day. Which character has the cereal box become?'),
  entry('ahd2-punchline-003', 'Write the honest entry in a new parent’s sleep diary.'),
  entry('ahd2-punchline-004', 'Write the review of soft play, as left by a parent who has been there five hours.'),
  entry('ahd2-punchline-005', 'The nursery report has a worrying section about you. What does it say?'),
  entry('ahd2-punchline-006', 'Write the christening toast by a godparent who has forgotten the baby’s name.'),
  // Technology.
  entry('ahd2-punchline-007', 'Your phone’s autocorrect finally snaps. What did it change your last text to?'),
  entry('ahd2-punchline-008', 'What did the smart fridge order on its own at 3am?'),
  entry('ahd2-punchline-009', 'Your step counter has started comparing you to your nan. What did it say?'),
  entry('ahd2-punchline-010', 'Your “last seen” time has given you away. Where were you supposed to be?'),
  entry('ahd2-punchline-011', 'Your ex has started a podcast. What is episode one called?'),
  entry('ahd2-punchline-012', 'Write the email from IT after they saw what you named the shared folder.'),
  // Work and office politics.
  entry('ahd2-punchline-013', 'Your expenses claim is read aloud at the all-staff meeting. Which line gets a gasp?'),
  entry('ahd2-punchline-014', 'The office has launched “Fun Fridays”. Write the first formal complaint.'),
  entry('ahd2-punchline-015', 'What is the real reason two directors no longer sit together at the Christmas do?'),
  entry('ahd2-punchline-016', 'Ten years of service have been rewarded with a pen. What do you say to HR?'),
  entry('ahd2-punchline-017', 'The away-day icebreaker has gone badly wrong. What was the question?'),
  // Money and admin.
  entry('ahd2-punchline-018', 'Write the tax return entry for a side hustle that sells candles to your mum.'),
  entry('ahd2-punchline-019', 'Your council tax bill has a handwritten P.S. at the bottom. What does it say?'),
  // Neighbours and shared homes.
  entry('ahd2-punchline-020', 'Your neighbour hands back your post, already opened. What is their excuse?'),
  entry('ahd2-punchline-021', 'The neighbour’s cat has clearly been living a double life. What have you found out?'),
  entry('ahd2-punchline-022', 'What do the teenagers next door call you when you are out of earshot?'),
  // Relationships and dating.
  entry('ahd2-punchline-023', 'Your date arrives with a printed agenda. What is item four?'),
  entry('ahd2-punchline-024', 'What is the real reason your partner always volunteers to be the driver?'),
  entry('ahd2-punchline-025', 'Write the peace treaty after a couple’s three-day row about where to hang a picture.'),
  // Weddings, family as adults, holidays.
  entry('ahd2-punchline-026', 'Write the text from a best man who is somehow at the wrong church.'),
  entry('ahd2-punchline-027', 'The groom is on his third wedding at the same church. What does the vicar say?'),
  entry('ahd2-punchline-028', 'Your parents have turned your childhood bedroom into something. What is it?'),
  entry('ahd2-punchline-029', 'Your parents are cruising the world on your inheritance. Write their postcard.'),
  entry('ahd2-punchline-030', 'Write the diary entry from day two of being stuck at the airport.'),
  entry('ahd2-punchline-031', 'What is the real reason Dad has started going to the garden centre every Sunday?'),
  // Gyms.
  entry('ahd2-punchline-032', 'Write the gym induction given by an instructor who clearly wants you to leave.'),
]);

/** Fill the Blank: one four-underscore gap that takes a whole reply card. */
export const depth2BlankEntries = Object.freeze([
  // Parenting fatigue.
  entry('ahd2-blank-001', 'Parents’ evening went well until the teacher mentioned ____.'),
  entry('ahd2-blank-002', 'My toddler’s first full sentence was about ____.'),
  entry('ahd2-blank-003', 'At three in the morning the baby monitor picked up ____.'),
  entry('ahd2-blank-004', 'The nursery has politely asked us to stop sending in ____.'),
  entry('ahd2-blank-005', 'Apparently the main duty of a godparent is ____.'),
  // Work and office politics.
  entry('ahd2-blank-006', 'The HR investigation concluded that the real problem was ____.'),
  entry('ahd2-blank-007', 'My manager’s idea of a pay rise is ____.'),
  entry('ahd2-blank-008', 'IT has emailed the whole company with a warning about ____.'),
  entry('ahd2-blank-009', 'The new starter lasted one day, thanks to ____.'),
  entry('ahd2-blank-010', 'The chief executive’s all-staff email ended with a strange reference to ____.'),
  entry('ahd2-blank-011', 'The quarterly targets meeting descended into a fight over ____.'),
  // Technology.
  entry('ahd2-blank-012', 'My smartwatch congratulated me on a personal best in ____.'),
  entry('ahd2-blank-013', 'Dad has finally learned video calls, mainly to show us ____.'),
  // Neighbours and shared homes.
  entry('ahd2-blank-014', 'The neighbours’ planning application includes ____.'),
  entry('ahd2-blank-015', 'The deposit dispute came down to photographs of ____.'),
  entry('ahd2-blank-016', 'I found my passport in the kitchen drawer, wedged between ____ and a takeaway menu.'),
  // Weddings and family as adults.
  entry('ahd2-blank-017', 'The marquee collapsed halfway through ____.'),
  entry('ahd2-blank-018', 'We nearly called off the engagement over ____.'),
  entry('ahd2-blank-019', 'Grandma’s eightieth turned rowdy after somebody produced ____.'),
  entry('ahd2-blank-020', 'Every Sunday lunch at the in-laws comes with a lecture on ____.'),
  // Holidays and nights out.
  entry('ahd2-blank-021', 'The airport lounge was worth it for ____ alone.'),
  entry('ahd2-blank-022', 'The hotel’s adults-only pool was ruined by ____.'),
  entry('ahd2-blank-023', 'Passport control waved everyone through except ____.'),
  entry('ahd2-blank-024', 'The budget airline charged me extra for ____.'),
  entry('ahd2-blank-025', 'Last orders was called early because of ____.'),
  entry('ahd2-blank-026', 'The taxi driver refused to move until we got rid of ____.'),
  entry('ahd2-blank-027', 'I woke up wearing a stranger’s coat and holding ____.'),
  // Dating and relationships.
  entry('ahd2-blank-028', 'Two messages in, my match asked for my opinion on ____.'),
  entry('ahd2-blank-029', 'I left speed dating with nine phone numbers and ____.'),
  entry('ahd2-blank-030', 'I was ghosted straight after mentioning ____.'),
  entry('ahd2-blank-031', 'My partner insists their love language is ____.'),
  // Gyms and ageing.
  entry('ahd2-blank-032', 'The spin instructor screamed at us to picture ____.'),
  entry('ahd2-blank-033', 'My physio blames everything on decades of ____.'),
  entry('ahd2-blank-034', 'At my last check-up, the nurse mainly wanted to talk about ____.'),
]);

/** Fill the Blank reply cards: a, an or the plus a noun phrase. */
export const depth2CardEntries = Object.freeze([
  entry('ahd2-card-001', 'a toddler who has learned to unlock phones'),
  entry('ahd2-card-002', 'a nappy change in a motorway lay-by'),
  entry('ahd2-card-003', 'the fourth bedtime story of the night'),
  entry('ahd2-card-004', 'a costume made from a cereal box at midnight'),
  entry('ahd2-card-005', 'a baby who only sleeps in a moving car'),
  entry('ahd2-card-006', 'a soft play centre on a wet Saturday'),
  entry('ahd2-card-007', 'a godparent who has never met the baby'),
  entry('ahd2-card-008', 'a lanyard with a very optimistic job title'),
  entry('ahd2-card-009', 'a trust exercise that ended with a sprained wrist'),
  entry('ahd2-card-010', 'a pay rise in the form of free pizza'),
  entry('ahd2-card-011', 'a laptop that updates mid-presentation'),
  entry('ahd2-card-012', 'a password with forty special characters'),
  entry('ahd2-card-013', 'a smartwatch that counts washing up as cardio'),
  entry('ahd2-card-014', 'a last-seen time that ruins an alibi'),
  entry('ahd2-card-015', 'a neighbour who waves for far too long'),
  entry('ahd2-card-016', 'the most competitive Christmas lights on the street'),
  entry('ahd2-card-017', 'a parcel left with the neighbour you avoid'),
  entry('ahd2-card-018', 'a lilo the size of a double bed'),
  entry('ahd2-card-019', 'a budget airline’s idea of legroom'),
  entry('ahd2-card-020', 'a passport photo from your worst year'),
  entry('ahd2-card-021', 'a delayed flight and an open bar'),
  entry('ahd2-card-022', 'a taxi meter that speeds up after midnight'),
  entry('ahd2-card-023', 'a phone with eleven missed calls from Mum'),
  entry('ahd2-card-024', 'a physio who keeps saying “at your age”'),
  entry('ahd2-card-025', 'a pair of reading glasses on a chain'),
  entry('ahd2-card-026', 'a back injury caused by a sneeze'),
  entry('ahd2-card-027', 'a tax return filed at five to midnight'),
  entry('ahd2-card-028', 'a cashback card that has earned 38p'),
  entry('ahd2-card-029', 'a direct debit nobody can explain'),
  entry('ahd2-card-030', 'a christening gown with a red wine stain'),
  entry('ahd2-card-031', 'a marquee in a strong wind'),
  entry('ahd2-card-032', 'a best man with a laminated speech'),
  entry('ahd2-card-033', 'an in-law with strong views on gravy'),
  entry('ahd2-card-034', 'an engagement ring hidden in a pudding'),
  entry('ahd2-card-035', 'a second date at a garden centre'),
  entry('ahd2-card-036', 'a spin class run like a military drill'),
  entry('ahd2-card-037', 'a protein shake left in a hot car'),
  entry('ahd2-card-038', 'a dad recording a voice note at full volume'),
]);

/** Same Page: everyday grown-up prompts with a few obvious answers to match on. */
export const depth2SamePageEntries = Object.freeze([
  // Parenting fatigue.
  entry('ahd2-samepage-001', 'Name something a toddler refuses to wear.'),
  entry('ahd2-samepage-002', 'Name something parents use to bribe a child.'),
  entry('ahd2-samepage-003', 'Name a phrase a tired parent says a hundred times a day.'),
  entry('ahd2-samepage-004', 'Name something new parents stop doing once the baby arrives.'),
  // Work and office politics.
  entry('ahd2-samepage-005', 'Name something people do in a meeting instead of listening.'),
  entry('ahd2-samepage-006', 'Name a phrase in a job advert that is really a warning.'),
  entry('ahd2-samepage-007', 'Name something that goes missing from the office stationery cupboard.'),
  entry('ahd2-samepage-008', 'Name an excuse for still being on mute.'),
  entry('ahd2-samepage-009', 'Name a freebie people bring home from a work conference.'),
  // Technology.
  entry('ahd2-samepage-010', 'Name an app people open without thinking.'),
  entry('ahd2-samepage-011', 'Name a password people really use.'),
  entry('ahd2-samepage-012', 'Name a gadget people always forget to charge.'),
  entry('ahd2-samepage-013', 'Name something adults look up online at 3am.'),
  // Money and admin.
  entry('ahd2-samepage-014', 'Name a letter people leave unopened on the side.'),
  entry('ahd2-samepage-015', 'Name something you need proof of address for.'),
  entry('ahd2-samepage-016', 'Name a cost of running a car.'),
  entry('ahd2-samepage-017', 'Name a sign that payday is still a week away.'),
  // Nights out and hangovers.
  entry('ahd2-samepage-018', 'Name a sign that you have turned into your parents.'),
  entry('ahd2-samepage-019', 'Name a promise people make during a hangover.'),
  entry('ahd2-samepage-020', 'Name something you order at the bar when it is your round.'),
  // Weddings.
  entry('ahd2-samepage-021', 'Name a wedding job that always goes to a relative.'),
  entry('ahd2-samepage-022', 'Name something that gets thrown at a wedding.'),
  entry('ahd2-samepage-023', 'Name a sign someone is about to propose.'),
  // Family as adults.
  entry('ahd2-samepage-024', 'Name a gadget you end up setting up for your parents.'),
  entry('ahd2-samepage-025', 'Name something adults only do at their parents’ house.'),
  entry('ahd2-samepage-026', 'Name a topic to avoid at Sunday lunch with the family.'),
  // Ageing.
  entry('ahd2-samepage-027', 'Name a noise people make getting up off the sofa.'),
  entry('ahd2-samepage-028', 'Name something people over fifty carry everywhere.'),
  // Holidays.
  entry('ahd2-samepage-029', 'Name something you check after a fortnight away from home.'),
  entry('ahd2-samepage-030', 'Name something you buy at a motorway services.'),
  entry('ahd2-samepage-031', 'Name a reason a flight gets delayed.'),
  // Gyms.
  entry('ahd2-samepage-032', 'Name a reason people sign up for a gym.'),
  entry('ahd2-samepage-033', 'Name something people take into the gym with them.'),
  // Neighbours and shared homes.
  entry('ahd2-samepage-034', 'Name a reason to knock on a neighbour’s door.'),
  entry('ahd2-samepage-035', 'Name a rule on a shared-house noticeboard.'),
  // Dating and relationships.
  entry('ahd2-samepage-036', 'Name a place couples first meet.'),
  entry('ahd2-samepage-037', 'Name something couples share once they move in together.'),
  // Group chats.
  entry('ahd2-samepage-038', 'Name a reason a group chat suddenly goes quiet.'),
  entry('ahd2-samepage-039', 'Name a group chat most adults end up in.'),
]);

/** Spot the Bluff: the hint is the answer shape the bluffer is told (from bluff-hints.js). */
export const depth2BluffEntries = Object.freeze([
  shaped('ahd2-bluff-001', 'An occasion or a moment', 'What is a terrible time to realise your phone is not on silent?'),
  shaped('ahd2-bluff-002', 'Something to wear', 'What would you wear to meet your partner’s very posh parents?'),
  shaped('ahd2-bluff-003', 'A reason or an excuse', 'Give an excuse for missing the school nativity.'),
  shaped('ahd2-bluff-004', 'A reason or an excuse', 'Give a reason to leave the work group chat.'),
  shaped('ahd2-bluff-005', 'Something somebody might say', 'What might a sleep-deprived parent say to a toddler at 5am?'),
  shaped('ahd2-bluff-006', 'Something somebody might say', 'What might a dad say when he finds the heating on in October?'),
  shaped('ahd2-bluff-007', 'A job', 'Name a job you would hate to be doing on Christmas Day.'),
  shaped('ahd2-bluff-008', 'Something that happens', 'Name something that could go wrong at a christening.'),
  shaped('ahd2-bluff-009', 'Something that someone does', 'Name something people do at parents’ evening to look keen.'),
  shaped('ahd2-bluff-010', 'A place', 'Name a place a tired parent hides for five minutes alone.'),
  shaped('ahd2-bluff-011', 'A sound, or something that makes one', 'Name a sound that wakes a parent at 3am.'),
  shaped('ahd2-bluff-012', 'Something to eat or drink', 'Name a snack a parent eats while hiding in the kitchen.'),
  shaped('ahd2-bluff-013', 'A name or a title', 'Give a nickname for the dad who coaches the school football team.'),
  shaped('ahd2-bluff-014', 'An object you could pick up or point at', 'Name an object that always turns up in the washing machine.'),
  shaped('ahd2-bluff-015', 'Something from everyday life', 'Name something people pretend to enjoy at a work away-day.'),
  shaped('ahd2-bluff-016', 'A living creature', 'Name a creature that might move into a damp rented flat.'),
]);

/**
 * Floor Time (After Hours): grown-up debates with two or more arguable sides and no answer key.
 * IDs start with "ah-depth2-" so a room's history never mixes them with the family debates.
 */
export const adultDebateDepth2 = Object.freeze([
  // Relationships and dating.
  scene('ah-depth2-joint-account', 'A couple has just moved in together. How should the money work?',
    ['One joint account for everything', 'Separate accounts, split the bills']),
  scene('ah-depth2-phone-passcode', 'You are in a serious relationship. Should you know each other’s phone passcode?',
    ['Yes: there is nothing to hide', 'No: a bit of privacy is healthy']),
  scene('ah-depth2-move-in-six-months', 'A couple has been together six months and one lease is ending. Should they move in?',
    ['Yes: save the rent and find out', 'No: wait at least a year']),
  scene('ah-depth2-separate-holidays', 'A couple wants completely different holidays this summer. What is the better plan?',
    ['Compromise on one trip together', 'Separate holidays with friends']),
  scene('ah-depth2-ex-photos', 'Your new partner still keeps an old album full of photos with their ex. Is that fine?',
    ['Fine: it is just history', 'Not fine: time for a clear-out']),
  scene('ah-depth2-public-proposal', 'Someone is planning to propose. Where should it happen?',
    ['In public, with a crowd watching', 'In private, just the two of them']),
  scene('ah-depth2-married-surnames', 'A couple is getting married. What should happen to their surnames?',
    ['Both keep their own names', 'Share one of the two names', 'Combine them with a hyphen']),
  scene('ah-depth2-apps-or-real-life', 'You are single and ready to meet someone. Which is the better route?',
    ['Dating apps, with filters', 'Meeting people out in the real world']),
  scene('ah-depth2-first-date-format', 'You are planning a first date with someone from an app. What works best?',
    ['A drink somewhere quiet to talk', 'An activity like bowling or crazy golf']),
  scene('ah-depth2-two-dates-out', 'After two dates you are just not feeling it. What is the kinder way out?',
    ['An honest message saying so', 'Let the replies slowly fade']),
  scene('ah-depth2-couple-posts', 'A new couple is very happy together. Should the relationship go online?',
    ['Yes: post the couple photos', 'No: keep it off social media']),
  scene('ah-depth2-location-sharing', 'A couple’s phones can share live locations all the time. Should they?',
    ['Yes: handy and reassuring', 'No: that is a bit too much']),
  scene('ah-depth2-read-receipts', 'Your messaging app lets you switch read receipts on or off. Which is right?',
    ['On: honesty about who has read it', 'Off: freedom to reply later']),
  // Work and office politics.
  scene('ah-depth2-salary-talk', 'Colleagues are chatting at the pub after work. Should they share what they earn?',
    ['Yes: it keeps pay fair', 'No: some things stay private']),
  scene('ah-depth2-email-sign-off', 'You are finishing a work email to someone you barely know. How should you sign off?',
    ['Kind regards', 'Cheers', 'Just your name']),
  scene('ah-depth2-office-romance', 'Two colleagues have started dating. How should they handle it at work?',
    ['Tell the team straight away', 'Keep it secret as long as possible']),
  scene('ah-depth2-boss-round', 'The boss offers to buy a round at the leaving do. What do you order?',
    ['Something modest and polite', 'The most expensive thing behind the bar']),
  scene('ah-depth2-handing-in-notice', 'You have landed a new job. How should you leave the old one?',
    ['A gracious handover and cake', 'The shortest polite email possible']),
  scene('ah-depth2-cold-at-work', 'A colleague turns up with a streaming cold and a box of tissues. What are they?',
    ['Dedicated: a real team player', 'Selfish: they should be at home']),
  scene('ah-depth2-reply-all-storm', 'Someone has replied all to the whole company. Now others are joining in. What do you do?',
    ['Reply all asking everyone to stop', 'Say nothing and enjoy the chaos']),
  scene('ah-depth2-desk-lunch', 'It is a busy weekday at work. Where should a grown-up eat lunch?',
    ['At the desk, to leave on time', 'Away from the desk, no matter what']),
  // Money and admin.
  scene('ah-depth2-buy-or-rent', 'You have finally saved a deposit. What is the better move?',
    ['Buy a small flat now', 'Keep renting somewhere nicer']),
  scene('ah-depth2-expensive-stag', 'Your best mate’s stag or hen weekend costs six hundred pounds. You are broke. What now?',
    ['Go and live on beans for a month', 'Skip it and send a lovely gift']),
  scene('ah-depth2-rent-to-parents', 'A grown-up child has moved back home to save money. Should they pay rent?',
    ['Yes: fair is fair', 'No: every penny goes on the deposit']),
  scene('ah-depth2-room-sizes', 'One bedroom in the shared flat is twice the size of the others. How should rent be split?',
    ['Equal shares for everyone', 'Pay according to room size']),
  // Nights out.
  scene('ah-depth2-shots-round', 'The night is going well when someone orders a round of shots. What is the wise move?',
    ['Join in: it is a celebration', 'Quietly swap yours for water']),
  scene('ah-depth2-empty-dance-floor', 'The wedding disco has started but the dance floor is empty. Should you go first?',
    ['Yes: someone has to start it', 'No: wait for the third song']),
  scene('ah-depth2-last-train', 'The night is brilliant but the last train leaves in ten minutes. What do you do?',
    ['Run for the train', 'Stay out and pay for a taxi']),
  scene('ah-depth2-birthday-night', 'Your birthday night out needs a plan. Where should it happen?',
    ['The pub until closing time', 'A club until three in the morning']),
  // Weddings.
  scene('ah-depth2-wedding-abroad', 'A couple is choosing where to get married. Which is the better wedding?',
    ['Abroad: guests make a holiday of it', 'At home, so everyone can come']),
  scene('ah-depth2-unplugged-ceremony', 'The ceremony is about to start. Should guests put their phones away?',
    ['Yes: an unplugged ceremony', 'No: let guests take photos']),
  scene('ah-depth2-evening-invite', 'You have been invited to the evening do only, not the day. What do you do?',
    ['Go and dance anyway', 'Send a card and politely decline']),
  // Family as adults and parenting fatigue.
  scene('ah-depth2-parents-downsize', 'Your parents want to sell the family home and downsize. How do you react?',
    ['Back them: it is their life', 'Beg them to keep your old bedroom']),
  scene('ah-depth2-family-villa', 'Your parents and adult siblings are planning a week away together. How should it work?',
    ['One big villa for everyone', 'Separate places close by']),
  scene('ah-depth2-sibling-presents', 'The grown-up siblings all buy each other Christmas presents. Should that change?',
    ['Keep buying for everyone', 'Switch to a Secret Santa']),
  scene('ah-depth2-grandparent-childcare', 'The grandparents offer free childcare three days a week. Do you accept?',
    ['Yes, gratefully', 'No: pay for nursery and keep the peace']),
  scene('ah-depth2-restaurant-tablet', 'Tired parents are out for dinner with a restless toddler. What should happen?',
    ['Hand over the tablet and eat in peace', 'No screens at the table, ever']),
  scene('ah-depth2-kids-party-size', 'Your child is turning five. What kind of party should it be?',
    ['Book a venue and invite the whole class', 'A few friends round for cake']),
  scene('ah-depth2-baby-name-reveal', 'Parents-to-be have chosen a baby name. When should they share it?',
    ['Tell everyone now', 'Keep it secret until the birth']),
  scene('ah-depth2-toddler-in-bed', 'A toddler climbs into your bed at three every morning. What do you do?',
    ['Let them stay and get some sleep', 'Walk them back to their room every time']),
  // Ageing.
  scene('ah-depth2-going-grey', 'Your first grey hairs have arrived in force. What is the plan?',
    ['Keep dyeing it for ever', 'Let the grey take over']),
  scene('ah-depth2-retire-early', 'You can retire at fifty-five on a modest income, or work on. Which is the better life?',
    ['Retire early and live simply', 'Work longer and retire comfortably']),
  // Holidays.
  scene('ah-depth2-all-inclusive', 'You are booking a week in the sun. Which kind of holiday wins?',
    ['All-inclusive: never leave the resort', 'Self-catering: explore every day']),
  scene('ah-depth2-airport-arrival', 'Your flight leaves at ten in the morning. When should you get to the airport?',
    ['Three hours early, just in case', 'With minutes to spare']),
  scene('ah-depth2-holiday-emails', 'You are on holiday and your work phone is in your bag. What is the rule?',
    ['Check email once a day', 'Delete the app until you are home']),
  // Gyms.
  scene('ah-depth2-gym-time', 'You have finally committed to the gym. When should you go?',
    ['Six in the morning, before work', 'In the evening, after work']),
  scene('ah-depth2-gym-chat', 'Someone wants to chat between sets at the gym. Is that acceptable?',
    ['Yes: the gym is social', 'No: headphones in means no talking']),
  // Neighbours.
  scene('ah-depth2-overhanging-tree', 'Your neighbour’s tree hangs right over your garden. What do you do?',
    ['Trim your side quietly', 'Knock and ask first']),
  scene('ah-depth2-neighbour-friends', 'New neighbours have moved in next door. How friendly should you be?',
    ['Proper friends: drinks and spare keys', 'A polite nod is plenty']),
  // Dark humour.
  scene('ah-depth2-own-funeral', 'You are planning your own funeral in advance. What kind of send-off do you want?',
    ['A party with a free bar', 'A short service and everyone home by four']),
  scene('ah-depth2-ashes', 'Your will must say what happens to your ashes. Which is the best choice?',
    ['Scattered somewhere beautiful', 'On the mantelpiece, keeping an eye on things', 'Sent up in a firework']),
  scene('ah-depth2-zombie-colleague', 'The zombie apocalypse starts during office hours. Which colleague do you stick with?',
    ['The first aider', 'The one who never panics', 'The one with a van']),
]);

export const depth2Punchlines = texts(depth2PunchlineEntries);
export const depth2Blanks = texts(depth2BlankEntries);
export const depth2Cards = texts(depth2CardEntries);
export const depth2SamePage = texts(depth2SamePageEntries);
export const depth2Bluffs = texts(depth2BluffEntries);
