# 10. Release quality: a night you sneak through, an island you build

Written 2026-12-22 by the coordinating session, from the owner's words of that day (`docs/owner-notes.md`, "Release
quality, the zoo that moves, a world to sneak through"). It does not replace 07, 08 and 09. It says which of their parts
come next, what is wrong with what stands, and when a part is good enough. Decisions marked [mine] are the session's and
reversible.

## 1. What stands, and what is wrong with it

**The night.** Three fresh players got out of the live build on foot in 10 to 16 minutes; two of the three call it a good
survival horror game (`docs/play/night-step-51` to `-53`). But:

- The ground is a plane. No rule and no picture gives it height; the site is 720 by 480 m of it. What stands on it is
  posts, low boxes and about 75 trunks, so there is nothing to hide behind and nothing to look round.
- The objective stands in the open under a lit word. 09's objective, a room under each zone reached through a pen, was
  built once, for one zone, in grey (`&room=1`, `docs/proof/room-1`).
- The animals stand at food until something wakes them. Nothing prowls, so there is nothing to watch and time a move by.
- A player walks. In the filmed run nobody ever had a reason to crouch.

**The island.** Zoo, move and island play end to end behind `?day=island`. But the island is a board of squares with four
settings each. The zoo asks the player to fit pens, paths and keeper lanes together; the island asks for clicks on
buttons. Both cold players who finished an account ran out of things to decide and could not say what held their guests
back (`docs/play/island-aa`, `island-local-10`). And the night is played on a park made from the board by rule
(`islandNight`), not on ground the player laid out.

## 2. The night: the loop

One zone, 4 to 6 minutes, three to five zones a night:

1. **Look.** From the zone's edge, from cover: what prowls here, where does it walk, which pen has a way in.
2. **Cross.** From cover to cover while the prowler's back is turned.
3. **The pen.** An empty one, one whose animal is asleep or feeding, or one whose animal you time, lure or stun. Which
   it is shows from outside.
4. **The wheel and the tunnel.** The keeper's hatch, held shut against animals; safe below.
5. **The all-clear.** In the zone's room, by hand, slow and loud. The gate to town needs every zone's.
6. **Another way out.** What saw you go in watches that hatch.

His words for it: "sneaking around, avoiding being spotted by prowling dinosaurs, until you can find a pen that will let
you get into the keeper area (to open the town gate you need to manually make all them signal all-clear)". The lit
SENSOR signs and their boxes in the open go when the rooms stand (R228) [mine].

## 3. The night: the world

- **Everything that shapes the ground at night was there by day.** A bank, a wall, a hedge, a sunk pen or a boardwalk is
  something the player placed, or comes with something they placed, or is the land they chose. It shows in the builder.
- **Sight is broken often.** From a place a player can stand, an animal 30 m off is hidden more often than not, and the
  next cover is a few seconds away. The crossing with none is rare, short and seen to be so.
- **Three heights.** Below (a dry moat, a keeper's road, a culvert), the ground, above (a bank, a viewing deck, a
  boardwalk). Each has a use: below hides you and blinds you, above shows you the zone and shows you to it.
- **A zone is known by its shape** in the dark, before any sign is read.

How is not settled, so it is tried (R229): three builders each make one zone, playable, in their own way, on the same
park, with the same pens and the same animals; fresh players play each; one is chosen, or a blend, on what they did and
said. A: **land** (real height). B: **enclosure** (walls, hedges, rockwork, service yards on level ground). C:
**buildings and levels** (rooms you pass through, decks, boardwalks, undercrofts).

## 4. The night: the animals

- Hunters prowl: a round of places in their zone, with stops to listen, that a player can learn in one watch.
- What each knows comes from its own eyes and ears. It shows what it is doing by its body and its voice before it costs
  the player: unaware, curious, searching, coming, giving up (09 section 3.1).
- Losing it is a skill: break its sight, be quiet, be somewhere else.
- The big animal is the zone's weather: heard through the night, met when it moves (branch home/big-one).

## 5. The island: the zoo's hands on bigger land

[mine, R230] The island is built with the hands the zoo taught: pens, paths, keeper lanes, stations, placed on the
ground and turned. It adds what an island adds: parcels bought away from town, open ranges whose fence the player draws,
herds that breed and are eaten, resorts, an airstrip, tours, riding and hunting as uses of a place and not as buttons on
a square. Its ground is one site, drawn once, and the night is that site. Two ways are tried as with the night's world:
the island as one site under the zoo's builder, and the squares kept with a real layout inside each. The zoo's three
rounds stay a small start; the move (built) forces the change.

## 6. Good enough

A part is ready when fresh players say so by what they do, not when a test is green. Nothing here holds a publish back.

| | Measured on | Good enough |
|---|---|---|
| Sneaking | three fresh players a zone, the record of the night | each says unprompted what an animal was doing before it noticed them; a third or more of the time near animals is spent crouched, in cover or waiting; no zone is best crossed by running through |
| The world | the level, by tool; the same players | from 4 of 5 standing places a hunter 30 m off is hidden from in half the directions or more; no crossing over 12 m without cover on the way chosen; nobody calls it empty or flat; players name zones by their shape |
| The way in | the same | each finds a way into a pen within 3 minutes of reaching a zone, and the three do not all use the same kind |
| Fear | the same | asked what they will remember, each names a moment they chose |
| The zoo | three fresh players from the first screen | nobody stops for a minute not knowing what to do; each can say what they would do better next time |
| The move | the same | nobody is surprised by why; each says what they are looking forward to |
| The island | the same, 60 minutes | a decision of placement at least every 2 minutes to the end; each can say what holds their guests back; two islands do not look alike |
| Both | a person at a normal screen | 60 frames a second, no wait over 1 s without something moving, nothing on screen that is a stand-in |
| The whole | from the first screen to the ending | played through by fresh players with no address, no switch and no help |

Beyond play, a release needs a title screen, settings (sound, keys, look speed, text size), more than one saved game, and
a page that says what it is. They come after the slices above are good, not before.

## 7. Order

1. Now, side by side: fresh players through zoo, move and island as they stand; the three night worlds; the prowling
   animals; the keeper rooms for every zone, with their real look.
2. The chosen world and the rooms and the prowlers on the three test parks, then fresh players. The signs go.
3. The two island prototypes, with what the players of step 1 said; the chosen one; fresh players.
4. The night on the island's own ground. The whole game from the first screen, in place of the six rounds.
5. Release pages, settings, saves, speed.
