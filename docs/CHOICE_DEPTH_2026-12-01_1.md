# Multiple-choice and true/false depth, batch 1 (1 December 2026)

This batch deepens nine everyday topics so that a group can play one topic and band for many rounds without repeats. The target, measured through the real selector (`settingsOptions({mode:'classic', category, format, questionDifficulty, difficulty:'standard'}).available` in `settings-options.js`), was **30 multiple-choice and 15 true/false questions in every band**: Easy (levels 1–2), Medium (3–4) and Hard (5–6). Every topic now meets it.

- **369 new records:** 238 multiple choice and 131 true/false, in [`verified-choice-1-2026-12-01.js`](../verified-choice-1-2026-12-01.js), ids `mc1-…`.
- **All 369 are `verified`:** each names an official or primary page that was opened on 1 December 2026, with an evidence note and its factual scope. None relies on Wikipedia.
- This is a bounded addition. It does not re-check the whole library, and `factsCheckedOn` in `public/content-date.js` is unchanged.

## Before and after

Questions available per band through `settingsOptions`, before → after. MC = multiple choice, T/F = true/false.

| Topic | MC Easy | MC Medium | MC Hard | T/F Easy | T/F Medium | T/F Hard |
|---|---:|---:|---:|---:|---:|---:|
| General knowledge | 33 → 33 | 23 → 30 | 13 → 30 | 12 → 15 | 12 → 17 | 9 → 18 |
| History | 25 → 30 | 29 → 31 | 18 → 33 | 12 → 15 | 12 → 15 | 9 → 16 |
| World News | 10 → 30 | 22 → 30 | 15 → 35 | 6 → 15 | 6 → 15 | 13 → 15 |
| Christmas | 26 → 30 | 21 → 30 | 13 → 30 | 12 → 15 | 12 → 16 | 9 → 16 |
| Entertainment | 31 → 32 | 27 → 31 | 13 → 30 | 12 → 15 | 12 → 15 | 9 → 16 |
| Geography | 34 → 34 | 27 → 31 | 15 → 31 | 12 → 15 | 12 → 15 | 9 → 15 |
| Science | 31 → 31 | 27 → 33 | 13 → 37 | 12 → 15 | 12 → 16 | 9 → 17 |
| Food | 26 → 31 | 30 → 30 | 13 → 30 | 12 → 15 | 12 → 16 | 9 → 16 |
| Music | 27 → 30 | 34 → 34 | 14 → 31 | 12 → 15 | 12 → 15 | 9 → 16 |

The Christmas figures are the same with the room's Christmas setting on or off.

Records added per topic, by band (Easy / Medium / Hard):

| Topic | MC | T/F | True share of T/F |
|---|---|---|---:|
| Science | 0 / 6 / 24 | 3 / 4 / 8 | 9 of 15 |
| General knowledge | 0 / 7 / 17 | 3 / 5 / 9 | 10 of 17 |
| Geography | 0 / 4 / 16 | 3 / 3 / 6 | 6 of 12 |
| Food | 5 / 0 / 17 | 3 / 4 / 7 | 8 of 14 |
| Music | 3 / 0 / 17 | 3 / 3 / 7 | 8 of 13 |
| History | 5 / 2 / 15 | 3 / 3 / 7 | 8 of 13 |
| Entertainment | 1 / 4 / 17 | 3 / 3 / 7 | 8 of 13 |
| Christmas | 4 / 9 / 17 | 3 / 4 / 7 | 8 of 14 |
| World News | 20 / 8 / 20 | 9 / 9 / 2 | 11 of 20 |

## How the records are built

- **Schema:** the same frozen `reviewed(...)` record as [`verified-supply-2026-11-30.js`](../verified-supply-2026-11-30.js): `id`, `type`, `difficulty`, `prompt`, `answer`, `source`, `evidence`, `factualScope`, `verifiedOn`, `reviewedOn`, `status` and `mayChange`. Multiple choice adds `distractors`; answers that can change carry `mayChange: true` with `asOf: '2026-12-01'`.
- **Wiring, as for the 30 November and news packs:** `reviewedChoicesDepthOne` (multiple choice only) joins the verified catalogue in `verified-questions.js`, so `questionAudit()` validates it. `questions.js` adds `reviewedChoiceDepthOne` to its reviewed-format loop, which serves the true/false rows and their citations.
- **Multiple choice:** exactly one defensible answer and three wrong options of the same kind. Where possible the wrong options are real near-misses that are clearly wrong for the question asked: other Grammy nominees, earlier Mercury winners, other Nobel categories, other Shipping Forecast-style names, or other capital cities in the region.
- **True/false:** plain statements with a 35–65% true share in every topic. False statements contradict the source outright, never on a technicality.
- **Dates:** every news item and every award names its year. Prompts avoid the time-sensitive guard's "current/latest/record" wording; facts that can change (bank holidays, banknotes, shipping areas, Mercury rules, Christmas Lectures record) carry `mayChange` with an as-of date.
- **Numeric balance:** no new multiple-choice row has four plain numeric options, so the numeric-rank balance in `test/numeric-distractor-balance.test.js` is unchanged. One row, Parmigiano Reggiano's minimum maturing time, has options written as "At least 3 / 12 / 24 / 36 months". Its answer is the second smallest, and it is not evenly spaced.
- **Board Race:** `test/content-v5.test.js` expects each level-1 and level-6 pool to fit inside one twelve-question board. So 28 of the hardest additions use level 5 rather than 6; both are Hard. A new test keeps those pools at twelve or fewer.

## Sources used

The pages that could be opened directly were:

- **Measurement and science:** BIPM (SI base units, second, metre, prefixes) and the Nobel Prize API (prizes from 1901 to 2026).
- **Weather:** Met Office "learn about" pages (rainbows, sky, aurora, clouds, fog, snow, hail, hurricanes, lightning, albedo, Coriolis, equinox, winter, forecasting firsts), the Beaufort scale, the Shipping Forecast and UK climate extremes.
- **Oceans and water:** NOAA Ocean Facts and USGS water density.
- **UK government:** GOV.UK (Highway Code, clock changes, bank holidays, honours, jury service, birth registration, protected food names and their specifications, past Prime Ministers, the history of 10 Downing Street, current ministers, the King's Speech 2026, Budget 2026, Commonwealth Games and women's sport news).
- **Institutions:** the Bank of England, ONS baby names 2023, the BSI Kitemark, the World Bank country API (capitals) and English Heritage (Stonehenge, Christmas traditions, Victorian cards).
- **Christmas and nature:** the Woodland Trust (mistletoe, holly, Norway spruce), the RSPB (robin), the Royal Institution (Christmas Lectures), Parks Australia (Christmas Island) and Westminster City Council (Trafalgar Square tree).
- **Music and broadcasting:** the Recording Academy (63rd–68th Grammys and its about page), the Mercury Prize, Glastonbury Festival and the BBC's own "100 objects" history.
- **Sport:** FIFA (2026 World Cup final), the Ryder Cup, World Rugby, Rugby World Cup 2025, England Rugby and England Football.

## Left out

- **Sites that could not be read:**
  - RSC periodic table, HRP (Tower ravens, Hampton Court), Kew, IWM, UNESCO World Heritage, RNLI, Scouts, EBU and Brits: 403 or bot challenge.
  - UK Parliament: Cloudflare challenge.
  - TfL: verification page.
  - Official Charts: 403.
  - Natural History Museum: JavaScript only.
  - The Royal Mint: no response.
  - CIA World Factbook: discontinued.
  - Stilton and Cornish Pasty association pages and the Charles Dickens Museum: 404.
  - NORAD: access denied.

  Facts that depended only on these were not used. Food facts came from the GOV.UK protected-name specifications instead.
- **Not stated on the page opened:**
  - Who scored England's winning penalty and who kept goal in the Women's Euro 2025 final.
  - The 2001 Finisterre-to-FitzRoy Shipping Forecast rename.
  - The 2026 Nobel Peace Prize: the API returned no laureate.
- **Conflicting sources:** NOAA says "less than one percent" of Earth's water is fresh, while USGS counts ice and gives about 2.5%. It was left out.
- **Already covered elsewhere:**
  - Lando Norris's 2025 title (F1 topic).
  - The 2025 and 2026 NBA Finals (NBA topic).
  - The 2025 Nobel Peace Prize (in a World News ordering question).
  - Arsenal's 2025–26 Premier League title (football topic).
  - The Women's Euro 2022.
  - The Mercury winners already in Wikipedia-sourced orders.
- **Judged a trick or ambiguous:**
  - Lloyd George "born in Wales" (he was born in Manchester).
  - H.E.R.'s Song versus Record of the Year.
  - Who "started" the Christmas Lectures. Faraday is credited, but John Millington gave the first series; the question asks who gave the first series.
  - Arlo Parks's year shifted by one.
  - The Royal Institution's first television broadcast.
- **Numeric-only options dropped to keep the balance test untouched:** the Southern Ocean's 60° S limit, the Beaufort force numbers, Christmas Island's 1643 and 64%, and Gladstone's four terms as a multiple-choice question.

## Tests

- `test/choice-depth-1.test.js`:
  - per-band targets through `settingsOptions`, with Christmas on and off;
  - ids, grades, provenance, frozen records and as-of dates;
  - one correct answer among four distinct options, with no length giveaway;
  - true/false balance per topic;
  - every record reaching its band in `makeQuestions` with the right answer, level and `verifiedSourceFor` citation;
  - no prompt repeated from any bank;
  - Board Race pools within one board.
- Also run: `test/numeric-distractor-balance.test.js`, `test/time-sensitive-recheck.test.js`, `node scripts/content-inventory.mjs` (shared-trivia Mixed Bag choice 1,148 → 1,356, true/false 580 → 697; the saved inventory JSON is not edited) and the full `npm test`.

## Every record

"as of" marks a record with `mayChange: true` and `asOf: '2026-12-01'`. For multiple choice the wrong options follow "not:".

### Science

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| sci-tf-penicillin-alone | 6 | T/F | Alexander Fleming received the 1945 Nobel Prize for penicillin alone, without sharing it. | False | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/med/1945) |
| sci-tf-lightning-width | 6 | T/F | A lightning bolt is usually only about 2–3 centimetres wide. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/thunder-and-lightning) |
| sci-tf-equilux | 6 | T/F | The equilux, when day and night are exactly equal, falls a few days before the spring equinox. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/seasons/equinox-and-solstice) |
| sci-tf-double-rainbow-reversed | 5 | T/F | In a double rainbow, the fainter outer bow has its colours in reverse order. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows) |
| sci-tf-curie-two-sciences | 5 | T/F | Marie Curie won Nobel Prizes in both physics and chemistry. | True | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/che/1911) |
| sci-tf-einstein-relativity | 5 | T/F | Albert Einstein’s 1921 Nobel Prize in Physics was awarded for his theory of relativity. | False | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/1921) |
| sci-tf-water-densest-4c | 5 | T/F | Liquid water is at its densest at about 4 °C. | True | [usgs.gov](https://www.usgs.gov/special-topics/water-science-school/science/water-density) |
| sci-tf-si-nine-base-units | 5 | T/F | The SI has nine base units. | False | [bipm.org](https://www.bipm.org/en/measurement-units/si-base-units) |
| sci-tf-fogbow-colours | 4 | T/F | A fogbow is usually more brightly coloured than an ordinary rainbow. | False | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows) |
| sci-tf-low-pressure-anticlockwise | 4 | T/F | In the northern hemisphere, winds blow anticlockwise around areas of low pressure. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/how-weather-works/coriolis-effect) |
| sci-tf-iceberg-above | 3 | T/F | Most of an iceberg’s volume is above the waterline. | False | [usgs.gov](https://www.usgs.gov/special-topics/water-science-school/science/water-density) |
| sci-tf-hail-thunderclouds | 3 | T/F | Hailstones form inside thunderclouds. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/hail) |
| sci-tf-rainbow-sun-behind | 2 | T/F | To see a rainbow, the Sun must be behind you. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows) |
| sci-tf-fog-ground-cloud | 2 | T/F | Fog is a cloud at ground level. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/fog) |
| sci-tf-uk-hurricanes | 2 | T/F | Hurricanes often form in the seas close to the UK. | False | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/hurricanes) |
| sci-kilogram-planck | 6 | MC | Since the 2018 revision of the SI, the kilogram has been defined by fixing the value of which constant? | The Planck constant (not: The speed of light, The Boltzmann constant, The Avogadro constant) | [bipm.org](https://www.bipm.org/en/measurement-units/si-base-units) |
| sci-kelvin-boltzmann | 6 | MC | Which constant is used to define the kelvin in today’s SI? | The Boltzmann constant (not: The Planck constant, The elementary charge, The gravitational constant) | [bipm.org](https://www.bipm.org/en/measurement-units/si-base-units) |
| sci-ampere-elementary-charge | 6 | MC | The SI ampere is defined by fixing the value of which constant? | The elementary charge (not: The Avogadro constant, The speed of light, The Boltzmann constant) | [bipm.org](https://www.bipm.org/en/measurement-units/si-base-units) |
| sci-hodgkin-technique | 6 | MC | Dorothy Crowfoot Hodgkin won the 1964 Nobel Prize in Chemistry for finding the structures of biochemical substances using what? | X-ray techniques (not: Electron microscopes, Mass spectrometry, Radio telescopes) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/che/1964) |
| sci-ross-malaria | 6 | MC | Ronald Ross won the 1902 Nobel Prize in Physiology or Medicine for his work on which disease? | Malaria (not: Cholera, Tuberculosis, Smallpox) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/med/1902) |
| sci-mole-avogadro | 5 | MC | Which constant defines the mole, the SI unit for amount of substance? | The Avogadro constant (not: The Boltzmann constant, The speed of light, The Planck constant) | [bipm.org](https://www.bipm.org/en/measurement-units/si-base-units) |
| sci-second-caesium | 5 | MC | Atoms of which element are used to define the SI second? | Caesium (not: Rubidium, Hydrogen, Strontium) | [bipm.org](https://www.bipm.org/en/si-base-units/second) |
| sci-metre-speed-of-light | 5 | MC | The SI metre is defined by fixing the value of which quantity? | The speed of light in a vacuum (not: The speed of sound in air, The length of a platinum bar, The radius of the Earth) | [bipm.org](https://www.bipm.org/en/si-base-units/metre) |
| sci-curie-1911-elements | 5 | MC | Marie Curie’s 1911 Nobel Prize in Chemistry recognised her discovery of which two elements? | Radium and polonium (not: Uranium and thorium, Radon and helium, Plutonium and neptunium) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/che/1911) |
| sci-rutherford-1908-category | 5 | MC | In which category was Ernest Rutherford awarded his 1908 Nobel Prize? | Chemistry (not: Physics, Physiology or Medicine, Peace) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/che/1908) |
| sci-bragg-1915 | 5 | MC | Which father-and-son pair shared the 1915 Nobel Prize in Physics for analysing crystal structure with X-rays? | William and Lawrence Bragg (not: J. J. and George Thomson, Niels and Aage Bohr, Manne and Kai Siegbahn) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/1915) |
| sci-1923-insulin | 5 | MC | The 1923 Nobel Prize in Physiology or Medicine was awarded for the discovery of which hormone? | Insulin (not: Adrenaline, Thyroxine, Oestrogen) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/med/1923) |
| sci-rontgen-1901 | 5 | MC | What did Wilhelm Röntgen discover, earning the first Nobel Prize in Physics in 1901? | X-rays (not: Radioactivity, The electron, Radio waves) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/1901) |
| sci-planck-quanta | 5 | MC | Max Planck’s 1918 Nobel Prize in Physics recognised his discovery of what? | Energy quanta (not: Cosmic rays, The neutron, Superconductivity) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/1918) |
| sci-1962-wilkins | 5 | MC | Francis Crick and James Watson shared the 1962 Nobel Prize for work on nucleic acids with which other scientist? | Maurice Wilkins (not: Rosalind Franklin, Linus Pauling, Erwin Chargaff) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/med/1962) |
| sci-pauling-chemical-bond | 5 | MC | Linus Pauling’s 1954 Nobel Prize in Chemistry was for research into what? | The nature of the chemical bond (not: The structure of DNA, Nuclear fission, The ozone layer) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/che/1954) |
| sci-heisenberg-1932 | 5 | MC | Who received the 1932 Nobel Prize in Physics for the creation of quantum mechanics? | Werner Heisenberg (not: Erwin Schrödinger, Niels Bohr, Paul Dirac) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/1932) |
| sci-alexanders-band | 5 | MC | What is the darker strip of sky between the two arcs of a double rainbow called? | Alexander’s band (not: Newton’s band, Halley’s band, Kepler’s band) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows) |
| sci-rayleigh-scattering | 5 | MC | What is the name of the scattering of sunlight that makes a clear sky look blue? | Rayleigh scattering (not: Compton scattering, Raman scattering, Doppler scattering) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/why-is-the-sky-blue) |
| sci-luke-howard-clouds | 5 | MC | Which London pharmacist first proposed the classification of cloud types, in 1802? | Luke Howard (not: Robert FitzRoy, Francis Beaufort, John Dalton) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/clouds) |
| sci-sheet-lightning | 5 | MC | What is the popular name for lightning inside a cloud that lights it up without a visible main channel? | Sheet lightning (not: Forked lightning, Ribbon lightning, Streak lightning) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/thunder-and-lightning) |
| sci-albedo-meaning | 5 | MC | In weather and climate science, what does albedo measure? | How reflective a surface is (not: How humid the air is, How fast the wind blows, How dense the clouds are) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/atmosphere/albedo) |
| sci-coriolis-northern | 5 | MC | In the northern hemisphere, which way does the Coriolis effect deflect the wind? | To the right (not: To the left, Towards the North Pole, Straight downwards) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/how-weather-works/coriolis-effect) |
| sci-rime-freezing-fog | 5 | MC | What is the white deposit of feathery ice crystals left by freezing fog called? | Rime (not: Sleet, Graupel, Dew) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/fog) |
| sci-aurora-oxygen-green | 4 | MC | Which gas produces the common green light of the northern lights? | Oxygen (not: Nitrogen, Neon, Hydrogen) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/northern-lights) |
| sci-equinox-meaning | 4 | MC | The word “equinox” comes from Latin. What does it mean? | Equal night (not: Sun stands still, Longest day, Turning year) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/seasons/equinox-and-solstice) |
| sci-becquerel-radioactivity | 4 | MC | Henri Becquerel shared the 1903 Nobel Prize in Physics for discovering what? | Spontaneous radioactivity (not: X-rays, The neutron, Electromagnetism) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/1903) |
| sci-aurora-australis | 3 | MC | What are the southern hemisphere’s equivalent of the northern lights called? | Aurora australis (not: Aurora borealis, Aurora orientalis, Aurora tropicalis) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/northern-lights) |
| sci-transpiration | 3 | MC | What is the process called when plants release water vapour through their leaves? | Transpiration (not: Condensation, Precipitation, Respiration) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/how-weather-works/water-cycle) |
| sci-kelvin-temperature | 3 | MC | What is the SI base unit of thermodynamic temperature? | Kelvin (not: Degree Celsius, Degree Fahrenheit, Joule) | [bipm.org](https://www.bipm.org/en/measurement-units/si-base-units) |

### General knowledge

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| gen-tf-shipping-31-areas | 6 | T/F ·as of | The Shipping Forecast divides the waters around the British Isles into 31 sea areas. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/shipping-forecast) |
| gen-tf-muhammad-wales | 6 | T/F | Muhammad was the most popular boys’ name in Wales in 2023. | False | [ons.gov.uk](https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/livebirths/bulletins/babynamesenglandandwales/2023) |
| gen-tf-birth-42-days | 6 | T/F | In England and Wales, a birth must be registered within 42 days. | True | [gov.uk](https://www.gov.uk/register-birth) |
| gen-tf-second-january-scotland | 5 | T/F ·as of | 2 January is a bank holiday in Scotland but not in England. | True | [gov.uk](https://www.gov.uk/bank-holidays) |
| gen-tf-clocks-november | 5 | T/F ·as of | UK clocks go back on the last Sunday in November. | False | [gov.uk](https://www.gov.uk/when-do-the-clocks-change) |
| gen-tf-king-notes-2024 | 5 | T/F | Bank of England notes showing King Charles III were first issued in 2024. | True | [bankofengland.co.uk](https://www.bankofengland.co.uk/banknotes/current-banknotes) |
| gen-tf-green-studs-central | 5 | T/F | Under the Highway Code, green reflective studs mark the central reservation of a motorway. | False | [gov.uk](https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158) |
| gen-tf-olivia-2023 | 5 | T/F | Olivia was the most popular name for baby girls in England and Wales in 2023. | True | [ons.gov.uk](https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/livebirths/bulletins/babynamesenglandandwales/2023) |
| gen-tf-orangemen-scotland | 5 | T/F ·as of | Orangemen’s Day, 12 July, is a bank holiday in Scotland. | False | [gov.uk](https://www.gov.uk/bank-holidays) |
| gen-tf-hundred-pound-note | 4 | T/F ·as of | The Bank of England issues a £100 note for everyday circulation. | False | [bankofengland.co.uk](https://www.bankofengland.co.uk/banknotes/current-banknotes) |
| gen-tf-gmt-after-october | 4 | T/F | When the clocks go back in October, the UK returns to Greenwich Mean Time. | True | [gov.uk](https://www.gov.uk/when-do-the-clocks-change) |
| gen-tf-red-amber-go | 3 | T/F | At UK traffic lights, red and amber showing together mean you may go. | False | [gov.uk](https://www.gov.uk/guidance/the-highway-code/light-signals-controlling-traffic) |
| gen-tf-churchill-five | 3 | T/F ·as of | As of 2026, Sir Winston Churchill appears on the Bank of England £5 note. | True | [bankofengland.co.uk](https://www.bankofengland.co.uk/banknotes/current-banknotes) |
| gen-tf-jury-twelve | 3 | T/F | A jury in a criminal trial in England and Wales has 12 people. | True | [gov.uk](https://www.gov.uk/jury-service/can-you-be-a-juror) |
| gen-tf-warning-signs-circular | 2 | T/F | Most UK road warning signs are circular. | False | [gov.uk](https://www.gov.uk/guidance/the-highway-code/traffic-signs) |
| gen-tf-bst-evening-light | 2 | T/F | When the UK clocks go forward, there is more daylight in the evenings. | True | [gov.uk](https://www.gov.uk/when-do-the-clocks-change) |
| gen-tf-clocks-spring | 1 | T/F ·as of | In the UK, the clocks go forward one hour in spring. | True | [gov.uk](https://www.gov.uk/when-do-the-clocks-change) |
| gen-quetta-prefix | 6 | MC | Which SI prefix, adopted in 2022, stands for a factor of 10 to the power 30? | Quetta (not: Yotta, Zetta, Exa) | [bipm.org](https://www.bipm.org/en/measurement-units/si-prefixes) |
| gen-easter-monday-scotland | 6 | MC ·as of | Which part of the UK does not have Easter Monday as a bank holiday? | Scotland (not: England, Wales, Northern Ireland) | [gov.uk](https://www.gov.uk/bank-holidays) |
| gen-wales-girls-name-2023 | 6 | MC | According to the ONS, which was the most popular name for baby girls in Wales in 2023? | Isla (not: Olivia, Amelia, Freya) | [ons.gov.uk](https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/livebirths/bulletins/babynamesenglandandwales/2023) |
| gen-cbe-above-obe | 6 | MC | In the Order of the British Empire, which award ranks directly above the OBE? | CBE (not: MBE, BEM, KBE) | [gov.uk](https://www.gov.uk/honours/types-of-honours-and-awards) |
| gen-comet-computer | 6 | MC | What was the nickname of the computer that made the Met Office’s first operational computer forecast, in 1965? | Comet (not: Colossus, LEO, Deep Blue) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| gen-beaufort-force-eight | 5 | MC | On the Beaufort scale used in Met Office marine forecasts, what is force 8 called? | Gale (not: Storm, Fresh breeze, Violent storm) | [metoffice.gov.uk](https://www.metoffice.gov.uk/weather/guides/coast-and-sea/beaufort-scale) |
| gen-red-road-studs | 5 | MC | Under the Highway Code, what colour are the reflective road studs that mark the left edge of the road? | Red (not: White, Amber, Green) | [gov.uk](https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158) |
| gen-shipping-area-dogger | 5 | MC ·as of | Which of these is one of the 31 sea areas in the Met Office Shipping Forecast? | Dogger (not: Solent, Severn, Minch) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/specialist-forecasts/coast-and-sea/shipping-forecast) |
| gen-kitemark-owner | 5 | MC | Which organisation owns the Kitemark, first registered as a trademark in 1903? | The British Standards Institution (not: The Advertising Standards Authority, The Trading Standards Institute, The Consumers’ Association) | [bsigroup.com](https://www.bsigroup.com/en-GB/kitemark/) |
| gen-first-named-storm | 5 | MC | Which storm, in 2015, was the first to be named by the Met Office? | Storm Abigail (not: Storm Desmond, Storm Ophelia, Storm Arwen) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| gen-two-second-gap | 5 | MC | On high-speed roads in dry conditions, what gap does the Highway Code say to leave behind the vehicle in front? | At least a two-second gap (not: At least a one-second gap, At least a five-second gap, At least a ten-second gap) | [gov.uk](https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158) |
| gen-boys-name-2023 | 5 | MC | According to the ONS, which was the most popular name for baby boys in England and Wales in 2023? | Muhammad (not: Noah, Oliver, George) | [ons.gov.uk](https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/livebirths/bulletins/babynamesenglandandwales/2023) |
| gen-obe-officer | 5 | MC | In the British honours system, what does the “O” in OBE stand for? | Officer (not: Order, Overseas, Outstanding) | [gov.uk](https://www.gov.uk/honours/types-of-honours-and-awards) |
| gen-met-office-exeter | 5 | MC | In 2003, the Met Office moved its headquarters from Bracknell to which city? | Exeter (not: Reading, Bristol, Oxford) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| gen-fog-visibility | 5 | MC | By international agreement, fog means visibility of less than what distance? | 1,000 metres (not: 100 metres, 5 kilometres, 10 kilometres) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/fog) |
| gen-thunder-distance-rule | 5 | MC | To estimate a thunderstorm’s distance in miles, what do you do with the seconds between the flash and the thunder? | Divide by five (not: Divide by two, Multiply by three, Divide by ten) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/thunder-and-lightning) |
| gen-snow-temperature | 5 | MC | According to the Met Office, precipitation can fall as snow when the air temperature is below roughly what? | 2 °C (not: −2 °C, −5 °C, −10 °C) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/snow) |
| gen-clocks-forward | 4 | MC ·as of | In the UK, on which day do the clocks go forward for British Summer Time? | The last Sunday in March (not: The first Sunday in March, The first Sunday in April, The last Sunday in April) | [gov.uk](https://www.gov.uk/when-do-the-clocks-change) |
| gen-tourist-sign-brown | 4 | MC | On UK direction signs, what colour panels show the route to tourist attractions? | Brown (not: Blue, Green, Yellow) | [gov.uk](https://www.gov.uk/guidance/the-highway-code/traffic-signs) |
| gen-autumn-equinox-date | 4 | MC | In the northern hemisphere, around which date does the autumn equinox fall? | 22 September (not: 21 June, 21 December, 20 March) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/seasons/equinox-and-solstice) |
| gen-box-junction | 4 | MC | What road markings show a box junction in the UK? | Criss-cross yellow lines (not: Zigzag white lines, Double red lines, Broken blue lines) | [gov.uk](https://www.gov.uk/guidance/the-highway-code/using-the-road-159-to-203) |
| gen-turing-fifty | 3 | MC | Which scientist appears on the Bank of England £50 note first issued in 2021? | Alan Turing (not: Isaac Newton, Charles Darwin, Rosalind Franklin) | [bankofengland.co.uk](https://www.bankofengland.co.uk/banknotes/polymer-50-pound-note) |
| gen-motorway-sign-blue | 3 | MC | In the Highway Code, what background colour do signs on motorways have? | Blue (not: Green, Brown, White) | [gov.uk](https://www.gov.uk/guidance/the-highway-code/traffic-signs) |
| gen-st-andrews-day | 3 | MC ·as of | St Andrew’s Day, 30 November, is a bank holiday in which part of the UK? | Scotland (not: Wales, Northern Ireland, England) | [gov.uk](https://www.gov.uk/bank-holidays) |

### Geography

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| geo-tf-anchorage-tides | 6 | T/F | The highest tides in the United States are found near Anchorage, Alaska. | True | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/highesttide.html) |
| geo-tf-wales-2022 | 6 | T/F | Wales set its highest temperature record, 37.1 °C, in July 2022. | True | [metoffice.gov.uk](https://www.metoffice.gov.uk/research/climate/maps-and-data/uk-climate-extremes) |
| geo-tf-gulf-stream-rivers | 6 | T/F | The Gulf Stream carries more water than all of the world’s rivers combined. | True | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/gulfstreamspeed.html) |
| geo-tf-gulf-stream-speed | 6 | T/F | The Gulf Stream’s average speed is about 40 miles per hour. | False | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/gulfstreamspeed.html) |
| geo-tf-ocean-depth | 5 | T/F | The average depth of the ocean is less than 1,000 metres. | False | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/oceandepth.html) |
| geo-tf-challenger-atlantic | 5 | T/F | The Challenger Deep, the deepest known part of the ocean, is in the Atlantic. | False | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/oceandepth.html) |
| geo-tf-gulf-stream-cold | 4 | T/F | The Gulf Stream carries cold water across the Atlantic. | False | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/gulfstreamspeed.html) |
| geo-tf-storms-land-sea | 4 | T/F | Thunderstorms happen more often over the oceans than over land. | False | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/thunder-and-lightning) |
| geo-tf-tsunami-causes | 3 | T/F | Tsunamis can be caused by undersea earthquakes. | True | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/tsunami.html) |
| geo-tf-ocean-most-water | 2 | T/F | Most of Earth’s water is in the ocean. | True | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/oceanwater.html) |
| geo-tf-gulf-stream-atlantic | 2 | T/F | The Gulf Stream flows in the Atlantic Ocean. | True | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/gulfstreamspeed.html) |
| geo-tf-hurricanes-polar | 2 | T/F | Hurricanes form over cold polar seas. | False | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/hurricanes) |
| geo-capital-tanzania | 6 | MC | What is the official capital of Tanzania? | Dodoma (not: Dar es Salaam, Arusha, Mwanza) | [api.worldbank.org](https://api.worldbank.org/v2/country/TZA?format=json) |
| geo-capital-myanmar | 6 | MC | What is the official capital of Myanmar? | Naypyidaw (not: Yangon, Mandalay, Bago) | [api.worldbank.org](https://api.worldbank.org/v2/country/MMR?format=json) |
| geo-capital-bhutan | 6 | MC | What is the official capital of Bhutan? | Thimphu (not: Paro, Kathmandu, Lhasa) | [api.worldbank.org](https://api.worldbank.org/v2/country/BTN?format=json) |
| geo-capital-eritrea | 6 | MC | What is the official capital of Eritrea? | Asmara (not: Addis Ababa, Djibouti, Massawa) | [api.worldbank.org](https://api.worldbank.org/v2/country/ERI?format=json) |
| geo-altnaharra-cold | 6 | MC ·as of | As of 2026, Braemar shares the UK’s lowest temperature record, −27.2 °C, with which Highland place? | Altnaharra (not: Aviemore, Dalwhinnie, Tomintoul) | [metoffice.gov.uk](https://www.metoffice.gov.uk/research/climate/maps-and-data/uk-climate-extremes) |
| geo-honister-rain | 6 | MC | Where in Cumbria did the UK’s highest 24-hour rainfall, 341.4 mm, fall in December 2015? | Honister Pass (not: Keswick, Kendal, Ambleside) | [metoffice.gov.uk](https://www.metoffice.gov.uk/research/climate/maps-and-data/uk-climate-extremes) |
| geo-capital-kazakhstan | 5 | MC | What is the official capital of Kazakhstan? | Astana (not: Almaty, Bishkek, Tashkent) | [api.worldbank.org](https://api.worldbank.org/v2/country/KAZ?format=json) |
| geo-capital-nigeria | 5 | MC | What is the official capital of Nigeria? | Abuja (not: Lagos, Kano, Ibadan) | [api.worldbank.org](https://api.worldbank.org/v2/country/NGA?format=json) |
| geo-capital-pakistan | 5 | MC | What is the official capital of Pakistan? | Islamabad (not: Karachi, Lahore, Rawalpindi) | [api.worldbank.org](https://api.worldbank.org/v2/country/PAK?format=json) |
| geo-capital-paraguay | 5 | MC | What is the official capital of Paraguay? | Asunción (not: Montevideo, Córdoba, Rosario) | [api.worldbank.org](https://api.worldbank.org/v2/country/PRY?format=json) |
| geo-capital-slovenia | 5 | MC | What is the official capital of Slovenia? | Ljubljana (not: Zagreb, Bratislava, Maribor) | [api.worldbank.org](https://api.worldbank.org/v2/country/SVN?format=json) |
| geo-capital-georgia | 5 | MC | What is the official capital of Georgia, the country in the Caucasus? | Tbilisi (not: Yerevan, Baku, Batumi) | [api.worldbank.org](https://api.worldbank.org/v2/country/GEO?format=json) |
| geo-capital-botswana | 5 | MC | What is the official capital of Botswana? | Gaborone (not: Windhoek, Francistown, Lusaka) | [api.worldbank.org](https://api.worldbank.org/v2/country/BWA?format=json) |
| geo-fundy-tides | 5 | MC | Which bay, between New Brunswick and Nova Scotia, has the highest tides in the world? | The Bay of Fundy (not: Hudson Bay, The Bay of Biscay, Chesapeake Bay) | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/highesttide.html) |
| geo-coningsby-2022 | 5 | MC | In which Lincolnshire place did the UK record 40.3 °C on 19 July 2022? | Coningsby (not: Skegness, Grantham, Boston) | [metoffice.gov.uk](https://www.metoffice.gov.uk/research/climate/maps-and-data/uk-climate-extremes) |
| geo-haar | 5 | MC | What is the local name for the coastal fog that rolls in from the North Sea onto the UK’s east coast? | Haar (not: Smog, Squall, Mizzle) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/fog) |
| geo-southern-ocean-newest | 4 | MC | Which ocean do most countries, including the United States, now recognise as the fifth named ocean? | The Southern Ocean (not: The Arctic Ocean, The Indian Ocean, The Atlantic Ocean) | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/howmanyoceans.html) |
| geo-bermuda-triangle-ocean | 3 | MC | The Bermuda Triangle lies in which ocean? | The Atlantic Ocean (not: The Pacific Ocean, The Indian Ocean, The Arctic Ocean) | [oceanservice.noaa.gov](https://oceanservice.noaa.gov/facts/bermudatri.html) |
| geo-snowiest-nation | 3 | MC | Which UK nation has the most days with snow lying on the ground, on average? | Scotland (not: Wales, England, Northern Ireland) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/snow) |
| geo-atlantic-hurricane | 3 | MC | What is a tropical cyclone called when it forms over the Atlantic Ocean? | A hurricane (not: A typhoon, A monsoon, A tornado) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/hurricanes) |

### Food

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| food-tf-clotted-boiled | 6 | T/F | Cornish clotted cream is made by boiling the cream. | False | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-clotted-cream) |
| food-tf-whitstable-five-years | 6 | T/F | A native Whitstable oyster takes about five years to reach a marketable size. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/whitstable-oysters) |
| food-tf-jersey-1980s | 6 | T/F | The Jersey Royal potato was first selected and marketed in the 1980s. | False | [gov.uk](https://www.gov.uk/protected-food-drink-names/jersey-royal-potatoes) |
| food-tf-cumberland-meat | 5 | T/F | A Traditional Cumberland Sausage must contain at least 80% meat. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/traditional-cumberland-sausage) |
| food-tf-clotted-fat | 5 | T/F | Cornish clotted cream must contain at least 55% butterfat. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-clotted-cream) |
| food-tf-arbroath-pairs | 5 | T/F | Arbroath Smokies are sold in pairs. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/arbroath-smokies) |
| food-tf-queenies-oysters | 5 | T/F | Isle of Man Queenies are a type of oyster. | False | [gov.uk](https://www.gov.uk/protected-food-drink-names/isle-of-man-queenies) |
| food-tf-parmigiano-sheep | 4 | T/F | Parmigiano Reggiano is made from sheep’s milk. | False | [gov.uk](https://www.gov.uk/protected-food-drink-names/parmigiano-reggiano) |
| food-tf-pasty-lamb | 4 | T/F | A protected Cornish pasty may be made with lamb instead of beef. | False | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-pasty) |
| food-tf-pasty-d-shape | 3 | T/F | A Cornish pasty is shaped like the letter D. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-pasty) |
| food-tf-stornoway-lewis | 3 | T/F | Stornoway Black Pudding comes from the Isle of Lewis. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/stornoway-black-pudding) |
| food-tf-jersey-island | 2 | T/F | Jersey Royal potatoes are grown on the island of Jersey. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/jersey-royal-potatoes) |
| food-tf-pasty-fish | 2 | T/F | A Cornish pasty is traditionally filled with fish. | False | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-pasty) |
| food-tf-stilton-cheese | 1 | T/F | Stilton is a kind of cheese. | True | [gov.uk](https://www.gov.uk/protected-food-drink-names/stilton-blue-cheese) |
| food-stornoway-oatmeal | 6 | MC | Which of these is a listed ingredient of Stornoway Black Pudding? | Oatmeal (not: Barley, Rice, Breadcrumbs) | [gov.uk](https://www.gov.uk/protected-food-drink-names/stornoway-black-pudding) |
| food-parmigiano-province | 6 | MC | Which of these Italian provinces is in the production area of Parmigiano Reggiano? | Modena (not: Milan, Turin, Florence) | [gov.uk](https://www.gov.uk/protected-food-drink-names/parmigiano-reggiano) |
| food-fenland-peat | 6 | MC | Fenland Celery is grown in deep soils of which type? | Peat (not: Chalk, Clay, Sand) | [gov.uk](https://www.gov.uk/protected-food-drink-names/fenland-celery) |
| food-wensleydale-monks | 6 | MC | According to its protected-name file, who first made cheese in Wensleydale? | French Cistercian monks (not: Roman soldiers, Viking settlers, Flemish weavers) | [gov.uk](https://www.gov.uk/protected-food-drink-names/yorkshire-wensleydale) |
| food-stilton-counties | 5 | MC | Under its protected name, Stilton may only be made in which three counties? | Leicestershire, Derbyshire and Nottinghamshire (not: Yorkshire, Lancashire and Cumbria, Somerset, Dorset and Devon, Cheshire, Shropshire and Staffordshire) | [gov.uk](https://www.gov.uk/protected-food-drink-names/stilton-blue-cheese) |
| food-pasty-swede | 5 | MC | Which of these vegetables is permitted in a protected Cornish pasty? | Swede (not: Carrot, Parsnip, Peas) | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-pasty) |
| food-melton-grey | 5 | MC | What colour is the uncured pork filling of a Melton Mowbray pork pie? | Grey (not: Pink, Red, Orange) | [gov.uk](https://www.gov.uk/protected-food-drink-names/melton-mowbray-pork-pie) |
| food-arbroath-haddock | 5 | MC | Which fish is hot-smoked to make Arbroath Smokies? | Haddock (not: Herring, Mackerel, Salmon) | [gov.uk](https://www.gov.uk/protected-food-drink-names/arbroath-smokies) |
| food-jersey-seaweed | 5 | MC | What is used extensively as a fertiliser for Jersey Royal potatoes? | Seaweed (not: Bone meal, Wood ash, Guano) | [gov.uk](https://www.gov.uk/protected-food-drink-names/jersey-royal-potatoes) |
| food-rhubarb-candlelight | 5 | MC | How do growers harvest Yorkshire Forced Rhubarb in the forcing sheds wherever possible? | By candlelight (not: Under bright floodlights, In full midday sun, By moonlight outdoors) | [gov.uk](https://www.gov.uk/protected-food-drink-names/yorkshire-forced-rhubarb) |
| food-rhubarb-triangle | 5 | MC | Yorkshire’s “Rhubarb Triangle” connects the boundaries of Leeds, Bradford and which other place? | Wakefield (not: York, Sheffield, Harrogate) | [gov.uk](https://www.gov.uk/protected-food-drink-names/yorkshire-forced-rhubarb) |
| food-cumberland-shape | 5 | MC | What shape is a Traditional Cumberland Sausage? | A long spiral coil (not: A chain of short links, A single straight stick, A flat round patty) | [gov.uk](https://www.gov.uk/protected-food-drink-names/traditional-cumberland-sausage) |
| food-laverbread-seaweed | 5 | MC | Welsh Laverbread is made by cooking what? | Laver seaweed (not: Leeks, Cockles, Oatmeal) | [gov.uk](https://www.gov.uk/protected-food-drink-names/welsh-laverbread) |
| food-parmigiano-maturing | 5 | MC | Under its protected specification, what is the minimum maturing time for Parmigiano Reggiano? | At least 12 months (not: At least 3 months, At least 24 months, At least 36 months) | [gov.uk](https://www.gov.uk/protected-food-drink-names/parmigiano-reggiano) |
| food-scotch-oak | 5 | MC | Scotch Whisky must be matured in casks made of which wood? | Oak (not: Chestnut, Cherry, Pine) | [gov.uk](https://www.gov.uk/protected-food-drink-names/scotch-whisky) |
| food-eels-sargasso | 5 | MC | Lough Neagh eels leave Northern Ireland to reproduce in which sea? | The Sargasso Sea (not: The Baltic Sea, The Caribbean Sea, The North Sea) | [gov.uk](https://www.gov.uk/protected-food-drink-names/lough-neagh-eel) |
| food-herdwick-black | 5 | MC | What colour are purebred Herdwick lambs mostly when they are born? | Black (not: White, Ginger, Spotted) | [gov.uk](https://www.gov.uk/protected-food-drink-names/lakeland-herdwick) |
| food-arbroath-country | 2 | MC | Arbroath Smokies are a smoked food from which country? | Scotland (not: Wales, Ireland, England) | [gov.uk](https://www.gov.uk/protected-food-drink-names/arbroath-smokies) |
| food-melton-pork-pies | 2 | MC | The Leicestershire town of Melton Mowbray is famous for which food? | Pork pies (not: Bakewell tarts, Eccles cakes, Cheese scones) | [gov.uk](https://www.gov.uk/protected-food-drink-names/melton-mowbray-pork-pie) |
| food-clotted-cream-cows | 2 | MC | Cornish clotted cream is made from the milk of which animal? | Cows (not: Goats, Sheep, Buffalo) | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-clotted-cream) |
| food-laverbread-wales | 2 | MC | Laverbread is a traditional food from which country? | Wales (not: Scotland, Ireland, England) | [gov.uk](https://www.gov.uk/protected-food-drink-names/welsh-laverbread) |
| food-cornwall-pasty | 1 | MC | Which English county gives its name to a famous protected pasty? | Cornwall (not: Devon, Kent, Yorkshire) | [gov.uk](https://www.gov.uk/protected-food-drink-names/cornish-pasty) |

### Music

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| mus-tf-megan-2021 | 6 | T/F | Megan Thee Stallion won Best New Artist at the 2021 Grammy Awards. | True | [grammy.com](https://www.grammy.com/awards/63rd-annual-grammy-awards-2020) |
| mus-tf-monet-2024 | 6 | T/F | Victoria Monét won Best New Artist at the 2024 Grammy Awards. | True | [grammy.com](https://www.grammy.com/awards/66th-annual-grammy-awards-2023) |
| mus-tf-mercury-million | 6 | T/F ·as of | The Mercury Prize winner receives a cash prize of £1 million. | False | [mercuryprize.com](https://www.mercuryprize.com/about-the-prize/) |
| mus-tf-silk-sonic-2022 | 5 | T/F | Silk Sonic’s “Leave the Door Open” won Record of the Year at the 2022 Grammy Awards. | True | [grammy.com](https://www.grammy.com/awards/64th-annual-grammy-awards-2021) |
| mus-tf-mercury-twelve | 5 | T/F ·as of | Each year’s Mercury Prize shortlist names 12 “Albums of the Year”. | True | [mercuryprize.com](https://www.mercuryprize.com/about-the-prize/) |
| mus-tf-dylan-peace | 5 | T/F | Bob Dylan’s 2016 Nobel Prize was the Nobel Peace Prize. | False | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/lit/2016) |
| mus-tf-mercury-england-only | 5 | T/F | Only artists from England can win the Mercury Prize. | False | [mercuryprize.com](https://www.mercuryprize.com/about-the-prize/) |
| mus-tf-little-simz-2022 | 4 | T/F | Little Simz won the 2022 Mercury Prize. | True | [mercuryprize.com](https://www.mercuryprize.com/previous-shortlists/) |
| mus-tf-mercury-categories | 4 | T/F | The Mercury Prize has separate categories for pop, rock and jazz. | False | [mercuryprize.com](https://www.mercuryprize.com/about-the-prize/) |
| mus-tf-glastonbury-hendrix | 4 | T/F | The first Glastonbury Festival began on the day after Jimi Hendrix died. | True | [glastonburyfestivals.co.uk](https://www.glastonburyfestivals.co.uk/history/) |
| mus-tf-dylan-nobel | 2 | T/F | The songwriter Bob Dylan has won a Nobel Prize. | True | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/lit/2016) |
| mus-tf-rodrigo-grammy | 2 | T/F | Olivia Rodrigo has won a Grammy Award. | True | [grammy.com](https://www.grammy.com/awards/64th-annual-grammy-awards-2021) |
| mus-tf-grammys-films | 1 | T/F | The Grammy Awards are prizes for films. | False | [recordingacademy.com](https://www.recordingacademy.com/about) |
| mus-grammy-2023-new-artist | 6 | MC | Which jazz singer won Best New Artist at the 2023 Grammy Awards? | Samara Joy (not: Esperanza Spalding, Norah Jones, Cécile McLorin Salvant) | [grammy.com](https://www.grammy.com/awards/65th-annual-grammy-awards-2022) |
| mus-grammy-2023-song | 6 | MC | Bonnie Raitt won Song of the Year at the 2023 Grammy Awards with which song? | Just Like That (not: Something to Talk About, I Can’t Make You Love Me, Angel from Montgomery) | [grammy.com](https://www.grammy.com/awards/65th-annual-grammy-awards-2022) |
| mus-grammy-2022-album | 6 | MC | Jon Batiste won Album of the Year at the 2022 Grammy Awards with which album? | We Are (not: Hollywood Africans, Social Music, World Music Radio) | [grammy.com](https://www.grammy.com/awards/64th-annual-grammy-awards-2021) |
| mus-grammy-2021-song | 6 | MC | Which H.E.R. song won Song of the Year at the 2021 Grammy Awards? | I Can’t Breathe (not: Focus, Best Part, Damage) | [grammy.com](https://www.grammy.com/awards/63rd-annual-grammy-awards-2020) |
| mus-mercury-2023 | 6 | MC | Which group won the 2023 Mercury Prize with Where I’m Meant To Be? | Ezra Collective (not: Young Fathers, Arctic Monkeys, Jockstrap) | [mercuryprize.com](https://www.mercuryprize.com/previous-shortlists/) |
| mus-grammy-2025-album | 5 | MC | Which Beyoncé album won Album of the Year at the Grammy Awards in 2025? | Cowboy Carter (not: Renaissance, Lemonade, 4) | [grammy.com](https://www.grammy.com/awards/67th-annual-grammy-awards-2024) |
| mus-grammy-2025-record | 5 | MC | Which Kendrick Lamar track won both Record and Song of the Year at the 2025 Grammy Awards? | Not Like Us (not: Humble., Alright, Swimming Pools) | [grammy.com](https://www.grammy.com/awards/67th-annual-grammy-awards-2024) |
| mus-grammy-2025-new-artist | 5 | MC | Who won Best New Artist at the 2025 Grammy Awards? | Chappell Roan (not: Sabrina Carpenter, Benson Boone, Raye) | [grammy.com](https://www.grammy.com/awards/67th-annual-grammy-awards-2024) |
| mus-grammy-2024-record | 5 | MC | Which Miley Cyrus song won Record of the Year at the 2024 Grammy Awards? | Flowers (not: Wrecking Ball, Party in the U.S.A., Midnight Sky) | [grammy.com](https://www.grammy.com/awards/66th-annual-grammy-awards-2023) |
| mus-grammy-2024-song | 5 | MC | Which song from the film Barbie won Song of the Year at the 2024 Grammy Awards? | What Was I Made For? (not: Dance the Night, I’m Just Ken, Barbie World) | [grammy.com](https://www.grammy.com/awards/66th-annual-grammy-awards-2023) |
| mus-grammy-2023-album | 5 | MC | Who won Album of the Year at the 2023 Grammy Awards with Harry’s House? | Harry Styles (not: Adele, Lizzo, Beyoncé) | [grammy.com](https://www.grammy.com/awards/65th-annual-grammy-awards-2022) |
| mus-grammy-2023-record | 5 | MC | Which Lizzo song won Record of the Year at the 2023 Grammy Awards? | About Damn Time (not: Truth Hurts, Good as Hell, Juice) | [grammy.com](https://www.grammy.com/awards/65th-annual-grammy-awards-2022) |
| mus-grammy-2021-album | 5 | MC | Which Taylor Swift album won Album of the Year at the 2021 Grammy Awards? | Folklore (not: Evermore, Lover, Reputation) | [grammy.com](https://www.grammy.com/awards/63rd-annual-grammy-awards-2020) |
| mus-grammy-2021-record | 5 | MC | Which Billie Eilish recording won Record of the Year at the 2021 Grammy Awards? | Everything I Wanted (not: Ocean Eyes, Happier Than Ever, Lovely) | [grammy.com](https://www.grammy.com/awards/63rd-annual-grammy-awards-2020) |
| mus-mercury-2025 | 5 | MC | Who won the 2025 Mercury Prize with the album People Watching? | Sam Fender (not: Lewis Capaldi, Tom Grennan, George Ezra) | [mercuryprize.com](https://www.mercuryprize.com/previous-shortlists/) |
| mus-mercury-2024 | 5 | MC | Which band won the 2024 Mercury Prize? | English Teacher (not: Fontaines D.C., The Last Dinner Party, Kneecap) | [mercuryprize.com](https://www.mercuryprize.com/previous-shortlists/) |
| mus-mercury-2021 | 5 | MC | Who won the 2021 Mercury Prize with the album Collapsed in Sunbeams? | Arlo Parks (not: Little Simz, Celeste, Laura Mvula) | [mercuryprize.com](https://www.mercuryprize.com/previous-shortlists/) |
| mus-mercury-album | 2 | MC | The Mercury Prize is given each year for the best what? | Album (not: Single, Music video, Concert tour) | [mercuryprize.com](https://www.mercuryprize.com/about-the-prize/) |
| mus-grammy-award | 2 | MC | Which award, given by the Recording Academy, is one of the most famous prizes in music? | The Grammy Award (not: The Oscar, The Emmy, The Tony) | [recordingacademy.com](https://www.recordingacademy.com/about) |
| mus-midnights-singer | 2 | MC | Which singer released Midnights, the Album of the Year at the 2024 Grammy Awards? | Taylor Swift (not: Adele, Billie Eilish, Olivia Rodrigo) | [grammy.com](https://www.grammy.com/awards/66th-annual-grammy-awards-2023) |

### History

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| his-tf-number-five | 6 | T/F | Today’s 10 Downing Street was once numbered 5. | True | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-tf-whitehall-fire | 6 | T/F | Whitehall Palace, the home of Tudor and Stuart monarchs, was destroyed by fire in 1698. | True | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-tf-1947-snow | 6 | T/F | In the winter of 1947, snow fell somewhere in the UK every day from 22 January to 17 March. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/snow) |
| his-tf-walpole-gift | 6 | T/F | Robert Walpole accepted 10 Downing Street from George II as a personal gift. | False | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-tf-gladstone-four-times | 5 | T/F | William Gladstone served as Prime Minister four separate times, more than anyone else. | True | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/william-ewart-gladstone) |
| his-tf-great-storm-hurricane | 5 | T/F | The Great Storm that hit Britain in October 1987 was a tropical hurricane. | False | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/hurricanes) |
| his-tf-forecasts-1920s | 5 | T/F | Newspapers first printed public weather forecasts in the 1920s. | False | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| his-tf-met-office-1850s | 4 | T/F | The Met Office was founded in the 1850s. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| his-tf-wilson-boy-visit | 4 | T/F | Harold Wilson visited 10 Downing Street as a boy, long before he lived there. | True | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/harold-wilson) |
| his-tf-stonehenge-roman | 4 | T/F | Stonehenge’s stone circle was put up by the Romans. | False | [english-heritage.org.uk](https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/history/) |
| his-tf-june-snow-cricket | 2 | T/F | Snow once stopped cricket matches in England in June. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/snow) |
| his-tf-pm-buckingham | 1 | T/F | The Prime Minister’s official home is Buckingham Palace. | False | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-tf-downing-london | 1 | T/F | 10 Downing Street is in London. | True | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-walpole-screen-master | 6 | MC | Which Prime Minister was nicknamed the “Screen-Master General” by his opponents? | Sir Robert Walpole (not: Lord North, Henry Pelham, The Duke of Newcastle) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/robert-walpole) |
| his-howe-resignation | 6 | MC | Whose resignation from the Cabinet in November 1990 led to Margaret Thatcher leaving office? | Sir Geoffrey Howe (not: Michael Heseltine, Nigel Lawson, John Major) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/margaret-thatcher) |
| his-wren-downing | 6 | MC | Which architect did George Downing employ to design the houses of Downing Street in the 1680s? | Sir Christopher Wren (not: Inigo Jones, Nicholas Hawksmoor, Sir John Vanbrugh) | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-north-door-knocker | 6 | MC | During which Prime Minister’s time were No. 10’s chequerboard hall floor and lion’s-head door knocker added? | Lord North (not: Sir Robert Walpole, William Pitt the Younger, Benjamin Disraeli) | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-soane-dining-room | 6 | MC | Which architect, designer of the Bank of England, created the State Dining Room at 10 Downing Street? | Sir John Soane (not: Sir Christopher Wren, Robert Adam, John Nash) | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-aubrey-holes | 6 | MC | What name is given to the ring of 56 pits just inside the bank at Stonehenge? | The Aubrey Holes (not: The Station Holes, The Heel Pits, The Avenue Pits) | [english-heritage.org.uk](https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/history/) |
| his-perceval-assassinated | 5 | MC | Which British Prime Minister is the only one to have been assassinated in office? | Spencer Perceval (not: Lord Liverpool, William Pitt the Younger, George Canning) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/spencer-perceval) |
| his-lloyd-george-welsh | 5 | MC | Who was the first and only Welshman to become British Prime Minister? | David Lloyd George (not: Ramsay MacDonald, James Callaghan, Stanley Baldwin) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/david-lloyd-george) |
| his-wilson-stink-bomb | 5 | MC | Which Prime Minister was hit in the eye by a stink bomb thrown by a schoolboy in 1969? | Harold Wilson (not: Edward Heath, James Callaghan, Alec Douglas-Home) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/harold-wilson) |
| his-thatcher-chemistry | 5 | MC | Which subject did Margaret Thatcher study at Oxford University? | Chemistry (not: Law, History, Economics) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/margaret-thatcher) |
| his-thatcher-finchley | 5 | MC | For which constituency was Margaret Thatcher first elected as an MP, in 1959? | Finchley (not: Grantham, Huntingdon, Witney) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/margaret-thatcher) |
| his-fitzroy-met-office | 5 | MC | Which naval officer set up the Met Office in 1854? | Robert FitzRoy (not: Francis Beaufort, Horatio Nelson, James Cook) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| his-royal-charter-storm | 5 | MC | The 1859 Royal Charter storm, which led to Britain’s first storm warnings, cost about 459 lives off which island? | Anglesey (not: The Isle of Wight, The Isle of Man, Arran) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| his-cowling-tv-forecast | 5 | MC | Who presented the first in-vision television weather forecast, in 1954? | George Cowling (not: Michael Fish, Ian McCaskill, Bill Giles) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/met-office-and-forecasting-firsts/met-office-and-forecasting-firsts) |
| his-bluestones | 5 | MC | Stonehenge is built from large sarsens and which smaller stones? | Bluestones (not: Whinstones, Moonstones, Ironstones) | [english-heritage.org.uk](https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/history/) |
| his-walpole-first-resident | 4 | MC | Which Prime Minister was the first to live at 10 Downing Street, from 1735? | Sir Robert Walpole (not: William Pitt the Elder, Lord North, Henry Pelham) | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-attlee-nhs | 4 | MC | Which Prime Minister’s government created the National Health Service? | Clement Attlee (not: Winston Churchill, Harold Macmillan, Harold Wilson) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/clement-attlee) |
| his-first-female-pm | 2 | MC | Who was the first woman to be British Prime Minister? | Margaret Thatcher (not: Theresa May, Liz Truss, Barbara Castle) | [gov.uk](https://www.gov.uk/government/history/past-prime-ministers/margaret-thatcher) |
| his-whitehall-palace-king | 2 | MC | Which Tudor king built the huge Whitehall Palace in London? | Henry VIII (not: Henry VII, Edward VI, Richard III) | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-caesar-britain | 2 | MC | Which Roman leader brought the first Roman forces to Britain, in 55 BC? | Julius Caesar (not: Hadrian, Nero, Augustus) | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-downing-door | 1 | MC | What colour is the famous front door of 10 Downing Street? | Black (not: Red, Blue, Green) | [gov.uk](https://www.gov.uk/government/history/10-downing-street) |
| his-stonehenge-what | 1 | MC | What is Stonehenge? | A prehistoric stone monument (not: A Roman fort, A medieval castle, A Victorian railway station) | [english-heritage.org.uk](https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/history/) |

### Entertainment

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| ent-tf-desert-island-1941 | 6 | T/F | Desert Island Discs was first proposed to the BBC in a letter in 1941. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-radio-times-1923 | 6 | T/F | The Radio Times was first published in 1923. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-red-hair | 6 | T/F | Before its TV service opened in 1936, the BBC turned down would-be women announcers with red hair. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-attenborough-rejected | 5 | T/F | David Attenborough’s first job application to the BBC was rejected. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-lulu-1967 | 5 | T/F | Lulu won the 1967 Eurovision Song Contest for the UK. | False | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-teletubbies-1970s | 5 | T/F | The Teletubbies first appeared on children’s television in the 1970s. | False | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-captain-tom-million | 5 | T/F | Captain Tom Moore originally set out to raise £1 million for the NHS. | False | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-ceefax-1970s | 4 | T/F | The BBC launched its Ceefax text service in the 1970s. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-website-2007 | 4 | T/F | The BBC launched its first website in 2007. | False | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-licence-ten-shillings | 4 | T/F | An early 1920s BBC radio licence cost 10 shillings. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-bill-ben | 2 | T/F | Bill and Ben were known as the Flowerpot Men. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-mastermind-cookery | 2 | T/F | Mastermind is a cookery competition. | False | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tf-stig-top-gear | 1 | T/F | The Stig is the mysterious driver on Top Gear. | True | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-gordon-gopher | 6 | MC | Which puppet did Children’s BBC recruit as a presenter in 1985? | Gordon the Gopher (not: Edd the Duck, Basil Brush, Sooty) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-charlie-fairhead | 6 | MC | In Casualty, first seen in 1986, which character did Derek Thompson play? | Charlie Fairhead (not: Josh Griffiths, Megan Roach, Lisa Duffin) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-evelyn-dove | 6 | MC | Who was the first black female singer to perform on BBC Radio, in the 1920s? | Evelyn Dove (not: Shirley Bassey, Cleo Laine, Joan Armatrading) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-archers-home-service | 6 | MC | On which BBC radio service did The Archers begin its national run on 1 January 1951? | The Home Service (not: The Light Programme, The Third Programme, The World Service) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-wilfred-pickles | 6 | MC | Who was the first BBC announcer to speak in a regional accent on the radio? | Wilfred Pickles (not: Alvar Lidell, John Snagge, Stuart Hibberd) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-una-marson | 6 | MC | Who was the first producer on BBC radio of Caribbean heritage? | Una Marson (not: Evelyn Dove, Isa Benzie, Grace Wyndham Goldie) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-bbc-selfridges | 5 | MC | The BBC’s first radio station began broadcasting in 1922 from a transmitter on the roof of which London store? | Selfridges (not: Harrods, Liberty, Fortnum & Mason) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-our-world | 5 | MC | The Beatles’ “All You Need Is Love” was commissioned by the BBC for which 1967 international satellite broadcast? | Our World (not: Live Aid, Top of the Pops, Ready Steady Go!) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-madhur-jaffrey | 5 | MC | Whose BBC Two Indian Cookery Course produced a book that became a “curry bible” for many? | Madhur Jaffrey (not: Ken Hom, Delia Smith, Nigella Lawson) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-ken-hom-wok | 5 | MC | Which TV chef showed the UK how to cook with a wok on the BBC? | Ken Hom (not: Madhur Jaffrey, Keith Floyd, Delia Smith) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-motson-coat | 5 | MC | Which BBC football commentator was famous for wearing a sheepskin coat? | John Motson (not: Barry Davies, Kenneth Wolstenholme, Brian Moore) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-reith-director-general | 5 | MC | Who was the BBC’s first Director-General? | John Reith (not: Hugh Greene, Alasdair Milne, Greg Dyke) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-ali-century | 5 | MC | Which boxer won BBC Sports Personality of the Century in 1999, aged 57? | Muhammad Ali (not: Henry Cooper, Frank Bruno, Lennox Lewis) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-tv-centre-shape | 5 | MC | BBC Television Centre in west London was famously built in the shape of what? | A question mark (not: A letter B, A horseshoe, A figure of eight) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-under-milk-wood | 5 | MC | Which Dylan Thomas “play for voices” was first broadcast on BBC Radio in January 1954? | Under Milk Wood (not: A Child’s Christmas in Wales, The Doctor and the Devils, Return Journey) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-stripper-sketch | 5 | MC | Which double act performed the famous “Stripper” breakfast sketch, scored in 1976? | Morecambe and Wise (not: The Two Ronnies, French and Saunders, Little and Large) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-rev-jolly | 5 | MC | Which gloomy BBC Scotland comedy character dispensed “words of wisdom” from his chair between 1978 and 1999? | The Rev I M Jolly (not: Rab C. Nesbitt, Victor Meldrew, Father Ted) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-one-foot-cat | 4 | MC | In which BBC sitcom did Victor Meldrew find a frozen cat in his freezer? | One Foot in the Grave (not: Keeping Up Appearances, Last of the Summer Wine, Fawlty Towers) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-sherlock-coat | 4 | MC | In which BBC drama did Benedict Cumberbatch wear an iconic Belstaff Milford coat? | Sherlock (not: Peaky Blinders, Doctor Who, Luther) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-strictly-glitter-ball | 3 | MC | What is the trophy awarded at the end of Strictly Come Dancing? | A glitter ball (not: A golden shoe, A silver microphone, A crystal star) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-del-boy-van | 3 | MC | What colour was Del Boy’s three-wheeled van in Only Fools and Horses? | Yellow (not: Red, Blue, White) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |
| ent-mastermind-chair | 2 | MC | Which BBC quiz show is famous for its black chair? | Mastermind (not: Blankety Blank, Pointless, The Weakest Link) | [bbc.com](https://www.bbc.com/historyofthebbc/bbc-100/100-objects/) |

### Christmas

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| xmas-tf-island-1958 | 6 | T/F | Christmas Island became an Australian territory in 1958. | True | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-tf-reindeer-eyes | 6 | T/F | Some Arctic reindeer change the colour of tissue in their eyes in winter to see better in the dark. | True | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/seasons/winter) |
| xmas-tf-earliest-sunset | 6 | T/F | In the UK, the earliest sunset of the year comes a few days after the winter solstice. | False | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/seasons/winter) |
| xmas-tf-holly-thirty-years | 6 | T/F | Holly trees can only live for about 30 years. | False | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/holly/) |
| xmas-tf-lectures-tv-1966 | 5 | T/F | The Royal Institution Christmas Lectures were first shown on television in 1966. | False | [rigb.org](https://www.rigb.org/christmas-lectures/history-christmas-lectures) |
| xmas-tf-mistletoe-parasite | 5 | T/F | Mistletoe takes water and minerals from the tree it grows on. | True | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/mistletoe/) |
| xmas-tf-holly-smooth | 5 | T/F | On older holly trees, the leaves are more likely to be smooth than prickly. | True | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/holly/) |
| xmas-tf-robin-sexes | 4 | T/F | Male and female robins look very different from each other. | False | [rspb.org.uk](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| xmas-tf-cards-1880s | 4 | T/F | By the 1880s, sending Christmas cards had become hugely popular in Britain. | True | [english-heritage.org.uk](https://www.english-heritage.org.uk/christmas/christmas-traditions/) |
| xmas-tf-trafalgar-lights-2026 | 4 | T/F | In 2026, the Mayor of Oslo helps switch on the Trafalgar Square Christmas tree lights. | True | [westminster.gov.uk](https://www.westminster.gov.uk/trafalgar-square-christmas-tree) |
| xmas-tf-mistletoe-edible | 3 | T/F | Mistletoe berries are safe for people to eat. | False | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/mistletoe/) |
| xmas-tf-robins-sing | 2 | T/F | Robins sing nearly all year round. | True | [rspb.org.uk](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| xmas-tf-mistletoe-trees | 2 | T/F | Mistletoe grows high up in trees. | True | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/mistletoe/) |
| xmas-tf-robins-only-christmas | 2 | T/F | Robins can only be seen in the UK at Christmas time. | False | [rspb.org.uk](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| xmas-millington-first | 6 | MC | Who gave the first ever Royal Institution Christmas Lectures series, in 1825, on Natural Philosophy? | John Millington (not: Michael Faraday, Humphry Davy, Thomas Young) | [rigb.org](https://www.rigb.org/christmas-lectures/history-christmas-lectures) |
| xmas-faraday-1827-topic | 6 | MC | Michael Faraday gave his first Royal Institution Christmas Lecture in 1827. What was its subject? | Chemistry (not: Astronomy, Electricity, Botany) | [rigb.org](https://www.rigb.org/christmas-lectures/history-christmas-lectures) |
| xmas-mistletoe-latin | 6 | MC | What is the scientific name of the common European mistletoe? | Viscum album (not: Ilex aquifolium, Hedera helix, Taxus baccata) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/mistletoe/) |
| xmas-mistletoe-dioecious | 6 | MC | Mistletoe is dioecious. What does that mean? | Male and female flowers grow on separate plants (not: It flowers twice every year, It grows without any roots, It grows only on oak trees) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/mistletoe/) |
| xmas-spruce-latin | 6 | MC | What is the scientific name of the Norway spruce, a classic Christmas tree? | Picea abies (not: Picea sitchensis, Abies alba, Pinus sylvestris) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/norway-spruce/) |
| xmas-island-dampier | 6 | MC | Which explorer was aboard the Cygnet for the first known landing on Christmas Island, in 1688? | William Dampier (not: James Cook, Abel Tasman, Matthew Flinders) | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-faraday-most-lectures | 5 | MC ·as of | Who presented 19 series of the Royal Institution’s Christmas Lectures, more than anyone else? | Michael Faraday (not: Humphry Davy, David Attenborough, Carl Sagan) | [rigb.org](https://www.rigb.org/christmas-lectures/history-christmas-lectures) |
| xmas-mistletoe-underworld | 5 | MC | In Greek mythology, mistletoe granted heroes passage to where? | The underworld (not: Mount Olympus, The island of Atlantis, The Garden of the Hesperides) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/mistletoe/) |
| xmas-holly-mistle-thrush | 5 | MC | Which bird is known for fiercely guarding holly berries from other birds in winter? | The mistle thrush (not: The robin, The wren, The blue tit) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/holly/) |
| xmas-cracker-hats | 5 | MC | Who added the paper hats and novelty gifts to Tom Smith’s Christmas crackers? | His son Walter (not: Henry Cole, Prince Albert, Charles Dickens) | [english-heritage.org.uk](https://www.english-heritage.org.uk/christmas/christmas-traditions/) |
| xmas-island-country | 5 | MC | Christmas Island, named after it was sighted on Christmas Day 1643, is a territory of which country? | Australia (not: Indonesia, Singapore, New Zealand) | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-island-booby | 5 | MC | Which endangered seabird nests only on Christmas Island? | Abbott’s booby (not: Blue-footed booby, Masked booby, Peruvian booby) | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-island-phosphate | 5 | MC | Which valuable fertiliser was mined on Christmas Island from 1900? | Phosphate (not: Potash, Saltpetre, Sulphur) | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-island-1942 | 5 | MC | Troops from which country took over Christmas Island in March 1942? | Japan (not: Germany, Italy, Thailand) | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-trafalgar-twelfth-night | 5 | MC | The 2026 Trafalgar Square Christmas tree stays until which night of Christmas before it is recycled? | The twelfth night (not: Christmas night, The sixth night, New Year’s Eve) | [westminster.gov.uk](https://www.westminster.gov.uk/trafalgar-square-christmas-tree) |
| xmas-haakon-refuge | 5 | MC | Which King of Norway sought refuge in Britain in 1940, a reason for Oslo’s Christmas tree gift to London? | Haakon VII (not: Olav V, Harald V, Christian X) | [westminster.gov.uk](https://www.westminster.gov.uk/trafalgar-square-christmas-tree) |
| xmas-mari-lwyd | 5 | MC | The Mari Lwyd, a spooky midwinter custom, comes from which country? | Wales (not: Scotland, Ireland, England) | [english-heritage.org.uk](https://www.english-heritage.org.uk/christmas/macabre-victorian-christmas-cards/) |
| xmas-mistletoe-berry-rule | 4 | MC | By tradition, what must be removed from the mistletoe for every kiss claimed beneath it? | A berry (not: A leaf, A ribbon, A candle) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/plants/wild-flowers/mistletoe/) |
| xmas-2027-substitute | 4 | MC | Christmas Day 2027 falls on a Saturday. When is England’s substitute bank holiday for it? | Monday 27 December (not: Friday 24 December, Sunday 26 December, Wednesday 29 December) | [gov.uk](https://www.gov.uk/bank-holidays) |
| xmas-holly-female-berries | 4 | MC | Holly trees are male or female. Which ones grow the red berries? | Female trees (not: Male trees, Every holly tree, Only trees over 100 years old) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/holly/) |
| xmas-young-robin | 4 | MC | Young robins do not have a red breast. What do they look like instead? | Speckled brown (not: Bright blue, Plain black, Pure white) | [rspb.org.uk](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| xmas-island-ocean | 4 | MC | In which ocean is Christmas Island? | The Indian Ocean (not: The Atlantic Ocean, The Arctic Ocean, The Southern Ocean) | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-holly-hedgehogs | 4 | MC | According to the Woodland Trust, which animals find a cosy place to hibernate in holly? | Hedgehogs (not: Bats, Badgers, Frogs) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/holly/) |
| xmas-lectures-wartime | 4 | MC | The Royal Institution’s Christmas Lectures have been held every year since 1825 except during which event? | The Second World War (not: The First World War, The Great Plague, The 1966 World Cup) | [rigb.org](https://www.rigb.org/christmas-lectures/history-christmas-lectures) |
| xmas-spruce-continent | 3 | MC | The Norway spruce, a classic Christmas tree, is native to which continent? | Europe (not: North America, Asia, Australia) | [woodlandtrust.org.uk](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/norway-spruce/) |
| xmas-winter-start | 3 | MC | Under the Met Office’s meteorological definition, on which date does winter always begin? | 1 December (not: 21 December, 1 November, 1 January) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/seasons/winter) |
| xmas-lectures-science | 2 | MC | The Royal Institution’s famous Christmas Lectures are about which subject? | Science (not: Cooking, Football, Poetry) | [rigb.org](https://www.rigb.org/christmas-lectures/history-christmas-lectures) |
| xmas-island-named-day | 2 | MC | Christmas Island got its name because it was first sighted on which day? | Christmas Day (not: Easter Sunday, New Year’s Day, Boxing Day) | [parksaustralia.gov.au](https://parksaustralia.gov.au/christmas/discover/history/) |
| xmas-robin-bird | 1 | MC | Which bird, famous for its red breast, is often seen on Christmas cards? | Robin (not: Blackbird, Wren, Blue tit) | [rspb.org.uk](https://www.rspb.org.uk/birds-and-wildlife/robin) |
| xmas-uk-season | 1 | MC | In the UK, Christmas Day falls in which season? | Winter (not: Spring, Summer, Autumn) | [weather.metoffice.gov.uk](https://weather.metoffice.gov.uk/learn-about/weather/seasons/winter) |

### World News

| Id | Level | Format | Question | Answer | Source |
|---|---:|---|---|---|---|
| news-tf-france-first-top | 6 | T/F | In November 2026, France went top of the men’s world rugby rankings for the first time ever. | False | [world.rugby](https://www.world.rugby/news/1049949/triumphant-france-go-top-of-world-rugby-mens-rankings-for-second-time-in-history) |
| news-tf-spain-both-cups | 5 | T/F | In 2026, Spain became the first nation to hold the men’s and women’s World Cups at the same time. | True | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-tf-healey-defence | 4 | T/F | John Healey was Defence Secretary before he became Chancellor in 2026. | True | [gov.uk](https://www.gov.uk/government/people/john-healey) |
| news-tf-budget-december | 4 | T/F | The 2026 Autumn Budget was delivered in December. | False | [gov.uk](https://www.gov.uk/government/news/what-the-autumn-budget-2026-means-for-your-energy-bills) |
| news-tf-burnham-leader-2025 | 4 | T/F | Andy Burnham was elected Labour leader in 2025. | False | [gov.uk](https://www.gov.uk/government/people/andy-burnham) |
| news-tf-france-beat-springboks | 4 | T/F | France beat South Africa in the first rugby Nations Championship final, in 2026. | True | [world.rugby](https://www.world.rugby/news/1049949/triumphant-france-go-top-of-world-rugby-mens-rankings-for-second-time-in-history) |
| news-tf-rodri-golden-ball | 4 | T/F | Spain’s Rodri won the Golden Ball at the 2026 men’s World Cup. | True | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-tf-rugby-first-title | 4 | T/F | Winning in 2025 gave England their first ever Women’s Rugby World Cup title. | False | [rugbyworldcup.com](https://www.rugbyworldcup.com/2025/en/news/1016804/can-eng) |
| news-tf-rugby-record-crowd | 4 | T/F | The 2025 Women’s Rugby World Cup final crowd of 81,885 was a world record for a women’s rugby match. | True | [rugbyworldcup.com](https://www.rugbyworldcup.com/2025/en/news/1016804/can-eng) |
| news-tf-kings-speech-may | 3 | T/F | The 2026 King’s Speech was delivered in May. | True | [gov.uk](https://www.gov.uk/government/speeches/the-kings-speech-2026) |
| news-tf-victoria-hosted | 3 | T/F | The Australian state of Victoria hosted the 2026 Commonwealth Games. | False | [gov.uk](https://www.gov.uk/government/news/commonwealth-games-return-to-glasgow-with-uk-government-backing) |
| news-tf-starmer-left-2026 | 2 | T/F | Keir Starmer stopped being UK Prime Minister in July 2026. | True | [gov.uk](https://www.gov.uk/government/people/keir-starmer) |
| news-tf-glasgow-before | 2 | T/F | Glasgow had hosted the Commonwealth Games before 2026. | True | [gov.uk](https://www.gov.uk/government/news/commonwealth-games-return-to-glasgow-with-uk-government-backing) |
| news-tf-scotland-world-cup | 2 | T/F | Scotland played at the 2026 men’s FIFA World Cup. | True | [gov.uk](https://www.gov.uk/government/news/commonwealth-games-return-to-glasgow-with-uk-government-backing) |
| news-tf-euro-penalties | 2 | T/F | The Women’s Euro 2025 final was decided by a penalty shoot-out. | True | [englandfootball.com](https://www.englandfootball.com/england/womens-senior-team/fixtures-results/2024-25/EURO-2025/England-v-Spain-UEFA-Womens-EURO-final-sunday-27-July-2025) |
| news-tf-rugby-final-twickenham | 2 | T/F | The 2025 Women’s Rugby World Cup final was played at Twickenham. | True | [englandrugby.com](https://www.englandrugby.com/follow/news-and-media/englands-red-roses-win-2025-womens-rugby-world-cup) |
| news-tf-ryder-tie | 2 | T/F | The 2025 Ryder Cup ended in a tie. | False | [rydercup.com](https://www.rydercup.com/history) |
| news-tf-spain-first-title | 2 | T/F | Spain had never won the men’s World Cup before 2026. | False | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-tf-euro-home-soil | 2 | T/F | England’s women won Euro 2025 on home soil. | False | [englandfootball.com](https://www.englandfootball.com/england/womens-senior-team/fixtures-results/2024-25/EURO-2025/England-v-Spain-UEFA-Womens-EURO-final-sunday-27-July-2025) |
| news-tf-cwg-ten-nations | 2 | T/F | Athletes from only ten nations took part in the 2026 Commonwealth Games. | False | [gov.uk](https://www.gov.uk/government/news/commonwealth-games-return-to-glasgow-with-uk-government-backing) |
| news-2024-microrna | 6 | MC | The 2024 Nobel Prize in Physiology or Medicine honoured the discovery of what? | MicroRNA (not: CRISPR gene editing, mRNA vaccines, Insulin) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/med/2024) |
| news-2024-economics | 6 | MC | Daron Acemoglu, Simon Johnson and James Robinson shared the 2024 economics Nobel for studying what? | How institutions affect prosperity (not: How inflation targets work, How bank runs spread, How auctions set prices) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/eco/2024) |
| news-2025-chemistry-mofs | 6 | MC | The 2025 Nobel Prize in Chemistry was awarded for developing which materials? | Metal–organic frameworks (not: Graphene sheets, Lithium-ion batteries, Quantum dots) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/che/2025) |
| news-2025-krasznahorkai | 6 | MC | Which Hungarian novelist won the 2025 Nobel Prize in Literature? | László Krasznahorkai (not: Imre Kertész, Péter Nádas, Péter Esterházy) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/lit/2025) |
| news-2025-medicine | 6 | MC | The 2025 Nobel Prize in Physiology or Medicine was for discoveries about what? | Peripheral immune tolerance (not: The gut microbiome, Circadian rhythms, Temperature receptors) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/med/2025) |
| news-2025-physics-circuit | 6 | MC | The 2025 Nobel Prize in Physics recognised quantum tunnelling observed in what? | An electric circuit (not: A black hole, A living cell, A diamond) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/2025) |
| news-2026-icecube | 6 | MC | Francis Halzen won the 2026 Nobel Prize in Physics for his work on which neutrino observatory? | IceCube (not: Super-Kamiokande, KM3NeT, Borexino) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/2026) |
| news-2026-optogenetics | 6 | MC | The 2026 Nobel Prize in Physiology or Medicine honoured light-gated ion channels and which field? | Optogenetics (not: Gene therapy, Cryo-electron microscopy, Immunotherapy) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/med/2026) |
| news-2026-jordie-barrett | 6 | MC | Who was named World Rugby’s men’s 15s Player of the Year at the 2026 awards? | Jordie Barrett (not: Beauden Barrett, Antoine Dupont, Eben Etzebeth) | [world.rugby](https://www.world.rugby/news/1049942/world-rugby-awards-2026-barrett-brau-boirie-storti-and-rouet-headline-winners) |
| news-2026-lower-thames | 6 | MC | Which planned road crossing did the May 2026 King’s Speech say would be built at pace? | The Lower Thames Crossing (not: The Severn Crossing, The Forth Crossing, The Humber Crossing) | [gov.uk](https://www.gov.uk/government/speeches/the-kings-speech-2026) |
| news-2026-hillsborough-law | 6 | MC | Which law, bringing a duty of candour for public servants, was announced in the May 2026 King’s Speech? | The Hillsborough Law (not: Martyn’s Law, Natasha’s Law, Clare’s Law) | [gov.uk](https://www.gov.uk/government/speeches/the-kings-speech-2026) |
| news-2026-makerfield | 6 | MC | For which constituency did Andy Burnham return to Parliament in June 2026? | Makerfield (not: Leigh, Wigan, Bolton North East) | [gov.uk](https://www.gov.uk/government/people/andy-burnham) |
| news-2026-golden-glove | 6 | MC | Which Spain player won the Golden Glove at the 2026 men’s FIFA World Cup? | Unai Simón (not: David Raya, Kepa Arrizabalaga, Emiliano Martínez) | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-2024-physics-hinton | 5 | MC | The 2024 Nobel Prize in Physics was shared by John Hopfield and which pioneer of AI? | Geoffrey Hinton (not: Yann LeCun, Yoshua Bengio, Demis Hassabis) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/2024) |
| news-2024-hassabis-category | 5 | MC | Demis Hassabis of Google DeepMind shared which 2024 Nobel Prize? | Chemistry (not: Physics, Physiology or Medicine, Economic Sciences) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/che/2024) |
| news-2024-han-kang | 5 | MC | Which South Korean writer won the 2024 Nobel Prize in Literature? | Han Kang (not: Ko Un, Shin Kyung-sook, Hwang Sok-yong) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/lit/2024) |
| news-2026-anne-carson | 5 | MC | Which Canadian poet won the 2026 Nobel Prize in Literature? | Anne Carson (not: Margaret Atwood, Michael Ondaatje, Leonard Cohen) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/lit/2026) |
| news-2026-grammy-new-artist | 5 | MC | Who won Best New Artist at the 2026 Grammy Awards? | Olivia Dean (not: Addison Rae, Lola Young, Alex Warren) | [grammy.com](https://www.grammy.com/awards/68th-annual-grammy-awards-2025) |
| news-2026-mercury-newcastle | 5 | MC | In which city was the 2026 Mercury Prize awards show held? | Newcastle (not: London, Manchester, Glasgow) | [mercuryprize.com](https://www.mercuryprize.com/news/2026/raye-announced-as-overall-winner-of-the-2026-mercury-prize-album-of-the-year/) |
| news-2026-healey-chancellor | 5 | MC | Who was appointed Chancellor of the Exchequer on 20 July 2026? | John Healey (not: Rachel Reeves, Wes Streeting, Darren Jones) | [gov.uk](https://www.gov.uk/government/people/john-healey) |
| news-2026-grammy-song | 4 | MC | Which song won Song of the Year at the 2026 Grammy Awards? | WILDFLOWER (not: Abracadabra, Anxiety, APT.) | [grammy.com](https://www.grammy.com/awards/68th-annual-grammy-awards-2025) |
| news-2026-final-scorer | 4 | MC | Who scored the only goal of the 2026 men’s FIFA World Cup final? | Ferran Torres (not: Lamine Yamal, Mikel Oyarzabal, Lionel Messi) | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-rwc-2031-host | 4 | MC | In 2026, World Rugby confirmed dates for the 2031 men’s Rugby World Cup, to be held in which country? | The United States (not: Japan, Argentina, South Africa) | [world.rugby](https://www.world.rugby/news/1049575/dates-set-for-mens-rugby-world-cup-2031-in-the-us) |
| news-2024-physics-topic | 4 | MC | The 2024 Nobel Prize in Physics honoured discoveries that made which technology possible? | Machine learning with artificial neural networks (not: Lasers for eye surgery, Blue LED lights, Gravitational-wave detectors) | [api.nobelprize.org](https://api.nobelprize.org/2.1/nobelPrize/phy/2024) |
| news-2026-burnham-mayor | 3 | MC | Before becoming Prime Minister in 2026, Andy Burnham was mayor of which city-region? | Greater Manchester (not: West Midlands, West Yorkshire, Liverpool City Region) | [gov.uk](https://www.gov.uk/government/people/andy-burnham) |
| news-2026-halftime-show | 3 | MC | Which of these stars co-headlined the half-time show at the 2026 World Cup final? | Madonna (not: Taylor Swift, Beyoncé, Adele) | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-2025-euro-final-city | 3 | MC | In which Swiss city did England beat Spain in the Women’s Euro 2025 final? | Basel (not: Zurich, Geneva, Bern) | [englandfootball.com](https://www.englandfootball.com/england/womens-senior-team/fixtures-results/2024-25/EURO-2025/England-v-Spain-UEFA-Womens-EURO-final-sunday-27-July-2025) |
| news-2026-cwg-month | 3 | MC | In which month of 2026 did the Commonwealth Games open in Glasgow? | July (not: April, September, November) | [gov.uk](https://www.gov.uk/government/news/commonwealth-games-return-to-glasgow-with-uk-government-backing) |
| news-2026-final-opponent | 2 | MC | Which team did Spain beat in the 2026 men’s World Cup final? | Argentina (not: England, France, Brazil) | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-2026-final-venue | 2 | MC | Where was the 2026 men’s World Cup final played? | New York New Jersey (not: Los Angeles, Mexico City, Toronto) | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-2026-new-pm | 2 | MC | Who became UK Prime Minister on 20 July 2026? | Andy Burnham (not: Wes Streeting, Angela Rayner, Yvette Cooper) | [gov.uk](https://www.gov.uk/government/people/andy-burnham) |
| news-2026-pm-predecessor | 2 | MC | Which Prime Minister did Andy Burnham replace in July 2026? | Keir Starmer (not: Rishi Sunak, Boris Johnson, Liz Truss) | [gov.uk](https://www.gov.uk/government/people/keir-starmer) |
| news-2025-ryder-cup | 2 | MC | Which team won the 2025 Ryder Cup at Bethpage Black? | Europe (not: The United States, Australia, Asia) | [rydercup.com](https://www.rydercup.com/history) |
| news-2026-mercury-raye | 2 | MC | Which singer won the 2026 Mercury Prize? | RAYE (not: Olivia Dean, JADE, Florence Welch) | [mercuryprize.com](https://www.mercuryprize.com/news/2026/raye-announced-as-overall-winner-of-the-2026-mercury-prize-album-of-the-year/) |
| news-2035-womens-world-cup | 2 | MC | Which country is due to host the 2035 FIFA Women’s World Cup? | The United Kingdom (not: France, Australia, Germany) | [gov.uk](https://www.gov.uk/government/news/government-sets-out-ambition-of-one-million-more-girls-to-be-involved-in-sport-by-fifa-womens-world-cup-2035) |
| news-2025-womens-euro-opponent | 2 | MC | Which team did England beat in the Women’s Euro 2025 final? | Spain (not: Germany, Italy, Sweden) | [englandfootball.com](https://www.englandfootball.com/england/womens-senior-team/fixtures-results/2024-25/EURO-2025/England-v-Spain-UEFA-Womens-EURO-final-sunday-27-July-2025) |
| news-2025-rugby-opponent | 2 | MC | Which team did England beat in the 2025 Women’s Rugby World Cup final? | Canada (not: New Zealand, France, Australia) | [englandrugby.com](https://www.englandrugby.com/follow/news-and-media/englands-red-roses-win-2025-womens-rugby-world-cup) |
| news-2025-rugby-host | 2 | MC | Which country hosted the 2025 Women’s Rugby World Cup? | England (not: New Zealand, France, Canada) | [rugbyworldcup.com](https://www.rugbyworldcup.com/2025/en/news/1016804/can-eng) |
| news-2025-red-roses | 2 | MC | What nickname is given to England’s women’s rugby team, world champions in 2025? | The Red Roses (not: The Lionesses, The Golden Girls, The White Hearts) | [englandrugby.com](https://www.englandrugby.com/follow/news-and-media/englands-red-roses-win-2025-womens-rugby-world-cup) |
| news-2025-euro-final-month | 2 | MC | In which month of 2025 was the Women’s Euro final played? | July (not: May, June, September) | [englandfootball.com](https://www.englandfootball.com/england/womens-senior-team/fixtures-results/2024-25/EURO-2025/England-v-Spain-UEFA-Womens-EURO-final-sunday-27-July-2025) |
| news-2026-bad-bunny | 2 | MC | Which artist won Album of the Year at the 2026 Grammy Awards? | Bad Bunny (not: Lady Gaga, Sabrina Carpenter, Justin Bieber) | [grammy.com](https://www.grammy.com/awards/68th-annual-grammy-awards-2025) |
| news-2026-record-of-year | 2 | MC | Which rapper won Record of the Year with SZA at the 2026 Grammy Awards? | Kendrick Lamar (not: Drake, Doechii, Travis Scott) | [grammy.com](https://www.grammy.com/awards/68th-annual-grammy-awards-2025) |
| news-2026-nations-championship-sport | 2 | MC | In which sport did France win the first Nations Championship final in November 2026? | Rugby union (not: Football, Cricket, Basketball) | [world.rugby](https://www.world.rugby/news/1049949/triumphant-france-go-top-of-world-rugby-mens-rankings-for-second-time-in-history) |
| news-2026-world-cup-winner | 1 | MC | Which country won the 2026 men’s FIFA World Cup? | Spain (not: Argentina, France, Brazil) | [inside.fifa.com](https://inside.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey) |
| news-2026-cwg-city | 1 | MC | Which Scottish city hosted the 2026 Commonwealth Games? | Glasgow (not: Edinburgh, Aberdeen, Dundee) | [gov.uk](https://www.gov.uk/government/news/commonwealth-games-return-to-glasgow-with-uk-government-backing) |
| news-2025-womens-euro-winner | 1 | MC | Which country won the Women’s Euro 2025 football tournament? | England (not: Spain, Germany, France) | [englandfootball.com](https://www.englandfootball.com/england/womens-senior-team/fixtures-results/2024-25/EURO-2025/England-v-Spain-UEFA-Womens-EURO-final-sunday-27-July-2025) |
| news-2025-rugby-winner | 1 | MC | Which country won the 2025 Women’s Rugby World Cup? | England (not: Canada, New Zealand, France) | [englandrugby.com](https://www.englandrugby.com/follow/news-and-media/englands-red-roses-win-2025-womens-rugby-world-cup) |
| news-2026-kings-speech | 1 | MC | Who delivered the King’s Speech to Parliament in May 2026? | King Charles III (not: Prince William, Keir Starmer, The Speaker) | [gov.uk](https://www.gov.uk/government/speeches/the-kings-speech-2026) |
