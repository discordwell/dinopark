# Short builders: what a 20 to 40 minute dinosaur park can take from them

The web tools worked: 12 pages fetched, plus searches. Tags: **[read]** I fetched the page today; **[search]** from a search-result summary today, page not opened; **[memory]** from what I already knew, unchecked.

## Findings

1. **Islanders: the score is the reason to place.** A building gains points from compatible neighbours and loses them to incompatible ones inside a radius drawn as a sphere. The gain is previewed before the click, so players slide a building around to find its best spot. A placed building cannot be moved. Points refill your stock; at each threshold you choose one of two themed packs; a full gauge opens a new island. The run ends when you run out of buildings or space. Reviewers called placement without consequence "pointless", and several found restarting from earlier islands after a loss stressful enough that one quit. [read] https://en.wikipedia.org/wiki/Islanders_(video_game)

2. **Dorfromantik: goals pinned to the map.** Quests were added "to give this building mechanic a purpose", then moved onto the board as "demands" (a deer wants a forest of N trees). Counting quests won because they were the most "intuitive and easy-to-communicate". Challenges unlock biomes, tiles and skins. [read] https://www.gamedeveloper.com/disciplines/sparking-joy-through-tile-placement-in-idyllic-village-builder-i-dorfromantik-i-
   The stack is finite; quests and perfect placements add tiles; "it can get a touch tense as the tile count dips into single digits". Rounds last "around 30 to 40 minutes". Timers were removed on purpose. [read] https://www.digitaltrends.com/gaming/dorfromantik-interview/

3. **Mini Metro and Mini Motorways: one way to lose, one choice a week.** Normal mode ends when a station stays overcrowded too long. [read] https://en.wikipedia.org/wiki/Mini_Metro_(video_game) Each week brings a locomotive and a choice between two resources; alpha 9 replaced a choice of three fixed upgrades with two semi-random ones. [search] https://dinopoloclub.com/2014/04/21/mini-metro-alpha9/ The developers describe "seemingly-simple systems that are complex in unintuitive ways", cut free-hand drawing for tile roads, and give each map several camera starts "so replaying a map feels like a new challenge every time". [read] https://gamedeveloper.com/audio/-i-mini-motorways-i-and-the-delicate-art-of-marrying-complexity-and-minimalism Runs last 10 to 30 minutes. [memory]

4. **Against the Storm: two bars and an early exit.** Fill Reputation before the Queen's Impatience fills; reputation gains push impatience back. [read] https://en.wikipedia.org/wiki/Against_the_Storm_(video_game) The designer: the Queen is "merely two bars: blue for doing well and red for doing poorly", and naming the red one after her hid its "crude nature". Runs end before "the sweet taste of steamrolling" turns to boredom, and short runs "encourage players to make risky decisions". Runs last about two hours. [read] https://www.gamedeveloper.com/road-to-igf-2023/how-against-the-storm-managed-to-mix-city-building-and-roguelite-play New buildings come as a choice of two or three blueprints. [search, PC Gamer review] Players report that the "optimal behaviour is only opening dangerous glades". [search] https://steamcommunity.com/app/1336490/discussions/0/3946902677727091217

5. **Terra Nil: a stage checklist whose last step undoes the build.** Clean the land, grow biomes, then recycle every building into an airship and leave. Rock Paper Shotgun called the puzzle parts "an unavoidable punishment" and said "chasing numbers" spoils the later stages. [read] https://en.wikipedia.org/wiki/Terra_Nil

6. **Townscaper: no goal, by design.** "More of a toy than a game", with "no goal, no real gameplay". [search] https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making

7. **Timberborn: the threat is a clock you can see, and it starts small.** The first drought lasts one day on easy and two to three on normal; on hard, droughts lengthen over 15 cycles. [search] https://timberborn.org/articles/timberborn-beginners-guide

8. **Kingdoms and Castles:** players report the first raid around year 30, and threats can be set to none, occasional or frequent. [search] https://steamcommunity.com/app/569480/discussions/0/1471967529573138633 **Pocket City:** each new level unlocks buildings, and small citizen requests always give a next step. [memory]

## What this means for Dinopark

1. **Every placeable thing shows its signed score before the click.** Hovering a pen, viewing point or stall draws its radius and marks each neighbour green or red with a number. Same-period animals +; a viewing point facing a pen +; a stall in sight of a carnivore +; a feed shed in view of guests −. The total is the change in park value. Nothing that scores zero can be placed. (Islanders)

2. **Keeper access is the logistics puzzle.** A pen earns nothing until a service road links its keeper gate to a feed shed within 12 cells. A service road crosses a guest walk only at a paid crossing that costs appeal. Fitting two networks around the pens is the owner's Rollercoaster Tycoon and Pharaoh block puzzle, and at night the service roads are the keeper routes. (the owner's note; Dorfromantik's counting rule)

3. **Two bars are always on screen.** Park Value fills toward the next round's number. Board Confidence falls a fixed amount each operating day and drops with each breakout or injured guest; reaching a round refills part of it. Empty means the board sells the park and you replay that round. (Against the Storm)

4. **Each funding round is a draft of one pack from two.** For example, "Cretaceous Hall: tyrannosaur, triceratops, glass tunnel" against "Jurassic Shallows: diplodocus, stegosaurus, feeding deck". A pack adds animals, one building and one regulation, so mechanics arrive a round at a time, as in Pharaoh. Nobody gets every pack, so no two parks, and no two nights, match. (Islanders, Mini Metro, Against the Storm)

5. **One to three investor orders are pinned to the map at all times.** Each is a count, a place and a deadline: "3 Cretaceous animals within 10 cells of the north deck by day 6". On time pays value and confidence; late costs confidence. The objective at any moment is the top order. (Dorfromantik)

6. **Regulations are pass-or-fail gates whose wording can be gamed.** Each pack names a rule checked before the next round opens: "a staffed station within 60 m of every public walk"; "three anti-dinosaur weapons per large predator, in certified armories", certification paid per station. Coverage is drawn as cells. One armory with edge stations is legal, cheap and scores well, and the night reads the same data: the weapons are where the player stored them.

7. **A run is 25 to 35 minutes over four rounds, and the night starts mid-plan.** The attack fires in the last round, on the first day after the player drafts a pack and before they have placed most of it. Each day every predator pen is covered by a station pushes it back a day, never past the IPO bell, so good security makes the animals wait. (the owner's notes; Dorfromantik)

8. **Every round is a checkpoint, and the night can start from any of them.** The park is saved at each round's start; a failed round replays from there, never from the seed. A test menu lists saved parks and three prebuilt ones (safe, average, reckless), each with "start the attack now". (Islanders' restart complaint; Mini Motorways' camera starts; the owner's request of 2026-12-17)

## Traps

1. **Placement that changes nothing.** Townscaper chose it; reviewers called Islanders "pointless" for it. It is the owner's "pile of stuff". Anything that does not score (decoration, paint, names) is free and never takes a build action from something that does.

2. **A last stage that is a chore.** Terra Nil's tear-down read as "an unavoidable punishment". Dinopark's last round must be its busiest building, not the wait the owner describes ("Now you just wait for an hour until the timer hits"), because the attack has to catch the player mid-plan.

3. **A risk that always pays.** Against the Storm players call the dangerous glade always right, so it stopped being a choice. Dinopark's fifth stranger found the reverse: a diplodocus was worth a raptor at a tenth of the risk. Price each predator so it beats the safe animal only in a park with the security to hold it.
