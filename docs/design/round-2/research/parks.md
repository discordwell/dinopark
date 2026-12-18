# Park and zoo management games: research for the builder core

Web tools worked. **[read]**: source read today; **[search]**: quoted in a search result today, page not opened; **[memory]**: not checked today.

## Findings

**RollerCoaster Tycoon 1 and 2**
- Each scenario has one goal with a deadline, e.g. "750 guests and park rating 600 by October, year 2"; finishing one unlocks the next. RCT3 split each goal into three tiers. [search] https://www.giantbomb.com/games/3030-2236/
- Why paths hurt: guests choose at every junction, looking only a few junctions ahead. Dead ends and paths that nearly touch strand them. Grids beat tree layouts, and map kiosks "will not prevent guests from getting lost because of a poorly laid out path system". [search] https://rct.fandom.com/wiki/Paths (it refused my fetch), https://forums.rctgo.com/printthread.php?tid=25566
- Praised: the coaster builder is the game. Hated: lost guests, litter chores. [memory]

**Theme Park (1994)**
- Rides are free; shops make the money; stock is ordered ahead of a delivery delay. Critics: "chock full of mechanics and features which go nowhere". [search] https://whatculture.com/gaming/forgotten-gems-of-gaming-theme-park

**Parkitect**
- Staff-only paths, staff rooms and depots lower the scenery rating where guests can see them. The Kickstarter's "Maintaining the Illusion" gave scenery "a real management purpose, namely hiding the backstage areas of the park from the guests view." [read] https://www.gamingonlinux.com/2017/10/making-your-park-look-pretty-in-parkitect-is-going-to-get-important
- Goods: a Deliveries building sends crates by tube to depots, and haulers carry them the last stretch to each shop. Trash goes back the same way. The developer admits no real park works this way: "it should be fun and makes sense for gameplay reasons". [read] http://www.texelraptor.com/blog/devlog-update-110
- Staff paths may cross over or under guest paths. [search] https://steamcommunity.com/sharedfiles/filedetails/?id=2692859803
- The path tool is a grid you drag, and people praise it. [memory]

**Planet Zoo and Planet Coaster**
- Kotaku: "a never-ending stream of tedious busywork", and escapes are "just another administrative checklist item". Habitat building is "the game's central gameplay hook". [read] https://kotaku.com/planet-zoo-has-cute-animals-but-the-management-sucks-1839590839
- Freeform paths are "often criticized as the game's most frustrating aspect": short segments, unmanageable curves, paths that fail to connect. [search] https://tvtropes.org/pmwiki/pmwiki.php/YMMV/PlanetCoaster
- A keeper hut serves only the habitats near it, along staff paths, and guests dislike seeing staff buildings. [memory]

**Zoo Tycoon (2001)**
- An exhibit's suitability comes from terrain, foliage, rocks, shelter, toys and keepers. Guests need to see happy animals, but big trees block the view, so foliage goes at the edges. [search] https://en.wikipedia.org/wiki/Zoo_Tycoon_(2001_video_game), https://www.gamespot.com/reviews/zoo-tycoon-review/1900-2820000/
- Fences decay; keepers enter through an exhibit gate. [memory]

**Jurassic Park: Operation Genesis**
- The goal is a five-star park, "popular and safe". Large carnivores need high-security fences and "are prone to rampaging when stressed". It has 10 missions, and finishing them unlocks a sandbox island. Critics: "too easy for veterans". [read] https://en.wikipedia.org/wiki/Jurassic_Park:_Operation_Genesis

**Jurassic World Evolution 1 and 2**
- Critics agree the setting is right and the play is "shallow and repetitive". Destructoid calls the sim mechanics "extremely shallow" and says the chaos is the best part. Content is gated behind contracts. [search] https://opencritic.com/game/6158/view
- Paths only connect things: guests use the amenities in a building's radius and never get lost. A breakout is a helicopter dart chore. [memory]
- JWE2 Challenge mode is a plot of land and a score to reach, "rarely punishing". [search] https://www.nme.com/reviews/jurassic-park-world-evolution-2-review-3092061

**DinoPark Tycoon (1993)**
- You start with a $5,000 loan. Cheap land is far from the city, and each species prefers a climate. You pay for fencing, feed, wages, tax and interest. Escapes happen and a T. rex eats the other dinosaurs. The manual never says what good play is. [read] https://atarimagazines.com/compute/issue162/90_DinoPark_Tycoon.php (The review does not mention the owner's parking lot.)

**Two Point Hospital**
- Each hospital has one-, two- and three-star objectives, and one star unlocks the next. Each level brings new illnesses, weather or disasters. Complaint: repetitive building. [search] https://www.pcgamesn.com/two-point-hospital/two-point-hospital-review.
- No path tool. A corridor is whatever floor is left, and people walk anywhere. [memory]

**Paths, summed up.** They hurt for four reasons:
1. A myopic guest rule the player cannot see judges the layout (RCT).
2. One path does every job at once: guests, queues, staff, goods, trash.
3. Freeform segments are fiddly (Planet Coaster, Planet Zoo).
4. A path earns nothing itself.

Paths felt pleasant where:
- they are grid tiles you drag and they join themselves (Parkitect, RCT);
- staff traffic has its own hidden network (Parkitect);
- paths only connect things (JWE);
- there are no paths at all (Two Point).

## What this means for Dinopark

1. **A goal on screen at all times.** Each funding round is a scenario with one target, such as visitors per day or park value, and a deadline in days. Two optional stars sit beside it, and they pay money. Target, progress and days left never leave the screen.
2. **Two networks in two colours.** Guests use a paved walk and keepers use a dirt keeper track. Every pen has a viewing point on the walk and a back gate on the track, and the gate must connect to a feed shed. An unfed pen gains stress daily, and its card says why ("no keeper track"). Track or a shed that guests can see, within N tiles with no screen, costs appeal. At night those tracks are the keeper tunnels and back ways.
3. **Guests never get lost, and a walk is scored by what it passes.** Guests take the shortest route that visits every viewing point. The walk is laid in grid tiles by dragging and joins itself. A live overlay marks any "dull stretch" of more than K tiles with nothing to see or buy, and each one cuts appeal. The puzzle is fitting every pen and stall along one good walk.
4. **Habitat against view.** Each pen has a suitability bar, built from ground, cover, water and herd size. Each pen also has a view score: how much of the animal shows from its viewing points. Cover raises suitability and blocks the view, so it belongs at the back. Low suitability raises the chance of a breakout. At night every pen's back half is dark.
5. **Theme zones by adjacency.** Each species carries a period tag and a size tag. Three or more pens that share a tag and whose viewing points lie within N walk tiles of each other form a named zone, such as "Cretaceous Giants", which multiplies their appeal. A pen that borders two zones counts for both. Holding a pen shows outlines of the zones it would join.
6. **One new rule per round.** Seed: pens and the walk. Series A: the keeper track and feed. Series B: themes. Pre-IPO: the regulation. Each round's card names its one new rule, and its target cannot be reached without that rule.
7. **The regulation is a coverage overlay and an inspection day.** It is one rule with numbers in it: every walk tile within 6 tiles of a manned station, and 3 heavy rifles per large carnivore held at certified armouries. While you hold a station, the tiles it leaves uncovered show red. An inspector comes on a named day and fines each breach. The cheap way to pass is one armoury and stations at the park's edges, and the night is played on whatever layout you chose.

## Traps

1. **Hidden guest pathing that punishes a layout the player cannot read** (RCT), patched with band-aids like map kiosks. Show a bad layout's flaw while the player builds.
2. **Upkeep through menus** (Planet Zoo's sick bears, Theme Park's "mechanics that go nowhere"). Staff assign themselves. The player decides where things go, never which animal to click today.
3. **A loop that never fails and a choice with no cost** (JWE "rarely punishing", JPOG "too easy", Dinopark's own "safe pick is free"). Every round's target must be missable, and the safe animal must cost appeal.
