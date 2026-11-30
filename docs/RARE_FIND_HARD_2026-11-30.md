# Rare Find Hard room sets, 30 November 2026

This batch adds **22 Hard finite answer sets** for Rare Find **room scoring**. They are in `rare-find-hard-2026-11-30.js` and are joined into `rareFindBank` in `rare-find-bank.js` in the same way as the reviewed 30 November sets.

| Room-scoring pool | Easy (1–2) | Medium (3–4) | Hard (5–6) | Total |
| --- | ---: | ---: | ---: | ---: |
| Before | 31 | 20 | 5 | 56 |
| After | 31 | 20 | **27** | 78 |

These counts come from `node scripts/content-inventory.mjs` (`factual.rare.room.byBand`). The measured-panel edition (`rare-panel-data.json`, 15 sets, 0 Hard) is unchanged. No survey frequency, popularity figure or percentage was created. Every new set scores on what the room itself answered.

## What each record carries

- `answers`: the full finite membership, with between 4 and 24 members.
- `aliases`: common spellings, short forms and older names that should count. `normaliseRare` already ignores case, accents, punctuation and a leading "The", "A" or "An".
- `nearMisses`: plausible answers that are **not** members. These are data only. They are never in the answer map, so a player who types one goes to the TV host's normal review step and is not scored automatically. The test suite checks that none of them resolves to a member.
- `source` (and `sources` when two were needed), `evidence`, `factualScope`, `verifiedOn` / `reviewedOn: '2026-11-30'`, `status: 'verified'`.
- `mayChange: true` with `asOf: '2026-11-30'` for lists that a governing body could change: euro area, SI prefixes, ICC Full Members and IAU dwarf planets. The as-of date also appears in the question where it matters.

## Answers stay hidden until the reveal

This batch does not change `rare-find.js`. During answer entry, `publicRare` sends phones and the TV only the question, the category, the difficulty and submission counts. It never sends `answers`, `aliases`, `nearMisses`, the source or results. `test/rare-find-hard.test.js` plays a Hard round on a real server. It checks that no member of the answer list appears in either view's party state before the reveal. It also checks that a near miss ("South Korea") goes to host review, that an alias ("DPRK") shares a group with its canonical answer ("North Korea"), and that the next round stays in the Hard band.

As before, the TV host gets the canonical list as a "Match:" dropdown during the review step. That step only opens after every answer is locked, and only when someone typed an answer that is not recognised. Phones never get the list.

## The sets

| id | Question (short) | Members | Level | Source |
| --- | --- | ---: | ---: | --- |
| `euro-area-members-2026` | EU member state using the euro, as of Nov 2026 | 21 | 5 | ECB, euro area page |
| `si-prefixes-2022` | One of the 24 SI prefixes, quecto to quetta | 24 | 5 | BIPM SI prefixes |
| `icc-full-members-2026` | ICC Full Member, as of Nov 2026 | 12 | 5 | ICC committees page (Full Members table) |
| `germany-nine-land-neighbours` | Country with a land border with Germany | 9 | 5 | deutschland.de (German government portal) |
| `china-fourteen-land-neighbours` | Country with a land border with China | 14 | 6 | Official 2024 Foreign Investment Guide (gov.cn): 14 countries; Chinese embassy geography page: names |
| `european-communities-founding-six` | Founding six of the European Communities (1951/1957) | 6 | 5 | EU official history, 1945–59 |
| `canada-ten-provinces` | One of Canada's ten provinces (not territories) | 10 | 5 | canada.ca Intergovernmental Affairs |
| `lanthanoid-elements` | Lanthanoid, La to Lu (57–71) | 15 | 6 | IUPAC periodic table page (La to Lu) |
| `alkaline-earth-metals` | Group 2 element | 6 | 5 | Britannica, alkaline-earth metal |
| `six-quark-flavours` | Quark flavour in the Standard Model | 6 | 5 | CERN, Standard Model |
| `iau-dwarf-planets-2026` | IAU-recognised dwarf planet, as of Nov 2026 | 5 | 5 | NASA, dwarf planets |
| `uranus-five-major-moons` | Major moon of Uranus | 5 | 6 | NASA, Uranus moons |
| `atmosphere-five-layers` | Layer of Earth's atmosphere, as NOAA lists them | 5 | 5 | NOAA JetStream |
| `ivy-league-eight` | Ivy League member | 8 | 5 | ivyleague.com history page |
| `nhl-original-six` | NHL "Original Six" team, 1942–1967 | 6 | 5 | NHL.com, a brief history of the league |
| `seven-hills-of-rome` | Traditional Seven Hills of Rome | 7 | 6 | Britannica, Seven Hills of Rome |
| `nine-greek-muses` | One of the nine Muses | 9 | 6 | Britannica, Muse |
| `bronte-seven-novels` | Novel by Charlotte, Emily or Anne Brontë | 7 | 5 | Brontë Society; Britannica, Brontë family |
| `dickens-fifteen-novels` | Dickens novel (14 completed + Edwin Drood; not the Christmas Books) | 15 | 5 | Dickens Fellowship, Dickens as fiction writer |
| `declaration-signing-thirteen-states` | State whose delegates signed the Declaration of Independence | 13 | 5 | US National Archives, Declaration transcript |
| `caspian-sea-five-shores` | Country with a Caspian Sea coastline | 5 | 5 | Britannica, Caspian Sea; UNEP Tehran Convention |
| `switzerland-four-national-languages` | Swiss national language (Constitution Art. 4) | 4 | 5 | Swiss FDFA (quotes Article 4) |

The full URLs are in the data file.

### Why these sets are Hard

The room-scoring levels follow the authored scale already used in the bank: a set is Hard when most of the group cannot list its members, but each member is within reach of someone who knows the subject.

- **Large geography and politics lists** (euro area, ICC, China, Germany, Canada, 13 states). Most people know a few members. The rarer ones are where the points are: Bulgaria and Croatia in the euro area; Afghanistan and Ireland as Full Members; Bhutan and Tajikistan as China's neighbours; Luxembourg as Germany's neighbour; Prince Edward Island and Saskatchewan as provinces; Delaware and Rhode Island as 1776 states. Each set also has a near miss that people commonly give: Montenegro and Kosovo use the euro without being in the euro area; Scotland and the Netherlands are not Full Members; the three Canadian territories are not provinces; South Korea does not border China; Liechtenstein does not border Germany. The China set is level 6 because it is long and includes Central Asian states that are easy to forget.
- **Science** (SI prefixes, lanthanoids, Group 2, quarks, dwarf planets, Uranus moons, atmosphere). These follow the existing Hard pattern of halogens and alkali metals. Players reach for kilo and milli, or Pluto and Ceres, so the rarer members (ronto, gadolinium, strontium, charm, Makemake, Umbriel, mesosphere) spread the room. The lanthanoids and Uranus moons are level 6 because they need specialist recall. Each set has a common wrong answer it rejects: kibi, yttrium, sodium, gluon, Sedna, Puck, ionosphere.
- **Culture and history** (Muses, Seven Hills, Brontë, Dickens, Original Six, Ivy League, EC six, Swiss languages). These need closed-list knowledge with traps: Janiculum is not one of the Seven Hills; Mnemosyne is the Muses' mother, not a Muse; Emma is Charlotte Brontë's unfinished fragment; A Christmas Carol is one of Dickens's Christmas Books, which the prompt excludes; New York Islanders and Penn State are not members; the UK was not a founding member. The Muses and Seven Hills are level 6.

### Aliases worth knowing

Holland → Netherlands; Czechia → Czech Republic; DPRK / Burma / Viet Nam / Lao PDR / Kirghizstan → the canonical country; West Germany → Germany; PEI, BC, Newfoundland → the province; deka → deca; beauty / truth → bottom / top quark; UPenn / University of Pennsylvania → Penn; city or nickname alone → the Original Six team ("New York" alone is not accepted because it could mean the Islanders); Coelian, Latin forms and "… Hill" → the Seven Hills; Polymnia / Kalliope / Kleio → the Muse; Swiss German and Rumantsch / Romansch → German / Romansh.

## Verification notes

All membership lists were checked on 30 November 2026 against the cited page. Pages read directly: ECB, BIPM, deutschland.de, ICC committees, EU history, canada.ca, IUPAC, CERN, NASA (two pages), NOAA, ivyleague.com, NHL.com, the Dickens Fellowship, the National Archives, FDFA, and the gov.cn PDF (the passage giving 14 neighbours). Britannica and the Brontë Society refused direct fetches (HTTP 403). For alkaline-earth metals, the Seven Hills, the Muses, the Caspian Sea and the Brontë novels, membership was confirmed from the sources' indexed text through search, with a second source where available (Tehran Convention/UNEP for the Caspian). As in the 30 November factual review, this is not a fresh live page capture.

The Chinese embassy geography page is an older text and still lists Sikkim separately. The data does not use that: Sikkim is in `nearMisses`, and the count of 14 comes from the 2024 official guide.

## Left out

- **Commonwealth realms**: whether Jamaica stays a realm could not be confirmed against a current official source, and royal.uk's realms page returned 404.
- **FIFA World Cup winners, a current James Bond actor list, Premier League clubs by season**: these were rejected as too dependent on recent results or casting, or too easy for this band.
- **South Africa's 12 official languages**: dropped because several spellings could not be aliased fairly.
- **Countries on the equator**: dropped because sources disagree on whether water-only crossings count, the Maldives for example.
- **The Twelve Olympians, Shakespeare's tragedies, Tudor monarchs (Lady Jane Grey)**: membership is contested between sources.

Not changed: the scoring engine, the measured-panel data, `public/content-updates.js`, `public/content-date.js` (`factsCheckedOn`), `docs/CONTENT_INVENTORY_2026-11-30.json` and README. This batch is not a whole-bank fact review.
