# The paper map (R240, R241)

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

