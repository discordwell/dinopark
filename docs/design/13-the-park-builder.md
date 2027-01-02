# 13. The park builder, 2026-12-27

What was decided after the owner's direction of 2026-12-27 (`../owner-notes.md`; rulings R440 to R451). **(his)** marks his words. Everything else is the coordinating session's and can be changed; the numbers are to start from. Three designs were made side by side from seven surveys of what is there; this takes what they agree on and settles the rest.

It replaces what 07 (the island), 09 and 11 say about areas, days and the page.

## The one rule

**What stands there at night is ideally one of three things: the land comes with it, he built it, or the escape has left it there** (his, 2026-12-28, R452; it was stricter at first). So whatever the night needs has an ordinary use by day, and by day nothing says that there is another. A thing that is none of the three may stand where the level is better for it; it is the exception. Nothing he built is left out, but for what an animal has done to it.

## The page

At rest one bar at the foot, 44 px, about 6 % of the picture (it was 22 to 39 %):
- left: land, animals, paths and houses, rides, garden, evenings;
- middle: one line of news, mostly empty; the inbox with its count;
- right: money and guests with an arrow each, the rating, the shield, `June, year 2`, pause and three speeds, the menu.

A sign opens one tray of tiles. A click on a thing opens one window beside it. Never more than 30 %. Letters and offers wait in the inbox for at least two months. Nothing slows the clock, covers the park or moves the view, but for an animal about to try its fence (its sign over the pen shakes, in amber, first speed) and one that is out (in red, and then the control screen).

After five people who had never seen it (2026-12-29):

- **Whatever is drawn on his land answers a click**: what the pointer is over in the picture, not the ground behind it (`underPointer.ts`). A house that came with its zone has a window with its name, a line and the way to its business. A click on the zone next door makes that one the one in view and opens the thing; the map stays.
- **A tray holds the same in every zone** (`areasUi.ts` `tabsOf`). What cannot stand here says so on its tile and leads to the zone that has the house for it, or to the land with that kind picked.
- **The viewing tower is a building** with a tile: in the hand it rings every platform he has and says how many of three kinds are seen there.
- **A piece of the garden** is taken up by a click, also in a pen, and pulled along while the Garden's tray is open. All of them stay in the hand until Escape.

After five more (2026-12-29):

- **The map stays where he has it.** The whole island stands beside the place of the land's card from the first, so that turning to the land moves nothing. The zoo's view follows his land and not what he builds. At the window's edge it moves (in the zoo alone) once the pointer has rested there for a third of a second, on the map and not on a bar, a tray or a window. What leads to a place (`leadsTo`) moves the map only where that is not in sight.
- **"Best place"** has one rule in every tray and card (2026-12-31; of two labels alike one had led there, the other had built at once for $9.0M). Where the place is in sight, "Build here" with its price stands over it and on the button, and the first press builds. Where it is not, the button says "Best place", and the press brings it into view with the thing set down on it; "Build here", or a click on it, pays. A click elsewhere takes it up again and costs nothing (`onPlace`, `bestNow`).
- **Gold squares** are all that are wanted, counted, and the same ones till they are filled (`goldRows.ts`).
- **What he would lose is said before he pays**: a station whose path runs over the riding trail says so, and a place without that is taken first.
- **No hint lies over a window**, and red is for a no only.
- **A new pair is a button.** A free place for one is "New pair", an animal without a mate has "Find a mate": both open the list of who would breed, those that take the least doing first, then the more valuable kind, and a click takes the one that moves into the hand, with the place by its mate marked (`newPairs.ts`, `pairsUi.ts`).
- **"Move to another zone" takes the animal into the hand at once**, near by or over the whole island, where the zones that take it are lit and named (`carry.ts`, `takers.ts`). Only Escape or the right button puts it into a crate.
- **A sale is one question.** The second click counts however soon it comes, for one animal; a herd, a hotel and a ride want half a second (`twice.ts`).

Zoom stays (his): from the whole island to one bench. Near by one sees people do things and hears them talk; from far the names are on the pointer.

**From high up the island is another drawing** (2026-12-31; twelve fresh lookers: of the near view made small none counted the zones rightly, of this one all six). Each zone is a plate in the colour of what it is for, with one thing in it that says so from the farthest (the egg, the barn, the net, the runway's tower); its animals stand in their pens several times too large, its houses are a few blocks, its guests small figures on pale walks; the keepers' lanes, lamps and benches are gone. The land nobody owns lies pale under it. Everything is where it is near by. It comes between 320 and 420 m of half the view's height, and at rest it is there or it is not. Who is out or about to go has a ring round its pen and its zone an edge in the sign's colour. What goes down on the ground is set down in the near drawing. (`src/game/areas/fromHigh.ts`, `src/assets/looks/brochure/areas/high/`.)

## Time

- One month is what was a day: 1,080 ticks, 108, 36 or 18 seconds. The page says `June, year 2` and nothing smaller (his). The date runs on from the zoo to the island.
- Guests come and go at one steady rate. Money flows with every tick; the money window shows the months. Goals count the last 1,080 ticks. The first of a month brings nothing.
- It is always day. An evening is a thing he calls (lamps, rockets, animals that go round, a last ride): the light falls for the last third of that month.
- Eggs one month, growing up three, requests three to sixteen. Whatever was a chance at each half hour of an open day is scaled to the whole month (14/30).

## The land

- The island is 12 by 8 squares of 240 m (10 by 10 cells); some 69 are for sale, the rest is sea, lake, the town and the landing, which is given. A square shows its ground before he buys it.
- He drags over squares that touch, sees the price and which kinds they are large enough for, picks a kind, gives a name. Any kind as often as he likes (his). At most six squares inside a block of three by two; three by three later. He can add squares, sell an empty one for half.
- Price by distance from the town: $5M a square at seven or more, $8M at five, $13M at three, $22M at two, $40M beside it, and 10 % more for each he has bought. The town stays $604M. (Until 2026-12-28: 3, 5, 9, 16, 30 and 2 %; whoever plays sensibly had fourteen zones by day 20. Now his eighth comes about month 20, as his eighth area did, and his fourteenth about month 44; measured by home/months.)

| Kind | Least | House | What goes in | The room below |
|---|---|---|---|---|
| Zoo | 2 | keepers' house, $6M | up to 8 pens, towers | by its land and by the animals over it |
| Stables | 2 | barn, $14M | a riding loop | tack room |
| Safari | 3 | lodge, $20M | one open range, to drive or to hunt | gun room, larder |
| Cliffs | 3, one of rock | net house, $18M | masts, net, lookouts | net loft |
| Breeding | 2, 3 or 6 | incubator hall, $16M | nest houses | incubators, one beside the terminal (his) |
| Resort | 1 | hotel, $12M | beds, pools, views | none: no animals, no sensor |

Paths, rides, gardens and guard posts go into any of them.

- **Breeding needs room (his).** Two squares: gallimimus, velociraptor, dilophosaurus. Three: stegosaurus and triceratops as well. Six: diplodocus and tyrannosaur. Nests stand in breeding zones only.
- **Variety (his).** A kind of animal draws in full in the first zone that shows it, then 0.7, 0.5, 0.35. A breed of his own with a name counts as a kind. The adviser says once: "Visitors want variety." Twenty zoos are allowed, and pay for whoever breeds.
- **The first zoo** is four squares on the mainland, with two more to buy (his two plots). There the keepers' lanes are the puzzle, as now.
- **On the island** a zone with animals has one keepers' house. It feeds, below ground, every pen inside its circle (330 m, eight at most), and he sees the circle and the lines when he points at it. No lanes there: the puzzle is which zones, beside which, joined how.

## A pen from every side

Home/all-round, 2026-12-30 (R460, R462):

- Keepers reach a pen over a staff path at its back, $0.1M a square, or by a tunnel, $0.3M a square. A tunnel takes up no ground: anything may stand on it, and it goes under anything but water, rock and the cliffs' gorge.
- **Guests who can walk all the way round a pen bring 30 % more.** A further side a walk merely passes brings 3 %. With a staff path behind it nobody gets round. One number for the zoo and the island: two would be a rule nobody can see or guess (the coordinating session).
- In the hand there are two plates, with price, guests and stars: all round, tunnel and walk at once, and at the back. **Both are there wherever a pen can be fed both ways**, also where nobody can walk round it: the first is the tunnel alone then (2026-12-31: "No choice between road and tunnel was offered"). The better one is taken by itself, the first where it has paid within 24 months and he can pay it; a press on the other is for the thing he holds. The plain one had lain in the hand first for a day (327), and the one he chose last after that; both are gone. A pen that stands has one offer in its window.
- **A press on a staff path that lies** says whom it feeds and offers "Tunnel" for all of it, from the yard to each gate it leads to over that square, at one price, and one Undo takes it back (`laneDug`). Where somebody would go hungry for it nothing is offered.
- **A walk says how far it goes**: "Walk all round" where nothing is in its way, else "Walk on 3 sides", before he pays and after it (`roundSides`). What it brings is the same.
- **He lays both himself, too** (the owner, 2026-12-30: "you should be able to build a path over a tunnel"; "an option to place tunnels automatically"). A way that something needs lays itself: a pen's as it is set down, and a yard digs to every animal served from below that goes hungry within its reach. Beside that "Path" and "Tunnel" stand first on the garden's tray, in one hand: a click lays the cheapest way to where he points, a tunnel to the pen he points at; a pull goes on square by square and back again. "Remove" takes up for half, and says before whom it would leave unfed. What he laid stays when a pen beside it goes. By the hint he knows, before the last square, that the way round a pen closes and what that brings.
- **Nobody pays for a way that feeds nobody** (jobs-4, 2026-12-30: a staff path of $1M to $3M to a pen out of the keepers' reach). A way that would not feed the animal is not offered; where none would, the pen stands with its door and nothing led to it, and the first yard near enough digs to it. What the line on a hungry animal's card says is what a press on it does, for that animal: wherever a tunnel feeds it that is laid at the one press, for the price that stands in the line; else a yard comes into the hand, with the gold where it does. Counted by `tools/areas/fed.ts`: fed every time.
- **What is in use stays** (2026-12-30: a walk round one animal, and another in the same zone went hungry). A way goes when nothing hangs on it, but not the squares somebody is fed over, nor the walk that closes the way round a pen, whoever they were laid for; and the old way to a gate stays as a walk when land is bought beside it. "Walk all round" is offered where the animal is fed after it and no guest is lost: it can cost some, for it crosses the riding trail or takes the wood, the hedge or the bench it goes over. Counted by `tools/areas/rounds.ts`.
- `TUNNELS.offered` (`src/core/data/frontBack.ts`) is off until tunnels have the look he asked for (R465). Off, no player has one, and the garden's tray has the roof that hides staff paths; on, the roof goes. `?tunnels=1` offers them before that.
- Asked by machine: `tools/areas/advice.ts --tunnels`, no best place that another would beat; and laid, taken up, built and sold at random, every square leads home (`src/core/frontback/byHand.test.ts`).
- **What it does to the first year, 2026-12-30.** 72 zoos and 32 islands of scripted players who take whatever pays, game by game against 311 (`tools/play/firstYear.ts`, `tools/play/allRound.ts`). Whoever changes the goals, the prices or the 30 % asks again.

| | zoo | island |
|---|---|---|
| the walk all round has paid, middle pen | 13.7 months | 19.3 months |
| paid within 24 months | 67 % | 61 % |
| first year with tunnels | 26 % richer | 31 % richer |
| first year without them | 4 % richer | the same |
| 100, 440 and 1,040 guests in month | 2.0, 3.0, 5.4 (311: 2.0, 3.0, 6.1) | |
| on the island before the year is out | 13 of 72 (311: 1) | |

- Taken as it is, nothing is balanced out for it (the coordinating session, 2026-12-30, of 22 %, 24 % and 11 of 72, before a yard dug to whoever went hungry): these players take every tunnel that pays, and a new player is far slower than they are.

## Known before the click, and nothing lost

Built 2026-12-31, after seven newcomers on version 333. Asked by machine: `tools/areas/knownBefore.ts`.

- **What goes for it is named before it**: a new trail over an old one says so from its first square, and that the old one's squares are free, which is why its price falls. Its crossings say what they cost in riders, and the squares are red, on the ground too with its card open.
- **What a price includes**: a house's hint says how much of it is for its paths and tunnels, as a coaster's does.
- **By the month** a house says what it costs, and what the month comes to in all where that is another sum. The first is the number on its card.
- **One press, one Undo**, whatever it buys: "Fence all", the tunnels that clear a view, a staff path put underground (`with`, `pressOf`).
- **His hand waits.** What else takes the page empties nothing: an alarm, or the Threat window that its line opens. Neither is drawn over, and no press is its own; then he has it again as it was, half laid or not. A pull that an alarm broke into goes on with the button up, and ends with his next press.
- **The line does what it says whatever he holds.** The first press beside the window, or Escape, shuts the window and nothing else.
- **What he sold is said at once**, to whom and for how much, before whatever else was being said, the amber line of one at its fence among it: that comes back when he has had time to read it, and the sign over the pen stands all the while (`answers`, `waits`).
- **What goes for the walk round a pen** stands on its button: "Removes your flowers."

## The alarm

Built 2026-12-31 (R440, R450), after two people who had seen nothing but this part: both got their animals back, and neither could say what it had cost, why it had happened, or how to do better. **Before, during and after an alarm he can know who, why, what he can do, how soon, and what came of it**, each where he looks. Asked by machine: `tools/areas/alarm.ts`.

- **One number of seconds**, by day, before the click and after it (`src/core/control/ahead.ts`, `soon.ts`): the seconds until they can fire at the animal if he sends them now. It is no estimate. The escape is played on by its own rules, on a copy, with nobody giving another order; what the next alarm is played by is known beforehand, so the day says the same. It had been the road to where the animal stood: of 83 hunters it was within two seconds of the truth for one in ten.
- **It grows only by what he orders** (CLEAR turns a hunter to somebody else), and then the card says why for some seconds: "Jack moves away: +6 s". Of a team that waits it grows as the animal goes on: "Jack moves away". Once they have had it in reach there is no number, but what they do: "firing at Jack", "following Jack".
- **A team that is picked shows where the next click sends it** (2026-12-31: five of seven had to guess it): dashes run from it to the animal, with a ring there, as long as the pointer is not on the map yet. Solid is who is on his way.
- **The guards drive to where they will meet it**, and on after one that walks away from them: with CLEAR working it no longer stands over somebody till they come.
- **One that runs may be out of reach for good**: of 39, 14 are gone before any truck is there. By day "guards cannot reach it", on the card "too late": he shuts a gate, or sends them to where it is going.
- **From the zone next door the truck comes over his path** where that is sooner than by the halt (`roadFor`, `Case.enters`).
- **A station never makes guards slower.** The truck that comes without one always comes: the command center's, or by road the nearest zone's that has men (`roadFor`), the lab's in the zoo. Each station adds one.
- **A station in the hand** has over each pen it changes "27 → 14 s", and the most of it as the hint's first line. Over a pen the road of the truck that is first there is drawn. "Best place" saves the most seconds over the zone's animals: those the Threat window names count three times, the one that goes next eight times, and it is the one the hint speaks of.
- **Going for its fence is amber, out is red**, on the line, over the pen, and each with the reason: "Archie breaks out in 12 s: storm." (to the tick; "any time now" while it waits for people to come), "Archie is out: storm. Click here: guards in 15 s." (they wait for his click). A press on the line, the shield or the animal brings the control screen at once; else it comes as before. The great night begins with the same red line, and a press hurries nothing there: that it is another one nobody is to notice.
- **One wording a reason** (`CAUSE_IS`), before and after: storm, hungry, near a coaster, near a gondola, only a wire fence, maneater, the first escape always comes. It is kept with the escape as it begins.
- **Closing for a storm says about what it costs** (`STORM.takes`, a month played with it and without: `tools/areas/stormCosts.ts`): in the zoo nearly half of a month's takings, in a zone of the island a quarter of its own. Before there are security stations the animal's card offers it too.
- **The closing card stands till he goes back**. It has the reason, the dead, the bill and what it is for, and what it does to the guests, for worse or for better. It is opened again from the line ("Archie is home: nobody hurt.") and from the Threat window, which keeps the last escape; an animal keeps its own on its card, wherever it moves.
- **Before the first escape nobody says that all fences hold**: it always comes.
- **CLEAR** sends away whoever is within 40 m: at once, away from the animal, till it has 240 m to run to him (80 m from a quiet one) or he is indoors: with 110 m the nearest corner was far enough, and it came after them. A beginner who clicks and clears loses a fifth of the guests he lost before (24 in 301 escapes, 113): `HUNT.runsM` = 130 instead of 45 gives the old number back. A press that comes too early counts as soon as the button is ready. It shows beside the red number how much later the animal attacks for it, and says why when it can do nothing. The keepers' cart says whom it goes to, and is nothing to press.
- **One green ring**, "7 in danger", about whom the hunter is after, or about a quiet animal: green and dashed while a press would send them away (then the button is lit, and the words under the ring are a button too), white and whole once they are on their way: "7 leaving". Near a hunter it counts who may still be had: whoever has not gone 8 m yet, or has it within 60 m. It rises again as the animal closes in or turns to others. Round a quiet one it counts all who are seen to stand by it (26 m, for it is drawn larger than it is); three within 17 m make it lose patience and keep the keepers off.

## A trouble and its way out

Built 2026-12-31, after seven newcomers who read that something was wrong, pressed what stood there, and had it as before. **Where the page names a trouble, the press beside it takes it away; nothing is offered that does not help.** Asked by machine: `tools/areas/threeRules.ts helps`, every trouble pressed, what it offers done, and the trouble counted again.

- **One shape** (`src/core/view/penReason.ts` `Way`): what a press does, its name, its price. The animal's card, the Threat window and the hotel's card all have it from there.
- **By the reason** (`src/core/view/threatRows.ts` `ENDS`), as the handbook's table "Why it got out" has it: a wire fence has an electric one, a hungry one its tunnel or its yard, one near a ride a move, the first escape a security station and no fence. Where no road leads to an animal a station is offered if one would reach it, else a move. What cannot be had yet says when it can.
- **What can be laid is laid at the press**, a tunnel as the hedges are. What needs a place comes into the hand with its best place, in the zoo too: a yard, a station (`guardSpot.ts`), a pen that is told to move (`goodSpot.ts` `moveSpot`).
- **A press on an animal's sign opens its card**, always, from far off as well.
- **The guests' window** has what he can pay now first, with its price, then what has none, then what is too dear; and the walk all round of the pen where it brings most.
- What nothing can be done about is no trouble: that a second of its kind draws fewer, or that few walk so far where no move would help, is a note at the foot of the card.

## What the page says is so, and what it offers helps

Built 2027-01-02, after four newcomers, two of them through the closing year and half a year of the island, who were misled 25 times. Most of it was one of two things: **a number beside a word that counts something else, and an offer that does not do what its line names.** Asked by machine: `tools/areas/threeRules.ts so`, which holds the page against the rules by trying, and can be asked of games that players have kept.

- **A goal's number, its stripe and its letter are one count** (`HudView.ask.counted`). Whom the letter does not count, guests of an evening, are in the number of guests alone: "238, goal 198 of 225". The card that sells an evening says so before it is paid.
- **The best first, each with its price**: in the Threat window, on the card and in the bar alike, what ends the danger, then what puts it off and for how long ("Move $4.1M", "Fence $1.0M, holds 6 months"). "Move" stands there only where there is ground that ends it, and that ground is gold in the hand (`goodSpot.ts` `moveSpot`). Nothing that helps is folded away. Of a kind that wire does not hold neither ground nor food ends it: then whatever holds him longest is first, and each says for how long (`unrest.ts` `heldWith`).
- **One threshold for a ride that drives an animal to its fence** (`coasterRead.ts` `disturbs`): no line says it of one that goes no sooner for it, and no best place lies there.
- **What is counted down comes** (`running/heldOut.ts`). Nothing is while a ride is on its test run or he sits in one; then whoever the storm had let out goes, after six seconds that are counted.
- **A wish says first what it takes**: a mate, land enough for its kind, then the lab, which adds to an egg. "Room for a mate" and "Pair them" stand only where a pair can breed then.
- **What hides a pair is marked pair by pair** (`hideFrom.ts` `freedBy`), the one that wants the fewest squares first, and never for a pair that nothing frees: that is named in its row, with the move that would.
- **What costs guests says how many**, by the same search the hand makes afterwards (`Makes.brings`). What somebody asks of an animal is offered where it stands, turned, before anything is moved for it.
- **Pens are pens and rides are rides**, and a press on a reason begins with the worst, again each month.
- **A reason is a button only where something helps**, and else it is said and no more. A gondola for a walk that is too far is tried before it is offered (`lineSpares.ts`), a hotel is told to move only while rooms are wanting and it has a quieter place, a keeper yard is named only where there is room for one.

## From zone to zone

A fence runs round each zone by itself. Where his path crosses into the next one stands an arch with its name. Over land he has not bought goes a road with buses. He can lay a gondola over anything, and a railway on the ground (his: "transport between the park areas"). On foot and by bus 85 of 100 guests go on at each step, by gondola or train 95.

The gondola, as built (home/far-line, 2026-12-29):

- No new tool: the gondola's drawing goes on over the zone's line. Its stations and pylons stand on his land in any zone; between two high pylons the cable goes up to 22 squares (`LINE.beyond`) where the ground below is not his. Over his land spans, roofs, nets and other rides are as they are for a gondola of one zone.
- It is kept once, with the island (`Isle.far`, posts by zone and cell); every zone it touches sees the part over it, by its own squares (`site.farLines`, derived and never saved). One frame a zone stays true everywhere else.
- It is one step at 95 (`ROAD.line`), however long it is and however many stations it has, with at most one step by road before it and one after; two lines one after the other are two such steps. Riders, view, thrill, fare and upkeep are today's over the whole length, shared evenly by the zones with a station.
- Its own numbers (`tools/areas/far-table.ts`, 2026-12-29): a square of its cable costs $0.02M and its cabins nothing to run, or their upkeep alone ate a long one.
- Over nobody's land the hand holds the cable's end, white for as long as it reaches, with "Next pylon on your own land."; red only where it cannot go on.
- From far off its two cables are drawn as one thin gray-blue line and its cabins as drops in their own colour under a white roof, never under six pixels: the cabins are what one sees.
- For every gondola: a gold square is one whose click is taken, with reach, turns, roofs and the station's own path reckoned in (`stationsTaken`; `src/core/areas/goldIsTrue.test.ts` asks 20 islands). What is in the hand stands under the pointer, or within two squares of it with "Nearest place where it fits", or is refused.
- Its window opens from either station and names both ends. It has no themes, no glass and no posters yet. A zone that is sold takes a line with a station in it along, for half its price.
- By night its stations, pylons and cables stand in each zone to the zone's edge, still, with no lever and no ladder; the printed maps have the line as a hiking map has it, dark with small strokes across and a mark at each station. Over the roads between zones no cable is seen: a road's leg is laid in a place of its own, not at its true place on the island.
- By day he rides it from zone to zone ("After the night"). Where its cabins go over land that is not his, the rocks and trees there are drawn so small that they let it by, for the rules take a ridge for 6 metres and the drawn rocks were up to 30.
- To come: riding it by night.

## People

"People doing their own things, and an option for each one to build something for them" (his). Ten, at most three about at once, found by looking: painter and easel, boy and kite, small child and swing, star-gazer and telescope, camper and stove, bandmaster and gramophone, reporter and telephone, gardener and tap, walker and shelter, postman and bicycle rack. A click, one line, one button; it costs little, pays little, and nobody gives thanks. These ten things are what the night has always left standing by its roads. From now on they are there because he built them, where he put them, still going.

By day, as built (R443, home/people, 2026-12-28; the numbers are `src/core/data/folk.ts`'s, to start from):

- Three places for people at once, in the zoo and on all of the island together; one is about for three turns of the calendar, and each of the three changes on another one. The ten come in an order of each park's own. Nothing of who is about is kept: it follows from the park and the turn (`src/core/running/folk.ts`). On the island they are seen and clicked in the zones alive beside the one in view as well (`src/game/areas/beside.ts`); the button of one over there takes the view to him.
- For whom nothing is built yet stands on the grass by a walk of his, where the view sees him, and does what he is about badly, for want of something: the wind takes the painter's sheet and he goes after it. Building elsewhere does not move him. When an animal is out he runs.
- A click: he looks up, and beside him stands the one window with a line and a button. The button puts the thing into the garden's hand. From the first one on the kind is in the Garden's tray, on the island too. Who has his thing is at it whenever he is about; a click has him look up, and no window opens.
- **The nine things are pieces of the garden** (`SCENERY`; the swing was one already): $60K to $600K, turned, moved, coloured, taken up for half as any other. Every other party that comes past one stops at it, once, for 28 ticks, two at a time. That is a minute more in the park and nothing else: it draws nobody and rests no legs (as a bench one had brought $590K a day on the island).
- One comes into the hand with its front to the player, and what the walk has of its own before it, a lamp, a banner, a sunshade, makes way, by night too (`laidGround`).
- Whoever comes along is there as well: his wife at the camper's fire, two who dance before the bandstand, whoever holds the boy's coat. The bandstand's record and the kettle are heard from close by.
- By night: 12, "What he built for the ten".

## The rating

0 to 100: 40 for guests who saw what they came for, 30 for safety that is neither slack nor grim, 30 for variety. Deaths weigh on it as home/contain has them (R450, R451).

## The night made of it

- He starts at the landing. Every zone with animals has a sensor, and all must be cut before the town's gate opens (his: "you have to do that for each zone"). The order is his.
- The hub lies under the keepers' house he placed, with a tunnel to each pen it feeds. Zones that touch share an arch and need no road; between others he crosses the squares that lie there, as they are by day.
- One pair hunts free for each pen of hunters, up to 16 in a zone; the same ones come again (R431). Guard posts he built are the huts with rounds; there are no others.
- The first hub of a kind has its whole scene, 7 to 8 minutes. Later ones take about 4, dressed by the animals above.
- An island of five or six zones: an hour to an hour and a half. Twenty: two and a half to three and a half hours, saved at every hub.
- **When it comes**: not before the 12th month on the island, nor without four zones with animals and two kinds of hunter. Then a hidden count runs to 36: 12 a month for a careless park, 6 for an ordinary one, 1 for one kept very safe. So a determined manager can build his twenty.
- **On hold** (R454, R455): a night that is measured as it is laid, broken a little where it is too easy, opened a little where it is much too hard, and harder from hub to hub. Not before there is "a firm idea of what a good vs. bad level looks like" (his). Until then no zone is balanced by a rule, and no check is written against clever builders.
- **The map in his hands is the park seen from far**: the same slanted view, inks and names in the same places ("a map that looks a lot like a zoomed out isometric view of your park", his), printed in the month it happens. What an animal has changed since he strikes out or draws in with his pen once he is near enough to see it (his).

## After the night

The bar has one more sign: walk. Any zone, in park hours or at night, calm or hunted (his). He gets on whatever carries people and gets off at any station. Escape rises from where he stands, back to building.

By day, as built (R444, home/walk, 2026-12-27; the numbers are to start from):

- He clicks where he wants to stand and falls there in 1.5 seconds, with no dark between. He walks 3 m a second and runs 6, as at night, and is never out of breath.
- **What stops and carries him is what is drawn**, triangle by triangle (`src/core/geom/drawnWorld.ts`, `src/game/areas/footing.ts`). Nobody keeps a list of what is solid, so whatever is built or drawn later stops him where he sees it. A leaf does not stop him, a trunk does.
- The calendar goes at 0.08 of its first speed, so people walk 1.5 m a second beside him. Trains and cabins go at a third of it, which is their own speed. Animals go by his seconds, and are as large as life.
- There are more people to be seen than from above: three for each guest the area has, 200 at most, nearest to him (`src/core/running/besideHim.ts`, the one place that says so). An area nobody comes to is empty.
- An animal comes over to him who stands at its fence, and now and then a herd does.
- **By E he gets on what carries people, and off again**, and is told so only while something stands there. A train or a cabin: from the deck of any station, off at any (`src/game/areas/boards.ts`). Trains go at their own speed, cabins at 5 m a second. A track with one train has it come in as he goes up the stairs, if he would not see it jump. One of his own under a saddle stands ready where the riding loop begins, and he gets off it where he likes. A jeep of the open range takes him round it and home; out there nobody gets out.
- **From zone to zone** (home/cross-over, 2026-12-29). He goes through an arch into the next zone as through any other place: no stop, no dark, no word. A gondola from zone to zone takes him along from any of its stations to any other, over whatever lies between. Escape brings him up over the place where he is, and over land that is nobody's the nearest zone of his is in view.
  - Every zone of his within some 300 metres stands there itself with everybody in it, by its own metres (`src/game/areas/nearby.ts`); those farther off are the still ones. So at the line nothing is made and nothing is thrown away: only the corner from which all places are told is another (`goesOver` in areasGame.ts). A zone comes to stand there far off or while he looks away, and only once what he would see of it is made.
  - He walks on the grounds of all zones near him at once, with the arches and fences between them. Beside an arch the rope holds him, and by night in the arch as well.
  - A hill that has been worked out while he looks at the place waits till he does not.
  - A zone closed for a storm lets him in like any other. Nobody else is about there.
- Whoever sits with him sits there as long as he does: as many as the ride has, by the same count as the people round him.
- A tree under a ride of his is drawn low enough to let it by, and so is a keepers' gate. The rules measure both as before.
- Where a man looks in at animals nothing wide is between 1.3 and 2.6 m: a fence's top band is two rails, by day as at night.
- A sunk pen lies 2.1 m deep, with its wall, as at night. The banks have some of the night's own boulders, and grass where the night has thickets.

By night, as built (R444, home/walk, 2026-12-28):

- Beside the sign he chooses the hour as he looks for the place: in park hours, at night, or at night with the hunters out. It gets dark as he falls, the guests have gone home, and **the great night's own engine takes over where he stands** (`src/core/visit`, `src/game/areas/nightVisit.ts`). The island stands still behind it and loses nothing.
- **Calm:** everybody is in its pen, six in ten asleep; one that is awake turns its head after him. One that sleeps lifts its head as he goes by and lays it down again. A keeper goes round with a lamp and has a nod for him. The lamps on his walks burn, and here and there a window. It is dry, the crickets sing and an owl calls. Nothing of the great night's story is there: no rain, no thunder, no gate, no terminal, no gun. Nothing can hurt him, and at the edge of a sunk pen his foot is held.
- Its light is its own (`src/game/horror/calm.ts`): a moon that lies evenly and cool on all the land, the far land going over into blue air, and nothing warm but what he has lit. It is his park as he keeps it: whole banners and panes, no trunk or wreck lying about, every pen standing.
- **The hunters out:** the great night's first area as it would be laid there, with its numbers and six rounds, and none of its story. There is no measure of difficulty of its own. One of them has him, and he is over his plan again, with one line.
- His rides go at night as they do in the great night: he pulls the lever himself. On the calm night a coaster is dark till he pulls its lever; then its lamps come on along the track, from the platform outward. No cabin stops between two towers.

## Words

A line is one sentence of twelve words at most and says who, what and how much. At most 40 words on the page at rest, 90 with the tray; at most a hundred unasked in an hour; about 12,000 in the code by day (31,171). Nobody praises the player, the park or the game.

## The order

Each piece is published when it can be played.

1. The bar, inbox and silence; the tray; the window and the books (home/bar). The cut of the words (home/words).
2. Months (home/months).
3. Kind apart from place; then squares; then zones side by side, all alive (home/squares).
4. The map as the park seen from far, and nothing invented (home/match), first on the areas of today, then on his zones.
5. Walking after the night: by day first (home/walk).
6. The keepers' house, breeding by room, variety.
7. The night over his zones: six, then twenty.
8. Gondola and railway across zones; the ten people; blocks of three by three.

An island begun before the squares is not carried over; zoos are.
