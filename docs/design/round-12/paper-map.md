# The paper map (R240, R241)

> Since 2026-12-22 (R264) this is a part of `&night=one` and has no switch of its own: [`../round-13/night-face.md`](../round-13/night-face.md). Where this page says `&paper=2`, read that.

Branch `home/paper-map`, 2026-12-22. Behind `&paper=2` on the map's night: `?park=compact&attack=door&way=map&paper=2`. Nothing of it is on the plain address, and the plain page loads none of it (`plainAddress.test.ts`).

The owner: "The map needs to be more detailed (the low-poly aesthetics are fine but it absolutely *must* be readable and should be ultra-clear when you look closely." It keeps what he said on 2026-12-19: the game does not pause while it is up, it takes a while to find where you are, there is no arrow, and it is of the park in a pristine state.

![At arm's length](paper-map/far.jpg)
![At the face](paper-map/near.jpg)

## What the player has

A printed map of the park he built, folded four across and two down. M unfolds it on the way up and M puts it away.

- **At arm's length** it fills the lower two thirds of the view, and the world goes on above it. The mouse turns the head. The pens, animals, names, paths, river, town gate, airfield, guard post and control room read there on a 1280 by 720 window.
- **The wheel** brings it to the face in three steps and lets it down again. **The other mouse button** held brings it all the way and lets it down when released. That is the button that raises a gun to the eye on `home/no-screen`, so one habit serves both.
- **Nearer than arm's length the mouse moves the eyes over the paper** and not the head. The paper then hides the world, which is the price of reading it. What comes is only heard.
- It comes up where the eyes last were on it. It never opens where the player is.

## What is on it

The survey (`src/core/paper/survey.ts`, `withPaper`) takes the night's own ground, so what is printed is where the player walks. It takes from the builder's park what the night's rules do not carry: the names the player gave, the coats he painted, which ways are the keepers' own, the river under its bridges.

- Each pen and open ground: its shape and fence, its animal (the game's own model, from its side), its name, its kind, its viewing deck, its gates, its hatch. Hunters stand on clay, plant-eaters on sand.
- Guest paths wide and white, keepers' lanes narrow and brown with a dashed middle, bridges with planks and rails.
- Every building with its picture (the game's own model, from the front and above) and its name. A security station carries the first aid cross, and the legend says so.
- The town's gate, the airfield, the guard post, water, woods, rock, the park's wall.
- A legend of what is on this sheet and nothing else, a scale and a border both in bars of 60 meters, north, the park's name and emblem. Folds, fibres, a cup's ring.

What it does not say: nothing broken, loose or waiting, no wrecks, no sensors, no rounds. The survey is the same whatever the night holds (`survey.test.ts`). A keeper yard and the mammoths' staked plots are not on it, because the night's ground has neither.

**The player's own hand is blue ballpoint over the print** (`src/game/paper/ink.ts`): the rings, the crosses, a sensor's name (which the park never printed), the stations that keep rounds when he asks, his circle and which way he faces. The ink stays blue on any colour and lets the print show through. On the first look he writes "about here" and "facing about so" by his mark. These are the lesson's own words, in place of the two drawings in the margin.

**Names are placed by rule** for any park (`src/game/paper/labels.ts`). No name lies over what it names, over another name, or over an animal, building, gate, deck or hatch. A name pushed off by a crowd is tied to its thing by a line.

## How it is drawn

The sheet is printed once, 4096 pixels across, from vectors, type and pictures of the kit's models drawn at the size they are printed. It is shown on a canvas of its own over the night's coarse picture, at the window's own pixels. At the face a site cell takes a tenth of the window's height: 108 pixels at 1080 lines, where the sheet has 108. So nothing is shown larger than it was printed on a window up to 1080 lines high.

It is a folded sheet in space, lit by a warm pool that never falls under about half. Rain spots it.

## The two sheets

Two makers drew the same survey. Both sheets are kept: `&paper=2a` and `&paper=2b`.

- **a, the brochure** (`src/game/paper/brochure.ts`): the park's own printed map, in the kit's inks, with its models in colour.
- **b, the surveyor's plate** (`src/game/paper/hands/b.ts`), by the design model in three turns: two inks, engraved animals, serif names, relief lines.

![The surveyor's plate in the hands](paper-map/b-far.jpg)

**The brochure is chosen** (`&paper=2`). Both were held in the hands in the game, far and near, on the same park.

- At arm's length the animals tell the pens apart in a, because each has its own colours. In b they are all the same two inks, and their pictures are half as large.
- b sets a building's name in two sizes and breaks it: "Labora / tory", "Guard / post". "Town gate" stands on the rock, away from the gate.
- b's station and visitor center are dark on green. The cross is found at the face and not at arm's length.
- b is the better object to hang on a wall: its type, its restraint and its engraving. If the owner likes it more, its names are what to mend first.

## Proof

**Reading.** Three fresh agents were given nothing but pictures of the screen at 1280 by 720: the map at arm's length, then held close at eight places. They were asked which pen is nearest the town's gate, which animal lives in it and what it is called, how to walk from the guard post to its keepers' gate, and what the building with the cross is.

| Park | Right answers | From arm's length alone |
| --- | --- | --- |
| compact | 3 of 3 readers, all four questions | the pen, the animal, its name, the cross; the walk in part |
| sprawling | 3 of 3 | the same |
| exposed | 3 of 3 | the same |

What they still found hard: the kinds of animal and the legend are too small to read at arm's length, and his blue circle crosses a name when a ring falls on one. A first round of three readers on an earlier print, also all right, gave the changes in 3b66d76b3. The last round moved his writing off the animals' pens.

**Names.** `node tools/paper/labels.ts --players=16` prints 38 parks: the three built ones with and without the rooms, and 32 of two scripted players. On a, 38 of 38 have no name over a name, over a thing, off the map or nearer to a neighbour with no line to its own (1,517 words). On b it finds some on 26 of 38.

**The suite** at 60b0e0859: 392 of 394 files passed. One failure was this lane's (a tool of its own could have held the real pointer) and is mended. The other is a time limit on the busy machine: `testDoor.test.ts` gives its map's night test 30 seconds, and it took 36.7 with this branch's `testDoor.ts` and 36.1 with the one it was cut from.

**Tests.** `survey.test.ts`: the map says what stands in the night, stands every gate where the night has it, and is the same whatever is loose. `labels.test.ts`: the rules for names. `plainAddress.test.ts`: the plain page loads none of it.

**The whole night.** The night at this address was played from the first click to its end by the film tool's hand (`tools/film/film.ts play`) and a script that walks from ring to ring: out of the guard post, the airfield, three sensors, the town's gate, `Escaped. You got out through the town's gate.` The map came up 17 times, 9 of them to the face. The script finds its way by the rules and not by the map, so this shows that the night plays through with the map in it, not that a stranger finds his way by it. One thing was found and mended: let down, the map forgot where he had looked.

## What it costs

Nothing is made by hand for a park: any park the night can be cut from gets its sheet. All 38 above were printed by the same code.

- **While it is down:** nothing is drawn. The sheet's own canvas is hidden.
- **While it is up:** one more canvas the size of the window, one sheet and two hands on it. `node tools/paper/cost.ts` on a rented machine that draws in software, busy with other work: today's map up 3.2 frames a second, the printed one 3.2 at arm's length and 2.8 at the face. With the map down the same tool gave 3.0 and 4.5 for the two, so differences this small are noise. **It has not been measured on a graphics card.**
- **Made once**, as the night loads. The pictures are drawn one at a time between frames. The last print of the whole sheet is one task of 0.4 to 0.8 seconds on that machine, and it falls while the guard post's scene plays. If a player's machine stutters there, print the sheet in strips or before the night starts.
- **Kept:** about 70 MB of pictures on the graphics card, the window-sized canvas besides, and 50 MB of drawn canvases, worked out from their sizes. **Loaded:** 77 KB of code and 89 KB of type, on this night only.

## For whoever merges it

- **`home/rooms`**: applies clean where the two meet, tried on `home/paper-map-rooms`. Every pen then has its hatch and its keepers' gate on the sheet, and a zone's ring is a loop round its pens. On this branch alone only `&room=1` has hatches.
- **`home/no-screen`**: meets in `testDoor.ts` and `tools/proof/hand.ts`, where both sides are kept. Its wheel changes guns and its other button raises one. While the map is up both are the map's.
- **The night's ground** (`home/world-land`, `home/world-enclosure`, `home/world-levels`): meets in `testDoor.ts`, `view.ts`, `firstPersonView.ts` and `fpScreen.ts`, a line or two each, both sides kept. `home/world-land` draws its banks and cuts on today's map; the printed one takes that map's place and **does not know them yet**. The sheet and its legend can draw banks, walls, hedges, steps, footbridges and culverts (`PaperLine`). The chosen ground's level has to be read into them in `linesOf` in `survey.ts`, and then the reading proof asked again.
- **`home/prowl`, `home/running-days`, `home/control-screen`**: one place each, both sides kept (`testDoor.ts`, the rulings, `plainAddress.test.ts`).
- **`home/areas`**: the sheet is laid out for the one site of 30 by 20 cells. An area of another size needs `SHAPE_A.map` and the `30` in `ink.ts` and `held.ts` from the survey's own site.
- The plain address has none of this. To make it the night's map, give `papered` in `testDoor.ts` its sheet with no switch, or call `withPaper` where the game itself cuts to the night.

## Not done

- No fresh playtester has walked a night by this map yet. The readers above had pictures and all the time they wanted.
- A keeper yard and the staked plots of the mammoths stand by day only, so they are not on the sheet.
- In the guard post the sheet hangs in its frame on the wall, and the two hands take it down, at the night's coarse pixels. It is fine only from the first M on.
