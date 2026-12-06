# Rare Find research panel

The default pack uses Briony Banks and Louise Connell’s UK category production norms. Each of these categories was answered by 20 people. Participants had 60 seconds to list responses. The count measures how many named an item anywhere in their list. It measures this particular panel and task, rather than the proportion of the population who know a fact.

[Paper](https://doi.org/10.3758/s13428-021-01787-z) · [Data](https://osf.io/jgcu6/) · [Referential item-level CSV](https://osf.io/download/nz38s/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The 77 categories and 2,274 answer-category entries in rare-panel-data.json are a curated extract (15 categories and 351 entries until 6 December 2026, when 62 more categories were added: 40 Easy, 25 Medium and 12 Hard overall). Entries were only ever removed from a category, never invented or re-weighted: answers that were wrong, brand names, off-category or unsuitable for a family party were dropped. Categories about alcohol, drugs, crime, illness, weapons, religion, politics and negative emotions or personal qualities were left out entirely. Category keys and count keys match the CSV’s category and category.member. Counts come from prod.freq. Each row was checked against prod.freq.percent using 20 participants. The source CSV SHA-256 is 9c22790b601a9531a331a550a71be4e5fe584946c4a5722fd49db42bd51a2ada. Prompts, aliases and scoring are Jambaloop adaptations. Some survey responses were incorrect or ambiguous. Only the selected answers receive an automatic rating.

A correct measured answer earns 20 + round(180 × (1 − mentions / 20)) points. The host can match a spelling to its canonical answer. An accepted unmeasured answer earns the 20-point base, with no claim about its frequency. Two or more matching canonical submissions each lose five points once. Distinct answers with the same measured frequency have the same value. Invalid answers earn zero. Team standings use the average cumulative score per member.

The optional room-scoring game continues to award 200 / 100 / 50 points by group size and uses its original answer bank.
