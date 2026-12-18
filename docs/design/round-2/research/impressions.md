# Impressions city builders: Caesar III, Pharaoh, Zeus, Emperor

Web tools worked, 2026-12-17. **[read]** = a page I opened today; **[search]** = a search engine's summary of a page I did not open; **[memory]** = unchecked.

## Findings

**Minute to minute**

1. Caesar III, Pharaoh [memory]: the loop is need → place a service → its walker passes → the house evolves → a bigger need. Clicking a house names the one thing it lacks; overlays (water, religion, fire risk, desirability) show where. There is always a next want.
2. Pharaoh [read]: wants arrive in a fixed, legible order: "there is literally no household that wants access to a courthouse before they can buy beer" (commenter Basil Marte). https://acoup.blog/2024/02/02/fireside-friday-february-2-2024-on-city-building-games/
3. Pharaoh [read]: 20 house tiers, Crude Hut to Palatial Estate. Each tier adds a demand (well, food, a god, pottery, beer, physician...) and a desirability threshold, −10 to 100. A service counts only if its walker comes "within two tiles"; being near the building gives nothing. A house that loses one need devolves "after a short grace period", and a Palatial Estate without water can cascade to a hut. https://dalerank.github.io/Akhenaten/wiki/player/buildings/housing.html (wiki of a fan reimplementation; numbers may differ from the 1999 game.)
4. Pharaoh desirability [search + memory]: housing starts undesirable; gardens, plazas, statues and temples raise neighbours; farms, workshops and docks lower them. The layout puzzle: necessary ugly things near enough to serve, far enough not to hurt. https://dalerank.github.io/Akhenaten/wiki/player/buildings/road.html
5. Caesar III [read]: Simon Bradbury found SimCity's area effects "a bit static"; walkers were "an efficient way of coding the game" that "add a sense of randomness". Scoring is population plus Culture (coverage), Prosperity, Peace and Favor; each assignment offers a peaceful or a military map. https://en.wikipedia.org/wiki/Caesar_III

**Walkers and what players hated**

6. Random walkers [search + memory]: service walkers turn at random at junctions, so coverage is luck; players build junction-free loops, and they build redundant service buildings because ratings count citizens per building [read, https://allthetropes.org/wiki/City_Building_Series]. In Pharaoh a roadblock turns back random walkers but not destination walkers, and a walker past halfway home ignores it [search, https://gog.com/forum/caesar_series/caesar_3_understanding_the_game_mechanics_experiments_and_general_infolinks]. (Sources disagree on whether Caesar III had roadblocks.)
7. Caesar III [read]: Chris Beatrice: players have "a love/hate relationship" with the market lady, the walker whose route decides whether a block eats. https://www.arcadeattack.co.uk/chris-beatrice-sierra/
8. Pharaoh: A New Era, 2023 [read]: "most of the buildings have less risk of collapsing or catching fire" (the prefect and engineer upkeep). The team tried changing walker behaviour; it "did not integrate well in practice". Walker routing stayed as "the one thing that makes the Impressions city builders unique". https://www.gamepressure.com/newsroom/interview-with-pharaoh-a-new-eras-project-director-making-a-90s-g/za5104

**Missions, and how Zeus fixed things**

9. Pharaoh [read]: missions stack small goals ("filling a granary, having ten modest apartments or brewing beer") under a long one (a Prosperity or Kingdom rating). Basics are easy, then chains arrive as if the designer "tugged down a giant lever". https://pcgamer.com/revisiting-pharaoh-the-complex-city-builder-that-rewards-meticulous-planning. Each fresh map makes you "learn how water is distributed over and over again" [read, AllTheTropes].
10. Zeus [read]: "episodical, story-based adventures" with "unique objectives"; GamePro called it "a great introduction for newcomers". https://en.wikipedia.org/wiki/Zeus:_Master_of_Olympus. [memory] An adventure's episodes keep the same home city with new goals; colonies are fresh maps. Zeus's fixes: the first in the series where you can build while paused [read, AllTheTropes]; no labour-seeking walkers, automatic staffing, water anywhere, housing driven by goods and culture, "considerably easier and way more forgiving" [search, https://tvtropes.org/pmwiki/pmwiki.php/YMMV/ZeusMasterOfOlympus].
11. Emperor [search]: GameSpot: it "plays it safe by returning to the earlier games in the series"; a GOG player: "unclear tutorials, mediocre UI, and lots of hidden mechanics". https://www.gamespot.com/reviews/emperor-rise-of-the-middle-kingdom-review/1900-2879794/. Beatrice on his later Children of the Nile: its shortfall was "mostly about teaching the player how to play" [read, arcadeattack].
12. Combat is the weak part every time [read]: Caesar III ("Combat is the weakest point", GameSpot via Wikipedia), Zeus criticised for it, and the 2023 Pharaoh made battles automatic.

**What survives ten minutes and one hour**

Survives: the need → serve → evolve loop with the next want on screen; coverage you can see before you place; desirability as a pull on layout; small goals stacked under one big one; one new building per chapter; one city kept across chapters (Zeus). Does not: 20 tiers, random routes, multi-step chains, upkeep walkers, a fresh map per mission (the night needs the player's park), combat.

## What this means for Dinopark

1. **Pens evolve like houses.** A pen has five tiers: Holding pen, Paddock, Exhibit, Showcase, Star. Each adds one need in a fixed order: fed, cleaned, seen from a viewing point, habitat dressed, appeal at its viewing point ≥ a threshold. Tier sets guests drawn and value. The gate sign shows the next missing need as one icon. A pen missing a need drops one tier after a day, never more.
2. **Keepers walk a loop the player draws.** A keeper station gets one loop of at most N tiles along a service track that guests never use. Every pen whose gate is within 2 tiles of the loop is fed and cleaned. While drawing, the covered pens light. No random turns, no roadblocks. At night the service tracks are the back routes and the keeper hatches the way into pens.
3. **One coverage rule for every service.** Keeper loops, security patrols and guest amenities all cover "within N tiles of their route", drawn in one style on one overlay key. The owner's 500 m security regulation is the same rule with a bigger N.
4. **Appeal, with the necessary things ugly.** Every building has an appeal radius on guest tiles: gardens, theme props, viewing decks raise it; feed barns, dung yards, keeper stations, security stations and armories lower it. Showcase and Star need appeal. Players hide the ugly, required buildings, which at night puts rifles and hatches far from the walks.
5. **Fence wear is Pharaoh's fire risk.** Each fence wears a step a day; a keeper or patrol passing within 2 tiles resets it. The risk overlay colours each fence by wear; a breakout happens only at full wear, after a day's warning. The same overlay is the night's map of weak fences.
6. **Each funding round adds one building and three goals on the same island (Zeus's episodes).** Seed: one pen to Paddock (feeding). Series A: two pens at Exhibit (viewing, appeal). Series B: one theme zone (theming). Then a regulation notice: patrol coverage of every main walk. IPO: value ≥ goal. The goals are a three-line checklist that ticks; nothing else unlocks mid-round; building works while paused.
7. **Start from scratch on a new parcel, not a new map.** Each round opens one empty parcel with its own ground (river, cliff, swamp, beach), and at least one goal must be met inside it. Each round is a fresh build; the night gets distinct districts.
8. **Theming is Zeus's culture.** A theme zone is a drawn region with a period (Triassic, Jurassic, Cretaceous). A Showcase pen needs two neighbours of its period in its zone; three or more raise the zone's appeal. A pen touching two zones counts for both, the owner's "double duty".

## Traps

1. **Coverage by chance.** Random walkers made correct layouts fail and bred roadblock mazes and redundant buildings. Coverage is a route the player sees.
2. **Upkeep that only punishes and cascades.** Prefects and engineers existed to stop fires and collapses, and a palace fell to a hut over one missing need. Risk is one visible bar per fence, falls one step at a time, and feeds the twist, or it does not exist.
3. **The giant lever and hidden rules.** Pharaoh's flood of chains, Emperor's "hidden mechanics", Pharaoh re-teaching water on every map. One new thing per round, every rule readable on the thing it applies to, and nothing taught twice.
