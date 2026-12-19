# Herds, land bought in pieces, zones with settings, a game that moves, a hunter's quest: what is known

Written 2026-12-19 for the designers of round 5 (`/home/user/coordinator/jobs/island/brief.md`). It reports what is known from games and from real places. It proposes no design.

**Dinopark is an original game.** Every game and place below is named for the lesson in it. No game's specific mechanics, creatures, buildings, interface or look may be copied.

How to read the sources:

- **Read** means the page was fetched and read on 2026-12-19. **Snippet** means only a search engine's summary was seen, which is weaker evidence. **Round 4** means the source was read for `docs/design/round-4/research/genre.md`; the URL is the one read there.
- Refused this time: Fandom wikis, the Stardew and Fallout wikis, GameFAQs, PubMed, the Paradox forum, both Cities: Skylines wikis and TechRaptor (403, 427 or a bot check). Facts from them are marked Snippet.
- Numbers are given as the source gives them. A number worked out here says "computed here". The herd tables were computed here with a scratch script of about 40 lines; its whole step is written out under "Herd arithmetic", so anyone can redo it by hand.
- Quotations are as the fetch returned them.

## (a) Herds in games

Known to work

- **Space sets the cap, and the cap stops births.** Oxygen Not Included (Klei, 2019): "A stable requires 12 squares of space for most critters". A stable is Cramped when "the number of eggs plus the number of critters is larger than the stable's maximum capacity", "preventing them from generating more eggs". A wild critter lays "one egg from birth to death", a tame one "fifteen eggs". Two numbers and one status word run the ranch. Read: https://oxygennotincluded.wiki.gg/wiki/Ranching
- **Few live numbers, and height means demand.** SimCity (SNES, 1991) showed "just five pieces of data summarized in 3 units, population, money, and zone demand". "The RCI bars are easy to read, the higher the bar, the greater the demand", in the same colours as the zones on the map. Read: https://christopherberry.ca/simulation-and-data-exploration/
- **A countdown in two colours.** Civilization V (2010) puts "the red number on the city plate", which tells "exactly how many turns until you lose a population", "like how the green number tells you how many turns until growth". Read: https://forums.civfanatics.com/threads/starvation-in-cities.461179/
- **A headcount cap is the brake players lean on.** Jurassic World Evolution 3 (2025) stops a species breeding at a space or population cap, and players use the cap as their main control. Round 4: https://steamcommunity.com/app/2958130/discussions/0/664970992295390070/
- **Which animal is taken shapes the herd.** Way of the Hunter (2022): "Hunting females will shrink the population, and shooting only males will grow the population." Round 4: https://steamcommunity.com/app/1288320/discussions/0/3833171151466171901/
- **Two species on an island make a record anyone can follow.** Wikipedia's article on the textbook predator-prey model gives two real examples: the Hudson's Bay Company's lynx and hare, and the wolves and moose of Isle Royale (numbers under "True details"). Read: https://en.wikipedia.org/wiki/Lotka%E2%80%93Volterra_equations

Known to fail

- **The textbook model never settles.** In the Lotka–Volterra model the populations "cycle and oscillate without damping around the fixed point". The prey "reproduce exponentially, unless subject to predation", so nothing about plants limits them. Read: the Wikipedia page above. Its discrete cousin, the Nicholson–Bailey model, has "oscillations with infinitely increasing amplitude", and coexistence came only by "adding density dependence on several terms". Read: https://en.wikipedia.org/wiki/Nicholson%E2%80%93Bailey_model
- **More food for the prey can make it worse.** The paradox of enrichment (Rosenzweig, 1971): "increasing the food available to a prey species can cause the predator's population to destabilize". The listed remedies include prey with "a degree of temporal or spatial refuge", prey that cannot be eaten, hunting that depends on the ratio of predators to prey, and predators whose density "cannot increase in proportion to that of the prey". Read: https://en.wikipedia.org/wiki/Paradox_of_enrichment
- **A meter that disagrees with the world gets ignored.** SimCity (2013) players called its demand meter misleading and told each other to ignore it. Maxis retuned it in Update 6 so the bars would guide zoning. A Cities: Skylines player felt cheated when its demand graph turned out to be largely cosmetic. Snippet: https://community.simtropolis.com/forums/topic/55867-fixing-your-city-reading-the-charts/ and https://www.gamewatcher.com/news/2013-04-07-maxis-post-changes-in-testing-for-simcity-update-6
- **Animals on screen that are not the number.** Banished (2014) players found the same hunting yield with and without visible deer. The fan wiki calls the deer cosmetic and gives each hunting cabin one kill per two months. Snippet: https://steamcommunity.com/app/242920/discussions/0/540734255109657255/ and https://github.com/LukeJiaoR/banish/issues/77
- **No readout at all.** Eco (Strange Loop, 2018) has no ecosystem health bar, by design. Players place measuring objects to see a species' trend and hunting rate, and argue for laws from them. Snippet: https://api.strangeloopgames.com/category/eco/eco-how-to/
- **A warning that looks like good news.** Civilization V first warned of starvation with "a red "-" starving symbol". Later it showed "a green happy "+" symbol that says you just lost a point of pop", and players missed it because "it blends in with all of the other growth notifications". Read: the CivFanatics thread above. Another player got about 25 starvation alerts a turn for 10 turns with no city near shrinking. Snippet: https://forums.civfanatics.com/threads/starvation.392722/
- **A zero that means never.** Civilization VI shows "0 turns" to growth on a city whose food exactly balances, and players read it as "next turn". Snippet: https://steamcommunity.com/app/289070/discussions/0/2860219962081883839
- **Care one animal at a time.** Jurassic World Evolution 3: "Having to track down every male to enable contraceptives it's just annoyingly tedious"; one player "actually stopped playing". Round 4: the Steam thread above.

## Herd arithmetic: the simplest steps found, tested here

Each form was run month by month with whole animals. The numbers are this note's examples, for a designer to replace.

**The textbook step** (Lotka–Volterra taken one month at a time), prey P and predators R:

```
P ← P + 0.6·P − 0.02·P·R
R ← R + 0.01·P·R − 0.5·R
```

Nothing limits the prey but predators, and no predator starves. Stepped a month at a time, the cycle spirals outward. From 40 prey and 20 predators the prey climb to 98 by month 5 and are down to 1 by month 9 (computed here).

**A playable step**, with five numbers a zone. K is how many prey the plants feed. b is prey births a month per animal when the herd is small. S is how many prey cover keeps out of reach. n is how many prey one predator eats a month. g is young per fed predator a month. Each month, in this order:

```
1. born   = floor(b · P · (1 − P/K))
2. eaten  = min(n · R, max(0, P − S))
3. fed    = floor(eaten / n)
4. P      ← P + born − eaten
5. R      ← fed + floor(g · fed)        predators that did not eat die
6. the player's removals (hunts, the kitchen, sales) come off last
```

This is logistic prey growth with a refuge, and predators held to the food they find. Both brakes are among the paradox of enrichment's listed remedies.

Months 0 to 12, written prey/predators, with K 60, b 0.5, n 2, g 0.5 (computed here):

| case | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| textbook step | 40/20 | 48/18 | 60/18 | 74/20 | 89/25 | 98/35 | 88/52 | 49/72 | 8/71 | 1/41 | 1/6 |
| prey first, no cover (S 0) | 40/2 | 42/3 | 42/4 | 40/6 | 34/9 | 23/13 | 7/16 | 3/4 | 1/1 | 0/0 | 0/0 |
| prey first, cover 6 | 40/2 | 42/3 | 42/4 | 40/6 | 34/9 | 23/13 | 13/12 | 11/4 | 10/3 | 10/3 | 10/3 |
| predators first, cover 6 | 10/6 | 10/3 | 10/3 | 10/3 | 10/3 | 10/3 | 10/3 | 10/3 | 10/3 | 10/3 | 10/3 |
| prey first, pack capped at 3 | 40/2 | 42/3 | 42/3 | 42/3 | 42/3 | 42/3 | 42/3 | 42/3 | 42/3 | 42/3 | 42/3 |
| prey first, pack capped at 5 | 40/2 | 42/3 | 42/4 | 40/5 | 36/5 | 33/5 | 30/5 | 27/5 | 24/5 | 21/5 | 8/5 |
| prey first, 2 predators taken every month | 40/2 | 42/1 | 46/0 | 51/0 | 54/0 | 56/0 | 57/0 | 58/0 | 58/0 | 58/0 | 58/0 |

What the arithmetic shows (computed here):

- **The herd's yield has a ceiling.** Births peak when the herd is at half of K, at b·K/4 a month: 7.5 here. With no cover, a pack that eats more than that empties the zone, however slowly. The largest steady pack is b·K/(4·n): 3 predators here.
- **A capped pack has two balance points.** With 3 predators eating 6 a month, births equal 6 at about 42 prey and again at about 17. Above 17 the herd climbs back to 42. Below 17 it falls even with the pack held.
- **A pack left alone overshoots.** From 2 predators on 40 prey it reached 13 to 16 within six months. With no cover every animal was dead by month 9. With 6 prey in cover it fell back to 3 predators on 10 prey and stayed there: alive, and thin.
- **Cover decides between a crash and a floor.** The one number S turns "eat out the prey, then starve" into "settle low".
- **Predators first starve at once.** Six predators on 10 prey lost half their number in the first month.
- **Taking the surplus above a cap holds a pack; taking a fixed number kills it.** The cap at 3 yielded about one predator a month for good (12 in the year). Taking 2 a month from a pack of 2 ended it in two months. The cap at 5 yielded 20 in the year while the prey slid from 40 to 8.
- **The prey count's arrow turns late.** With the cap at 5, the pack ate 10 a month against 6 births from month 3, while the count read 40, 36, 33, 30: a mild-looking drop that sped up later. Comparing eaten with born shows the problem in the month it starts. The count shows it months later.
- **Whole animals matter.** With fractions, the textbook herd "recovers" from 0.4 of an animal, which no real herd can do.
- **The smallest brake of all** is Oxygen Not Included's: a headcount cap from space, past which no young are born. It stops overbreeding. It makes no predator-prey pattern at all.

## (b) Land bought in pieces

Known to work

- **Each purchase raises the next, and free growth competes with buying.** Civilization V: "every time you cash buy a tile, cash buying of all future tiles goes up 5 gold", counted over "the number of tiles you have bought throughout your empire". The base price depends on the ring, on rough or water terrain, and on whether "the tile is one of the ones that would be selected next anyways". Players' rule: "buy those valuable tiles and let cultural expansion take care of the less valuable ones." The choice is which tile to pay for now that slow free growth would reach late or never. Read: https://forums.civfanatics.com/threads/buying-a-tile-why-does-the-cost-change.525431/
- **The land sets the base, and the count multiplies it.** Cities: Skylines II (2023): a tile's base price comes from its buildable land, resources, forest and groundwater, multiplied by the number of tiles owned. The wiki's tenth tile costs 18,000, a base of 2,000 times nine. Bought tiles also carry upkeep of 5% to 25% of their price. Snippet: https://cs2.paradoxwikis.com/Progression and https://store.steampowered.com/news/app/949230/view/4244161399596475556
- **The level sets each plot's price, and price does not follow size.** In Two Point Hospital (2018) the plots on a map differ in price and size. On its second level, plot 2 costs $25,000 for 960 m² and plot 3 costs $50,000 for 600 m². Snippet: https://gamefaqs.gamespot.com/pc/230622-two-point-hospital/faqs/76595/level-2-lower-bullocks
- **Cheaper with distance.** Bid rent theory: "The farther from the inner core, the cheaper the land." Commerce pays most to be at the centre, industry takes the next ring, and homes take the cheaper land beyond. Read: https://en.wikipedia.org/wiki/Bid_rent_theory
- **A rising price everyone sees tells everyone that someone bought.** Offworld Trading Company's black market. Round 4: https://www.designer-notes.com/otc-designer-notes-13-black-market-part-i/

Known to fail

- **Prices that move for reasons the screen does not show.** Civilization V's tile prices also fall when the city takes the cheapest tiles by itself. That drew the thread title "Buying a tile: Why does the cost change?". Read: the thread above.
- **The last piece holds out.** A holdout is "a property that did not become part of a larger real estate development". Macy's Herald Square does not fill its block because of the "Million Dollar Corner", which "sold for a million dollars in 1911". China's nail houses "stick out like a nail that can be neither extracted nor hammered down". In Chongqing in 2007 one family held out for two years while developers dug a 10-metre pit around the house. Read: https://en.wikipedia.org/wiki/Holdout_(real_estate)
- **Sellers who know the buyer raise the price.** Disney bought 27,443 acres in Florida through dummy corporations from 1964, "To avoid a burst of land speculation". Some land went "for as little as $100 an acre", and filings were delayed "until a large portion of the land was under contract". Read: https://en.wikipedia.org/wiki/Walt_Disney_World. Secondary sources say some parcels later reached $80,000 an acre once the buyer was known; none names the parcel. Snippet: https://knowledgestew.com/how-walt-disney-secretly-bought-the-land-for-walt-disney-world/
- **A price that only rises takes the item out of play.** Offworld's notes describe only rises, meant to price sabotage out. Round 4: the designer notes above.

## (c) One piece of land, several uses

Known to work

- **Three rings.** Biosphere reserves: "The core area(s) comprises a strictly protected ecosystem." "The buffer zone surrounds or adjoins the core areas and is used for ecological practices." "The transition area is the part of the reserve where most activity is allowed." Read: https://en.wikipedia.org/wiki/Man_and_the_Biosphere_Programme
- **Zones by intensity of use.** Kruger National Park has five: "wilderness, remote, primitive, low intensity leisure and high intensity leisure". "only 18.59% of Kruger is zoned for tourism use", and those zones "contain the least sensitive areas in the park". Read: https://africageographic.com/stories/kruger-10-year-management-plan/. Wilderness and remote zones allow no accommodation and no clearing; the other three allow up to 3 ha of clearing. Snippet: https://www.dffe.gov.za/sites/default/files/legislations/nema_genericEMPr_krugernationalpark_g53335gon6608.pdf
- **Each use on the land it suits.** Selous Game Reserve, Tanzania (54,600 km²): hunting concessions "in 42 of the 45 management blocks with three for photographic tourism". The photographic area lies on "the species-rich north bank of the Rufiji River", "where hunting is prohibited", about 8% of the reserve. "The southern hunting sector of the Selous, has most of the wildlife and provides most of the revenues of the reserve." Read: http://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/selous-game-reserve/. A thesis estimates that photographic use earns 1.8 times as much as hunting per unit of area, at 42 times the visitor density. Snippet: http://www.wildlife-baldus.com/download/Brink_Selous%20Hunting%20and%20LionThesis_2010.pdf
- **Hunting holds land that photography cannot.** A Biological Conservation study says hunting creates incentives over large areas, "including areas which may be unsuitable for alternative wildlife-based land uses such as photographic ecotourism". Read: https://en.wikipedia.org/wiki/Trophy_hunting
- **Owners mix uses.** In 2022 Namibia's communal conservancies got 53.7% of their returns from joint-venture tourism, 21.6% from conservation hunting and its meat, and 4.0% from game harvesting. Snippet: https://communityconservationnamibia.com/support-to-conservation/livelihoods/sources-of-returns/
- **Each use pays differently.** On South African ranches, ecotourism earns the most revenue per hectare and has the highest costs (median margin about −10%). Trophy hunting has a median margin of 33%, and breeding 0%. Round 4: Denner et al. 2024, https://conbio.onlinelibrary.wiley.com/doi/10.1111/csp2.13166

Known to fail

- **One use imposed everywhere.** Botswana banned trophy hunting from 2014 to 2019. A researcher found that "all former safari hunting concession areas where the CBRM trusts are expected to do photographic tourism are not suitable". The Okavango trust "lost around P7 million income and 200 jobs", and the KALEPA trust "closed down as it wholly relied on safari hunting". Read: https://www.thegazette.news/business-2/how-safari-hunting-ban-affects-rural-economies. A later account says those sites lacked scenery, infrastructure and access. Snippet: https://foreignpolicy.com/2025/02/28/botswana-elephant-hunting-trophy-wildlife-conservation/
- **A use whose cost falls elsewhere takes the map.** Cities: Skylines (2015) players on offices and industry: "You can meet the needs with offices alone. Upside is less traffic (no cargo trucks being generated) and no pollution." The cost shows up in other places: "Downside is needing higher educated citizens and lower income from commercial zones". Read: https://steamcommunity.com/app/255710/discussions/0/610575007212411706/

## (d) A game that moves

Known to work

- **The move is offered, and the player times it.** Game Dev Tycoon (2012) offers the move from garage to office at $1 million cash. Running costs after the move are about four times the garage's, and hiring staff becomes possible only in the office. Snippet: https://gamefaqs.gamespot.com/pc/713603-game-dev-tycoon/faqs/67115. Players wait: "I always wait until i have atleast 5mil in the bank before moving out of the garage"; "I usually turn down the first office 2 times". Read: https://steamcommunity.com/app/239820/discussions/0/864977564284634650/
- **The second place is laid on top of the first.** Stardew Valley's Ginger Island (2020) opens only after the Community Center is finished and a boat is repaired with "200 Hardwood", "5 Iridium Bars" and "5 Battery Packs". It is "more of a second game layered on top of the first". The main farm stays, and an obelisk "teleports you between your main farm and the island instantly". "Golden Walnuts are the island's progression currency", spent to open the island piece by piece. At its resort, on clear days, "a random group of Pelican Town villagers shows up at 11am and leaves at 6pm". Read: https://www.switchbladegaming.com/stardew-valley/ginger-island-guide/
- **What travels is what fits in a container the player can see.** In Kingdom: New Lands (2016) the boat to the next island takes at most 3 builders, 4 archers and 3 knights, plus the coins in the monarch's purse. Savings left with the banker stay behind. Snippet: https://kingdomthegame.fandom.com/wiki/Boat

Known to fail

- **Money that stays behind.** Jurassic World Evolution (2018) keeps each island's money apart, while research, DNA and fossils carry over. "I own the entire park but it restricts where i keep my money? thats horribly flawed." One island "intentionally starts you in the negatives." Players carried fossils across and sold them: "ive transfered quite a few million in ores so far". Read: https://steamcommunity.com/app/648350/discussions/1/1696050144472481259/
- **Moving too soon.** Game Dev Tycoon: "I start losing money and that continues until I go bankrupt"; "Is there really any point to moving out of garage?" Read: the Steam thread above.
- **Earlier work that stops meaning anything.** In Spore (2008) the creature a player designs matters through the Tribal stage, and after that vehicles do the work. One reviewer: "Everything fun and inventive about Creature stage is either thrown out the window". Snippet: https://techraptor.net/gaming/guides/10-years-of-spore-reputation-well-deserved and https://www.theskylineview.com/uncategorized/2008/09/23/spore-fails-to-live-up-to-its-potentialbr/

## (e) A quest-giver who escalates

Known to work

- **Each step has a floor and a harder bonus, and the person reacts.** In Fallout 3 (2008) Moira Brown asks for nine tasks in three chapters for her survival guide. Each task has a required goal and a harder optional one (200 rads, or 600 for the bonus). The final reward rises with the number of bonuses done (under 5, 5 to 8, all 9). The player's answers set the book's tone, many tasks can be done by other means, and the player can talk her out of the book. Snippet: https://fallout.fandom.com/wiki/Wasteland_Survival_Guide_(quest) and https://www.gamebanshee.com/fallout3/walkthrough/wsg-overview.php
- **Each named animal is its own hunt.** Red Dead Redemption 2 (2018) has sixteen legendary animals. Each has a rough region on a map, a trail of three clues, a study that names a fit weapon, and its own reward from a trapper. Snippet: https://reddead.fandom.com/wiki/Legendary_Animals
- **A real ladder.** Safari Club International's awards climb from Copper through Silver and Gold to Diamond. Its Hunting Achievement circle starts at 10 species and asks 125 for Diamond, and the plaque carries blank plates for the levels still to come. Snippet: https://safariclub.org/wp-content/uploads/2020/05/world-hunting-award.pdf. The Big Five "was coined by big-game hunters to refer to the five most difficult animals to hunt on foot". Read: https://en.wikipedia.org/wiki/Big_five_game
- **The want is relative.** In Hemingway's Green Hills of Africa (1935), "Hemingway kills a rhinoceros, but his friend Karl kills a bigger one". Later he kills "a magnificent kudu bull, only to learn that his friend Karl shot an even larger one". Read: https://en.wikipedia.org/wiki/Green_Hills_of_Africa

Known to fail

- **One template with new names.** Skyrim's (2011) radiant quests reuse "go, kill, retrieve" and change "the target, the location, the reward, the framing". Bethesda's attempt to generate the whole Companions questline gave "an endless parade of rat-killing errands that pleased no one". Read: https://baturhangurbuz.substack.com/p/the-sequence-map-how-games-choreograph
- **A random next request blocks the player's own goal.** Skyrim's Thieves Guild sends players to random cities, so they cannot work toward the city job they want. One called it "completely abusive game design". Snippet: https://steamcommunity.com/app/72850/discussions/0/611701360839864340
- **Escalation by multiplying a number.** Most of Moira's bonus goals ask for more of the same, such as 600 rads instead of 200. Snippet: the wikis above.

## Carried over from round 4

From `docs/design/round-4/research/genre.md`, where it still bears on an island. URLs as read there.

- Breeding on a clock is a chore: ARK's baby care every 3 to 4 hours, one player setting "her alarm clock every 3 hours for almost 2 days straight". https://steamcommunity.com/app/346110/discussions/0/350533172679520721
- Breeding with no brake ends in escapes: Jurassic World Evolution 3's crowding, stress and breakouts (Snippet), and Dwarf Fortress's "catsplosion". https://dwarffortresswiki.org/index.php/Catsplosion
- Hunting pressure empties ground: Way of the Hunter's herds leave for days, and players cannot see the zones that decide it. https://steamcommunity.com/app/1288320/discussions/0/3377159394054050869/
- A ride on a fixed path is seen once ("boring set path"); risk on the route answers it (Jurassic World Evolution 2's gyrospheres can be attacked). https://www.pcgamesn.com/jurassic-world-evolution-2/park-tours
- The car is the cage: Longleat's visitors sat "locked inside a metallic cage of their own". https://www.environmentandsociety.org/arcadia/lions-lords-and-automobiles-animal-entertainment-and-travel-technologies-late-twentieth. Lion Country Safari fenced its lions away from cars in 2005 "due to visitors ignoring warnings and opening their car doors". https://en.wikipedia.org/wiki/Lion_Country_Safari
- Novelty fades and new animals cure it: RollerCoaster Tycoon 2 lowers what guests will pay as a ride ages, and cuts both rides by a quarter when a second of the same type opens (https://forums.openrct2.org/topic/2737-guide-how-much-can-you-charge-for-your-rides/). One popular animal lifted a Zoo Tycoon zoo from 137 guests to the low 300s in three months (https://zootekphoenix.com/forums/topic/27796-low-guest-attendance/).
- A decline with no stated reason feels like punishment: "Still not certain what was wrong" (Zoo Tycoon, above); a diversity score of "-131" with "nothing is explained" (https://steamcommunity.com/app/648350/discussions/1/1696049513785401274/).
- Breeding-stock prices collapse once breeding makes animals common: South African sable fell from R122,437 (2016) to R43,209 (2018). https://mg.co.za/article/2019-01-11-00-the-exotic-game-market-goes-bang/
- Notices wear out: "getting e-mail notices and warnings every 10 seconds doesn't help" (EGM on Operation Genesis). https://en.wikipedia.org/wiki/Jurassic_Park:_Operation_Genesis

## True details from real operations

Predators and prey

- **Isle Royale** (530 km²): moose "have ranged from 500 to 2500". "The highest number of wolves observed was 50 in 1980 followed by a population crash to 14 by 1982." The wolves descend from one pair and are "subject to inbreeding"; the 2015 to 2017 counts found 2. New wolves came from 2018 (4 that year, 11 in early 2019), and about 28 lived there in 2022. Read: https://en.wikipedia.org/wiki/Wolves_and_moose_on_Isle_Royale
- **St. Matthew Island** (357 km², no predators): "29 reindeer were introduced" in 1944, rose "to about 6,000 by 1963", then "died off in the next two years to 42 animals". Grazing had thinned the lichen to under 1 cm, against 8 to 12 cm on a nearby island, and the winter of 1963–64 was severe. The island's carrying capacity is estimated at about 1,670. Read: https://en.wikipedia.org/wiki/St._Matthew_Island
- **Lions fenced on small land** (South Africa, reserves under 1,000 km²): on average 6 lions were released per reserve, most often 4. Managers first removed "excess" lions 2 to 5 years after release. Removals averaged 2.4 lions a reserve a year, 12.6% of the population; Pilanesberg removed 7.4 a year. Growth was fastest just after release. As demand for translocated lions fell, removal shifted to euthanasia and hunting. Lionesses first bred at 39.6 months on average. Read: Miller & Funston 2014, https://repository.up.ac.za/bitstream/2263/49250/1/Miller_Rapid_2014.pdf. The guidelines for these reserves prefer contraception to removal. Snippet: https://journals.co.za/doi/pdf/10.10520/EJC143727
- **The predator to prey ratio.** About 90 kg of one carnivore species is supported by each 10,000 kg of prey, at any body size; the fit is 89.1 × (body mass)^−1.05 animals per 10,000 kg (Carbone & Gittleman 2002). Snippet: https://pubmed.ncbi.nlm.nih.gov/11910114/. For a 100 kg predator that is about 0.7 animals per 10,000 kg of prey (computed here).
- **What a predator eats.** A lion kills about 15 prey a year in Kruger (Owen-Smith 2008). A free-roaming lioness's year equals 82 impala or 18 blue wildebeest. Males eat 6.5 to 7.5 kg a day and lionesses 3.8 to 5 kg. Snippet: https://besjournals.onlinelibrary.wiley.com/doi/10.1111/j.1365-2656.2007.01314.x and https://www.researchgate.net/publication/372222037

Stocking

- A large stock unit is a 450 kg animal. Good bushveld carries one for about every 12 ha, good grassland one for every 5 to 6 ha, and arid land one for about every 30 ha. Browsers are kept under 20% of capacity, and some ranchers stock at 70% to 80% of the calculated rate. One method checks four limits (grazing, browsing, roaming space, feeding space) and lets the tightest set the number. Snippet: https://ekboer.co.za/blog/carrying-capacity-lsu-per-hectare/, https://science.uct.ac.za/sites/default/files/content_migration/science_uct_ac_za/841/files/Olli_Hyvarinen_2018_Thesis_final.pdf and https://wildlifeeconomy.info/sites/default/files/2017-SustainableUseOnPrivateGameRanching.pdf
- Hunts take few animals: a median of 0.017 animals per hectare a year on 74 properties, 7.8% of the biomass. Round 4 (Snippet): https://api.mountainscholar.org/server/api/core/bitstreams/6338478f-05c5-4258-b819-f17b20c87def/content

What each use earns

- **Per guest.** An international hunter's trip to South Africa comes to about US$32,663. Snippet: https://connectsci.au/wr/article/52/6/WR24192/200738/Assessing-the-contributions-of-hunting-tourism-to. One outfitter charges US$500 a hunter a day plus a fee per animal, from $600 for an impala to $3,650 for a kudu; "Wounded animals not recovered are paid for in full." Round 4: https://nhorosafaris.com/hunting-packages
- **Per hectare.** Eastern Cape ecotourism lodges "produce almost 2000 rand (£180) per hectare". On private reserves, ecotourism earned "more than 15 times the income of livestock or game rearing or overseas hunting" (a 2004 study). Trophy hunting was "less than one percent of tourism revenue in eight African countries". Read: https://en.wikipedia.org/wiki/Trophy_hunting. Hunting land yields under $2 a hectare. Snippet: https://www.politifact.com/factchecks/2014/jul/11/kendall-jones/texas-teen-hunter-kendall-jones-without-hunting-no
- **Few hunters, most of the money.** The Selous had about 6,000 visitors in 2003, "600 being hunters". Hunting gave US$2.6 million of the US$2.8 million the reserve kept, though the reserve kept only 50% of hunting money against 100% of photo-tourism money. Read: the UNEP-WCMC sheet above.
- **Game meat.** Nairobi's Carnivore restaurant served giraffe, wildebeest, ostrich and crocodile "raised on Hopcraft Ranch" until Kenya banned game meat in 2004, and now serves farmed ostrich and crocodile. "The meat is skewered on Maasai swords, cooked on coals". Read: https://en.wikipedia.org/wiki/Carnivore_Restaurant. Namibia's conservancies gave residents 326,295 kg of game meat in 2021, valued at N$9.27 million: about N$28 a kilo (computed here). Snippet: https://nacso.org.na/wp-content/uploads/2025/06/The-State-of-Community-Conservation-Report-2021-book-2.pdf

Drive-through and vehicle-only

- Longleat (1966) held fifty lions on some 100 acres behind two layers of fencing; 188,500 cars came in its first year, and the traffic jammed nearby villages. Knowsley sends drivers who fear for their cars past its baboons on a bypass. Lion Country Safari allows "no convertibles or soft top covers". Round 4: the Arcadia article above, https://en.wikipedia.org/wiki/Knowsley_Safari_Park and the Lion Country page above.

Islands, airstrips and leases

- **Tetiaroa**, French Polynesia: an atoll of 6 km² in 12 islets, 53 km north of Tahiti, with "no reef opening, making access by boat nearly impossible". Brando's first village in 1970 was "an airstrip to arrive without breaching the reef, 12 simple bungalows"; the runway is 775 m. The islets are "under a 99-year lease". The Brando resort opened in July 2014, and a rat-eradication project began in 2022. Read: https://en.wikipedia.org/wiki/Tetiaroa
- **North Island**, Seychelles: 2.01 km², bought in 1997 for US$5 million, with a resort of 11 villas from 2003. An earlier owner removed pigs, rats, cats, mynahs, cows and invasive plants and brought back giant tortoises and native trees. Read: https://en.wikipedia.org/wiki/North_Island,_Seychelles
- **Maldives**: a resort island's built-up area was capped at 30% of its land, overwater villas included, and the cap was raised to 50% in 2023. Leases now run 99 years; "when tourism first started, islands were leased only for five years." Read: https://atolltimes.mv/post/feature/2931. The 99 years are a 50-year term plus a 49-year extension that costs US$10 million. Snippet: https://www.mmlawassociates.com/insights/resort-leases-maldives-tourism-act/
- **Tuvalu**: under the Native Lands Act, a non-native may not acquire native land by sale, gift, lease or otherwise, except through the Crown, an island council (Kaupule) or a registered co-operative. A lease longer than 99 years or larger than 10 acres needs the Minister's approval. Most land is owned jointly by families. Snippet: https://tuvalu-legislation.tv/cms/images/LEGISLATION/PRINCIPAL/1956/1956-0005/1956-0005_2.pdf

## Ten warnings, most important first

1. **The textbook herd step cannot be played.** In theory it cycles without damping. Taken a month at a time it spirals out to extinction, and more plants make it worse. Every steady form found has a brake on each side: plants that cap the prey, and predators that die when they do not eat. Run any step with whole animals for two years of months before tuning its numbers.
2. **A zone's prey has a yield ceiling, and a pack above it empties the zone slowly.** Here the ceiling was b·K/4 births a month, and the largest steady pack b·K/(4n). A pack held two above it shrank the herd by a mild-looking 3 or 4 a month for half a year, then faster. Below a lower threshold the herd falls even with the pack held.
3. **A count with an arrow warns late.** Eaten against born turns the month the trouble starts, and the count turns months later. Civilization V's red countdown in turns is the readable form found. A warning that looks like good news is missed, and a meter that disagrees with the world is ignored (SimCity 2013, Banished's deer).
4. **Take the surplus above a cap; a fixed quota kills.** Taking a fixed number each month ended a small pack in two months. A cap held it and paid out a steady surplus. Real hunts take few animals (0.017 a hectare a year), and small fenced lion reserves still had to remove an eighth of their lions each year.
5. **Each use must be best somewhere, and none may cost nothing where it stands.** The Selous puts photography on the rich north bank and hunting on the rest. Botswana's one-use ban left land nobody could use. Cities: Skylines' offices took the map because their costs fell elsewhere. Ecotourism earns most per hectare and costs most; hunting earns from few guests on poorer land.
6. **Space and cover decide between a crash and a floor.** One number, the prey out of reach, turned a crash into a low floor. Islands show both ends: St. Matthew's reindeer, with no predator, ate their lichen and fell from 6,000 to 42; Isle Royale's wolves rose to 50 and fell to 14 in two years.
7. **Breeding on a clock, or one animal at a time, drives players away.** ARK's alarms and Jurassic World Evolution 3's contraceptives one male at a time made players quit. Caps on space and headcount are what players lean on.
8. **A move keeps what the player can see travel, and is judged by what it leaves behind.** Money left behind drew "horribly flawed", and value poured through whatever did travel (Jurassic World Evolution's fossils). Earlier work that stops mattering drew the hardest criticism (Spore). A move taken too early bankrupts (Game Dev Tycoon), and players like to choose the moment.
9. **Land prices must move for reasons on the screen.** A price that rises with each purchase (Civilization V's 5 gold a tile) and falls with distance (bid rent) is known and readable. Prices that move for hidden reasons draw "Why does the cost change?". The last pieces hold out (Macy's corner), and sellers who know the buyer raise their price (Disney's dummy companies).
10. **An escalating request must change in kind.** A template with new names becomes "rat-killing errands" (Skyrim), and a bonus that multiplies a number is a checklist (Moira's 600 rads). What escalates in real hunting is named and relative: the Big Five, a ladder from Copper to Diamond, a friend's bigger kudu.
