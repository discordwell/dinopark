# The cliffs, with the aviary

Written 2026-12-22 by the cliffs lane. One more heart of the island of areas (`docs/design/round-12/areas.md`, whose
section 3 had it on paper). **His:** "flying dinosaurs is such a vibe", "They're birds, not dragons", and "the precon zone +
built zoo per area is intended to inentivize the player to build their own future levels". Rulings R275 and R276. It is
part of `?areas=1` and shows nowhere else: `?areas=1&seed=2&days=11` opens an island that has it. The
tables below were measured while the island still counted months of a minute; its days since run on the zoo's clock and its
rates were set again for them ([isle-days.md](isle-days.md), section 5). Labels: (measured) is
from the tools named; (guess) is a guess.

## 1. What stands there

A gorge eight squares by three, with a net over it hung from four masts, each on its own rock. Ledges with nests down its
far wall, the keepers' ramp in two flights, and a round steel hatch with a red wheel at its foot. Two pteranodons. A road,
a halt, a path, a keepers' yard, and on the rest of the site thirteen to sixteen rocks that stand alone or in twos and
threes. $36M. The falconer runs it.

| The player places | What it costs | What it does |
|---|---|---|
| A mast | $2M, and $0.12M for each square the net newly covers | The net is let out over every square inside the outline of all the masts |
| A lookout | $4M and its path | Guests see what of the net lies before it, nine squares deep and wider the further off |
| A pteranodon | $4M for the third, $7M for the thirteenth | One more to fly, where the net has seven squares for it |

A mast stands on rock only, eleven squares of rope from another at most.

## 2. The question: what do you give to the sky?

The net and all that is not the net want the same ground.

- **What it covers is safe and dark.** Nothing gets out from under it. A raptor under it frightens nobody, so the area's
  safety does not fall for it. And guests see half of it. No resort and no range stands under it.
- **What it covers is what the pteranodons do.** They circle in any net and hang where there is rock to hang from. They
  dive where water lies under it. They glide where it is sixteen squares long. Ten of them fly as a flock. Each thing seen
  brings more guests, once. So a net is worth what it lies over and not only how large it is.
- **Nobody sees them from underneath.** Guests come for what the lookouts see, and the lookouts stand on ground the net
  has left. A square two of them see counts once. Close to the net a lookout sees little of it, far off it stands where a
  pen would. A lookout put where the net would like to go next is in its way.

The rocks lie differently on every seed, so which way the net can go, and what it would take, is asked anew.

**No one right answer** (measured on the whole areas of before 270, by a tool that went with them: the same land and the same $150M given to three
players, one who hangs all the net he can, one who keeps it small and builds round it, one who weighs each click by its
guests for the money). The strongest of the three is the wide one on six seeds, the careful one on three and the small one
on one. The weakest brings 81% of the strongest's guests, 64% at the least. Of the ground either of two of them uses, they
use three squares in ten for the same thing.

**What the hand says.** With a mast in hand every rock in reach is lit, and over one the net is seen as it would hang, with
the ground it would take lit under it. The words are what it gives and what it takes: "22 more squares under the net, room
for 3 more to fly", "Water under it: they will dive for fish", "ROOK goes dark: safe, and half seen", "A lookout goes under
it", "It would cover the resort". A lookout lights the squares it would see and says how many another sees already. It turns
to face the net by itself until the player turns it.

## 3. The falconer

Four wishes, each one new thing, paid when it stands:

1. "From underneath, all anybody sees is net. Build me a lookout beside it, facing in." $6M.
2. "They're fishing birds and I've given them nothing to fish. Hang the net out over water." $7M. The first mast, and the
   first ground given up. On every seed tried (forty) water is one mast away, or two.
3. "Two of them sulk. Ten of them fly together. They'll want a bigger net first." $9M. The net it came with holds seven.
4. "Somebody ought to wake up to this. Build a resort with its front door to the net." $9M. A resort's rooms are worth more
   for the pteranodons before its door, as for water or a herd.

Each animal is somebody (R258): a name nobody else on the island wears, a coat, and a card from which the view goes with it
as it flies.

## 4. Its price and its place in the hour

$36M, beside the hatchery's 38 and the open range's 44: which area comes third is a question of taste and not of price.

Measured, `tools/areas/table.ts 1-10 60`, medians over ten seeds with the least and the most in brackets; "before" is
`areas.md` section 5, the same players without the cliffs.

| The sensible player | Before | With the cliffs |
|---|---|---|
| Placements in the hour | 43 (34 to 46) | 56 (34 to 63) |
| Longest wait for the next, min | 6 (5 to 17) | 6 (4 to 9) |
| Two-minute stretches of 30 with none | 11 (7 to 13) | 6 (2 to 12) |
| of them after month 20, of 20 | 9 (7 to 10) | 5 (1 to 9) |
| Guests at 20, 40, 60 | 128, 184, 186 | 153, 219, 295 |
| Money in hand at 20, 40, 60, $M | 9, 16, 40 | 11, 14, 44 |
| Letters met of 4 | 2 | 3 |

It buys the cliffs in month 11 (median) and the open range in month 45, so the range now fills the end of the hour. The
two other players change little: the hasty one buys the cliffs in month 31, or on one seed never, and the zookeeper in
month 52, or on three seeds never. At $46M and more (measured before the last tuning) the sensible player came to the
cliffs after month 45, and nothing in the middle of his hour changed.

### Played by hand

Two sittings on the real screen in step mode by the session that built it, on seed 5, from islands a scripted player had
brought to months 6 and 9. The first ran six months of the island's clock and the second twenty-four, mostly at the
fastest speed. The account is in `docs/play/cliffs-1.md`.

## 5. How it is drawn

- **The gorge is really deep.** It is built in true depth below the ground. The day's camera never turns, so `sunk`
  (`src/assets/looks/brochure/areas/cliffs/seam.ts`) moves each point up the camera's own line until it lies on the ground,
  and cuts it to the opening. It hides itself as a hole does. An animal that flies down into it is moved the same way.
- **The net is worked out.** `net.ts` lets a web of knots settle between the masts, so it sags where it is wide and rises
  to a mast that stands within it. It sways in the shader: one draw call for the net and one for its shade.
- **What they do is the rules'.** They circle, land on the rocks and the nests, hang on the wall and, where the player has
  made it so, dive with a splash, glide end to end and fly in a V (`src/game/areas/cliffs.ts`). Guests on the lookouts turn
  and point at the nearest. A cry and a plunge are heard from where they are.
- **An area for sale is alive** while one looks at it, so the two pteranodons sell the place.

**Two hands.** The design model and the session each drew every piece, blind to the other, and both were looked at in the
game (whole at d67d60556, `&hand=a|b`). Kept: the design model's animal, rocks, masts, lookout and gorge. Its gorge has a
hatch one understands and nests to land on, its bird has a white band that shows the beat of the wing at twenty pixels, and
its deck has the bird on its awning. The session's basalt columns were bolder and its deck more open; its gorge was a grey
trough beside the other's. Kept from the session: the net, whose strands the design model had drawn so thin that at the
usual height there was a rope and no net.

## 6. The cliffs at night

For whoever makes hearts into places one sneaks through. What the day hands over is `ParkState.stands`
(`cliffStands` in `src/core/areas/night.ts`), each with its cells, height and what is inside:

| `what` | Stands | Height | What a night has of it |
|---|---|---|---|
| `gorge` | the heart's, 8 by 3 cells | -27 m, three steps | ledges, the ramp down the north wall, the hatch at its foot |
| `crag` | one a rock, a cell each | 22 m | something to go round or press against, a ledge halfway |
| `mast` | a rock with a mast on it | 52 m to its head | rungs; the ropes run from every head |
| `lookout` | 2 by 2 cells | 15 m deck | four legs to stand between, a stair at its back, a deck that sees all and is seen |
| `net` | the cells it covers | 52 m at the masts | its shape is the masts'; the names of those who lived in it |

On the one night they are places one goes through since 2026-12-23: [heart-houses.md](heart-houses.md) says what each is and what of the
following is not made. The older nights take them as solid blocks (the gorge with a rail round its lip and the dark inside).

**What this area is at night.** The one place that was roofed. By day the player paid, square by square, for ground where
nothing could get out; at night the net is torn, and what he hung is what he sneaks under.

- **Known in the dark by** the masts: five to twelve white posts high over the fog, their pennants ticking on the wind, and
  a rope that hums. From any other area's edge one sees which way the gorge lies.
- **Under the net it is darkest**, and its hanging sides are the area's hedges. They stop sight and not sound. Where it is
  torn it lies on the ground in folds: one goes under it on hands and knees, and it moves above one's back. Something
  going through it further along moves it too. That is the room to hide in and the thing to be afraid of, in one.
- **The flyers do not bite** (08). They circle and cry over whoever stands in the open, and what hunts on the ground comes
  to look under the circle. A net, a rock, a deck or a tree breaks it. So the player who hung a wide net made himself a
  wide roof, and the one who kept it small has open ground to cross under their eyes. One round drops one.
- **Up, across, down.** A lookout's stair is a dead end with a view: from its deck one watch shows every round in the area,
  and every round can see who stands there. The rocks are cover a body wide. The gorge has one way down, the ramp, slow and
  loud on its boards, with nests beside it. The hatch is at its foot (R228's room), in the only light down there.
- **The thing nobody forgets:** halfway down the ramp, against the wall, what looked like folded sacking turns its head.
  It hangs there, asleep, a wing's breadth away, in the coat and with the name the player gave it. It is a plant-eater's
  moment (R257) with a hunter's face: it does nothing if one is quiet.
- **The hunters** are the area's own: what the player put under the net because it was safe there, and what stood outside.
- **The radio's line is his first one:** "Oh we had to turn back". An island that keeps pteranodons is one whose
  helicopters were met in the air (08 section 6.2), whichever area the night is on. Done: `ParkState.aviary` and `radioWhy`
  in `src/core/breach/mapNight.ts`.

## 7. What it costs in frames, and where others meet it

(measured, `tools/areas/shots.ts 'seed=1&months=30'`, now `&days=`, 1280 by 800, software renderer; no graphics card was measured)

| | Draw calls | Triangles | The page's own work a frame |
|---|---|---|---|
| The cliffs in view, five pens, a resort, twelve pteranodons | 198 | 392,000 | 35 ms |
| Half as high over the gorge | 184 | 387,000 | 12 ms |
| Close over the gorge | 161 | 345,000 | 7 ms |
| The whole island, four areas drawn | 196 | 385,000 | 10 ms |

That is what an area cost before (190 to 359 calls, 437,000 to 527,000 triangles). The pteranodons are seven calls
however many fly, one more set for each coat worn; the rocks one, the masts one, the net two, the gorge two.

- **`src/core/data/areas.ts`:** added to only: `'aviary'` in `HeartId` and `HEARTS`, its price, `HEART.aviary`, `LAND.aviary`
  (`crags`), `NET`, four `WishId`s and `WISHES.aviary`. The hatchery adds to the same lines: keep both.
- **`Area.sky`** (`state.ts`) is null in every other heart. Whoever builds an `Area` by hand gives it.
- **`nextArea`** (`state.ts`): the scripted players and the screen's line offer the cheapest area that is not ours.
- **A pen under the net never gets out** (`outsOf` in `src/core/areas/escapes.ts`). The pteranodons themselves do not get out by day.
  Where the island's running clock wants them to, 08 section 6.1 has his rule: helicopters sent against them are lost, and
  men on the ground take them. The one that got out is `sky.flyers[i]`, with a name.
- **The cards** (`.ar .card`) stood half their size up and left of the thing they were about, in every area, by a rule of
  the page's own. Mended, with a test.
- **An area for sale** is drawn whole while one looks at it (`looking` in `areasGame.ts`), and its name and price stand
  below its middle.
- **Not done:** a storm or an escape that tears the net by day; young pteranodons (the hatchery's); a second net.
