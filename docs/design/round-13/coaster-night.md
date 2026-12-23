# The coaster at night (R287, R326, R344 to R347)

For: whoever builds on the night, and the owner. `home/coaster-night`, 2026-12-23. By day nothing hints at any of this. It follows [`night-uses.md`](night-uses.md), the
gondola and the garden at night, and shares its code.

**Play it:** `/?day=run&seed=14&played=follower&days=16&lines=good&coasters=good&cut=stair`, a scripted builder's zoo cut to its night at once, at the foot of his coaster's
station. `cut=brake` begins before the brake, `cut=climb` at the head of its climb, `cut=door` at the guard's post as any night does. `&out=0` with one of the first three has the
train let off as it begins. Its front car wears the head of an animal that ran beside it by day. Seed 21 (`played=careful&days=11`) has one raptor pen, so every free raptor answers. Saved nowhere
(`src/game/running/ownNightPage.ts`).

A park with no coaster has the night it had, tick for tick: five nights of 12,600 ticks, two of them with gondolas, compared with main as it was before this came into it (`8a85b88f6`), ground and walls and all.

## What he meets

**It stands where he laid it**, to the metre on the plan. Its heights are a night's: 0.7 of the day's and 0.6 m, for by day it passes over houses and pens drawn far over life size. So its lowest
rails run 3.4 m up, its station's 6.2, and its tops 17 to 31 m, higher than any tower. The day's own pieces stand there at half their size, which is a person's: a car is 2.4 m long.

- Its **station**: a platform 22 m long under the day's three-hilled awning, a stair down to the path's side and a keepers' ladder at its end, room beneath beside a compressor's house, and one lamp that burns, over the brake.
- **What holds it up** stands on blocks of concrete one gets down behind. Those he set stand where he set them, and the land goes round them. Between them the day's trestle goes on wherever the night left so much room round each foot that nobody is ever shut off by one.
- **The printed map** shows the rails on their sleepers, the station's striped awning and its name, in his colours. It does not say that it runs.

**The stair.** Beside the first climb a stair goes up from the platform's end to the first crest, where it widens: the highest place in the park. The wind is heard there. The mist lies under him, the land shows farther out than from a tower,
every lamp that burns is a point of light as far as the park goes, and voices and steps come up to him from twice as far. He is seen against the sky from three times as far as on the ground, less if he gets down.
What is sure of him comes up the stair after him, if it fits, over a pen's wall too; and a ladder goes down from the head of it, or from as near that as there is ground to come down on.

**The brake** is a bar across two posts, beside the head of the front car. It takes both hands and sticks as every lever of the night does, 3.8 s in all. Then the air goes, the bell of the day rings, and the train leaves: empty, its bars
locked down, a string of bulbs along each car, a lamp under his own animal's jaws. It goes round once, 40 to 80 s, and is heard all the way across the park. With more than one train the next moves up, and the one that was out stops behind it.
The lamp over the brake shows him while he stands at it, and the train as it goes by drowns his steps: within 24 m of it they are heard from a third as far. A shot is a shot.
Home, its brake has no air. A pump works under the platform, the gauge climbs and the bar comes back up with it, and for 170 s his hand finds nothing to draw.

**Who comes.** `ParkState.coasters` keeps who answered the train by day, and along which stretch.

| | By night |
|---|---|
| a pair out of a pen that answered | gets to where it always ran, down low, and waits for the train; runs beside it as fast as its kind can; goes on after it to the station, and waits by the stair for half a minute |
| a pair kept in such a pen | the same, on its own side of the wall |
| a large animal in such a pen | comes to its fence for it, and along with it, or stands and looks; one that slept is up for the night |
| the night's big one, if its pen answered | goes there, or as near as it can come, and roars at it; where it can come nowhere near it stays about, and with one room left and his way to it crossed it goes to stand before him instead (R335) |
| any other pair that hears it, 58 m off or nearer | looks up, comes, stands where it last heard it, looks round, and goes home |

The free pairs of the night are of the pens of their kind, turn about, as their coats are. At most three run with one train. Their eyes are on it: they see him half as far. A pair that is sure of him already does not turn from him for it.

**He cannot ride it, and the train says so itself.** The gates along the platform are shut, a chain through each two of them, and number one to seven; the bars over the empty seats are down and locked; his free hand, which goes out to whatever
E works, never goes out to a car; and it leaves as he lets go of the brake, with him behind the gates. (The gondola's cabin is the measure: that stands with its door open and its lamp lit, and one steps in.)

## The rules

`src/core/breach`: `coasters.ts` (where all of it stands, what is solid, what is stood on), `train.ts` (the brake, the round, the air), `animals/alongside.ts` (who goes with it); `src/core/view/trainView.ts`. Drawn by
`src/assets/looks/brochure/coaster/night.ts`, `src/game/scene/coasterNight.ts` and `coasterHead.ts`. Every number is in `src/core/data/ownNight.ts`.

- **A train is a number**: the ticks since the brake went. Where each car is follows from that and the day's own speeds, at 0.8 of them. No train is a solid, for the walking net is made again with every change of solids; the gates and the rails beside the stair keep him off it, and elsewhere it passes over his head.
- **A walk that runs askew** is a strip (`OwnFloor.strip`), so it climbs and bends with the rails, and a raptor comes up it by the same net it walks everywhere.
- **Nothing is cut off.** The station and his posts lie in the way of nothing before the night is dug. Every other foot has 1.3 m of free ground all round it. Of 24 scripted zoos 18 have a coaster. In each of them what can be reached is the same with it and without it, but it is not everything:
  zoo 16 has three places the night sends him to that he cannot get to, and zoo 10 a hole he cannot get out of, and both have them with no coaster too (seen 2026-12-23, on candidate 111). On seven areas of an island everything is reached (measured before candidate 109).
- **He goes over what stands under the stair, and so does what hunts him.** In all 18 a person and a raptor get from its foot to its head. Before that was looked at in every one, a signpost and a viewing deck's leg stopped him in the air in two of them, for they said no height of their own (`clearWalks`);
  and in seven no raptor came up, because the stair crosses a shut pen's wall on the plan (`aloft` in `ways.ts`), so that the head of the climb was a safe place.
- Of his garden, what would stand in the train's way or the stair's lies in a heap.
- A night saved goes on as it was, and a night lost begins with the train home and the brake full. A night saved before this has its coaster from then on.

## The head

"Seen coming out of the dark it must not be funny." The day's head was: bright paint, round eyes and a grin, lit from in front. A hunter's head at night is the night's own skull, twice as large as life, its jaws open, and the only lamp near it is
under them. Any other animal's is the day's, its paint gone dull. It is still the one he chose, in its coat and with what it was born with.

## What it does to a night

26 nights in zoos with a coaster (the scripted zoos of seeds 1 to 34; the others build none), each played twice by the same scripted player: once past it, once to let its train off on his way. He sent it in 19.

| | without | with | more by |
|---|---|---|---|
| nights got out of | 26 of 26 | 26 of 26 | |
| hurts, in the 19 | 3.84 | 4.68 | 0.84, give or take 0.39 |
| men lost | 0.74 | 0.84 | 0.11, give or take 0.17 |
| minutes | 21.2 | 22.4 | 1.2, give or take 0.5 |
| minutes near a hunter | 9.5 | 9.4 | |

No night is lost by it. That none is won by it these nights cannot show, for this player gets out of every one without it. What they do show is that it is no help to him: he is hurt a little more often in the nights he sends it, in 11 of the 19 more and in 3 less. Why was not looked into;
only two of those hurts fell while it was out or in the minute after. A player who hides better, or who uses the minute it gives him, is not in this. While it was out 1.4 pairs ran with it and 2 came to look, a night. Played before candidate 111 changed the big one and before the stair was mended.

## Played by hand

By its builder, through the page (`hand.ts` step mode on a rented machine), seed 14 from the foot of the station's stair. Up the stair in twelve seconds, along the platform past the numbered gates; the hand goes out to the brake and to nothing else there;
it sticks twice, the air goes, the bell, and the second car's worth of seats slides by. Up beside the climb behind it, the chain clacking ahead. From the head of the climb the park lies there in the rain, and the train is a string of lights going round it,
its brakes screaming home after 52 s. Coming down again he hears claws, at first hardly, then louder and louder, to the foot of the stair. Walked down blind he was barked at, breathed on, growled at and bitten, in that order. On the page again with candidate 109 merged: the brake, the round, the second train up at its gate; walked against the gate with E held he stays where he is. And with 110 merged, in the same night, a gondola ridden from its lever over a tower to the far deck.

What playing and looking changed: the brake was the siren's own machine and hid the head, and is a bar one looks over; the head was funny, then black, and is a cast with a lamp under its jaws; the lamp hangs between the two; the land from
the head of the climb was black, and has the sky's light on it; the bell was seven decibels over the gondola's horn, and the train under it.

## What it costs a frame

2 to 14 draw calls and 1,500 to 17,000 triangles more, of 47 to 133 calls and 50,000 to 130,000 triangles, at the station, beside the rails and from the head of the climb (`own-coaster.ts` says it of each picture).
A tick of the rules costs 0.1 to 0.5 ms more on the average of a night in which a train is sent, and none is slower than the slowest without one (two zoos, before candidate 109).

## Pictures and tools

`node tools/look/own-coaster.ts OUT` takes the station, the brake, the climb, what one sees from its head, and the train as it comes by; `node tools/paper/print.ts --parks=coaster-14` prints the map;
`node tools/play/one-night.ts --places=coaster --policy=sender` plays one who lets the train off once (`climber`: who looks about from the head of the climb first).
