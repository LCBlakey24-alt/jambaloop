// Don't Look! After Hours: an adults-only (18+) word list, added 12 December 2026.
// Used only when the host has switched After Hours on for a Don't Look! room; never mixed
// with the family decks in dont-look-words.js. The words go to the TV and to every phone
// except the guesser's, exactly like the family words, and stay on the server until drawn.
//
// House rules (as after-hours.js): grown-up life, dark humour, innuendo, gross-out humour
// and bodily functions are in. Slurs, anything sexually explicit, real living people,
// brand names, real atrocities or disasters and jokes at any group's expense are out.
// Every entry is something a team can describe, act out or hint at without saying it.
// All original. British English.
//
// The Actions only round draws only from the "Act it out" deck here, so every entry in it
// can be mimed in silence. Words are recorded in history as "look:<word>", so an entry must
// never share its exact wording with a family word.

export const afterHoursLookDecks = Object.freeze(Object.fromEntries(Object.entries({
  'Act it out': [
    'Doing the walk of shame', 'Holding back a mate’s hair', 'Sneaking in at 4am',
    'Hiding a hangover in a meeting', 'Carrying the bride to bed', 'Squeezing into control pants',
    'Weeing behind a hedge', 'Blowing into a breathalyser', 'Doing the dad dance at a disco',
    'Waking up in the bath', 'Opening a bottle with your teeth', 'Downing a pint',
    'Doing a tequila slammer', 'Riding a mechanical bull', 'Climbing out of a bedroom window',
    'Hiding from the bailiffs', 'Crawling to the loo after curry', 'Wafting away a smell',
    'Faking a sneeze to cover a fart', 'Wrestling into a wetsuit', 'Doing the conga at a wake',
    'Being frisked by a bouncer', 'Losing a shoe at closing time', 'Plucking a nose hair',
    'Squeezing a spot in the mirror', 'Picking out a wedgie', 'Doing yoga with a hangover',
    'Hiding a love bite with a scarf', 'Putting on fake tan badly', 'Getting your back waxed',
    'Being seasick on a ferry', 'Faking sleep when the baby cries', 'Eating a kebab in a taxi',
    'Carrying a passed-out mate home', 'Sniffing yesterday’s socks', 'Scratching your bum in public',
    'Burping the alphabet', 'Fainting at the sight of blood', 'Walking home carrying your heels',
    'Texting your ex at midnight', 'Hoovering up the evidence', 'Going skinny dipping in the sea',
  ],
  'Night out': [
    'Hangover', 'Beer goggles', 'Last orders', 'Kebab shop', 'Lock-in', 'Pub crawl', 'Stag do', 'Hen do',
    'Tequila', 'Bouncer', 'Taxi queue', 'Hair of the dog', 'Sambuca', 'Shots', 'Bar tab', 'Sticky dance floor',
    'Night bus', 'Hip flask', 'Happy hour', 'Designated driver', 'Cloakroom ticket', 'Drinking game',
    'Dance-off', 'Beer garden', 'Closing time', 'Pre-drinks', 'Chips at three in the morning', 'Wine o’clock',
  ],
  'Grown-up life': [
    'Mortgage', 'Midlife crisis', 'Divorce', 'Prenup', 'Overdraft', 'Hot flush', 'Tax return', 'Vasectomy',
    'Colonoscopy', 'Pension', 'Hair transplant', 'Lip filler', 'Speed awareness course', 'Couples therapy',
    'Mother-in-law', 'Life insurance', 'Reading glasses', 'Bald patch', 'Beer belly', 'Dad bod', 'Comb-over',
    'Payday loan', 'Council tax', 'Jury service', 'Parking fine', 'Bunion', 'Stairlift', 'Dentures',
  ],
  'Dating and romance': [
    'First date', 'Blind date', 'Speed dating', 'Ghosting', 'Wingman', 'Chat-up line', 'Dating app', 'Catfish',
    'Rebound', 'Third wheel', 'Honeymoon', 'Affair', 'Toyboy', 'Lingerie', 'Engagement ring', 'Love letter',
    'Pillow talk', 'Candlelit dinner', 'Cold feet', 'Friend zone', 'Red flag', 'Long-distance relationship',
    'Matchmaker', 'Dirty weekend', 'Wedding night', 'Mistletoe kiss', 'Secret admirer', 'Plus-one',
  ],
  'Bodily functions': [
    'Burp', 'Fart', 'Bad breath', 'Body odour', 'Belly button fluff', 'Ingrowing toenail', 'Nose hair', 'Verruca',
    'Cold sore', 'Snoring', 'Sweaty armpits', 'Morning breath', 'Food baby', 'Projectile vomit', 'Heartburn',
    'Earwax', 'Dandruff', 'Bogey', 'Nosebleed', 'Pins and needles', 'Builder’s bum', 'Sweat patch', 'Athlete’s foot',
    'Piles', 'Laxative', 'Hairy back', 'Ear hair', 'Toe cheese',
  ],
  'Office misery': [
    'Reply all', 'Team-building day', 'Performance review', 'Redundancy', 'Hot-desking', 'Office party',
    'Fire drill', 'Out-of-office reply', 'Sick day', 'Expenses claim', 'Lanyard', 'Passive-aggressive email',
    'Water cooler', 'Annual leave', 'Away day', 'Mandatory fun', 'Pay rise', 'Leaving card', 'Commute',
    'Open-plan office', 'Monday morning', 'Spreadsheet', 'Payslip', 'Office gossip', 'Printer jam',
    'Line manager', 'Notice period', 'Pointless meeting',
  ],
  'Dark side': [
    'Funeral', 'Wake', 'Coffin', 'Hearse', 'Undertaker', 'Séance', 'Will reading', 'Inheritance', 'Gravestone',
    'Grim Reaper', 'Crematorium', 'Eulogy', 'Deathbed confession', 'Last rites', 'Embalming', 'Alibi',
    'Ransom note', 'Poison', 'Getaway car', 'Crime scene', 'Exorcism', 'Witness protection', 'Faked death',
    'Hitman', 'Afterlife', 'Urn', 'Family feud', 'Midnight burial',
  ],
}).map(([name, words]) => [name, Object.freeze(words)])));

/** The After Hours decks the Actions only round may draw from: every entry can be mimed. */
export const afterHoursActDecks = Object.freeze(['Act it out']);
