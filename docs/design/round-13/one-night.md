# One night (R266, R267)

For: the owner, and the session that chooses the default. Written 2026-12-22 on `home/one-night`. It joins what the night is
([`night-rules.md`](night-rules.md), R260 to R262), its ground on any park ([`land-by-rule.md`](land-by-rule.md), R263) and what is seen, heard and
held ([`night-face.md`](night-face.md), R264, R265, R271). The rulings are in [`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md);
they are the session's and reversible.

**Play it:** `/?park=compact&attack=door&way=map&night=one` (`sprawling`, `exposed`; `attack=1` from the control room; an island at its cut with
`?islandcut=thin|rich|fenced`; an area of the island with `?areas=1&seed=1&months=30&cut=stables`). In a park you build on the test page
(`?park=compact&way=map&night=one`), B cuts to it.

## Which lines choose it

The game's cut plays this night and no other since 2026-12-23: the island's (`src/game/areas/isleDay.ts`), a test park's
(`src/game/running/testDays.ts`), and a night left in the browser, which goes on as it was left (R313). It is laid in a worker, on the
island from the dawn of the day it comes and again as it begins if the player has built since, and stays there unseen until it is asked for (`src/game/app/cutNight.ts`). Between the two the builder's
picture fails for 2.5 s, and longer only while the night is truly not there. The banks and the drops it has are drawn by day on the island (R315).

## What was solved twice, and which was kept

| Twice | Kept | Gone |
|---|---|---|
| The switch | `&way=map&night=one`: everything | `&face=one` |
| What E works | The free hand's one thing (`src/core/breach/usable.ts`), with the rooms' gate, wheel, ladder and crank in it | The rooms' own reach (any thing within 3 m, whichever way you looked), their key pictures, the wheel clip of the day's hands |
| The map in your hands | The printed sheet, which draws the land itself | The builder's picture with the land painted over it; the hatches pencilled on that |
| The lid over your eyes under a hatch | Steel in the picture, its seal and lip, the hand on it | Two black bars laid over the screen |
| The land's light and the look's | One light: the look's fog, lamps and rain; the land's sky on its slopes and its mist in every cut | The land's own numbers over the look's |
| Where the ground is wet | Everywhere under the sky, by the same heights the feet use | Wherever a pixel lay within 14 cm of height nought |
| What a rainless place is | A picture of the roofs over the ground, read by the rain and the wet | The rain put out for the whole view once you stood under one |
| Loose rounds, dead men's things, plates | As they were, on the ground's height | |

One thing had been solved by neither, and no test would have said so: **a pair on its round was drawn in its day's body**, blue and orange, under every lamp
it walked by. The look was handed only an animal that came at you, and the rules' hunters spend the night doing everything else. It is mended, with a test that every
animal reaches the look whatever it does.

## What a hunter is doing, and how you know

The fog closes at 25 m. A standing hunter sees a person who stands at 21 m in the dark, 36 in a lamp's light, one who crouches at 9, one who crouches still at 6
(`PROWLERS.eyes`). So what you must know in time is heard before it is seen, and seen before it costs:

| It | Its body (`src/game/horror/pose.ts`) | Its voice, and how far off you hear it |
|---|---|---|
| walks its round | head level, a third of its length ahead of its hips | its own feet 26 m, two soft clicks now and then 45 m |
| listens | stands, neck up, head still, turned to one side and the other | the clicks |
| looks (it half saw or heard) | goes low and still, its eyes on the place | one short rising note, 110 m |
| goes to where you were | low, its head swinging from side to side | quick feet 34 m, a run of clicks in the throat |
| sniffs | nose to the ground, from spot to spot | four short breaths |
| comes | the bark, then flat out; near you low, coiled, one eye on you | the bark 110 m, feet 42 m, the growl before the bite |
| gives up | neck up, throat open | the long call |
| stands over a hatch | bent double, its head at the glass, up now and then | its breath through the steel, from below |
| eats | pulls, rests, stops to listen | tearing |
| sleeps | chin on the ground | slow breath, 24 m |

A line of yours waits while one of a pair looks for you within 14 m, or passes within 9 on its round.

## What the night tells you

Each is said once, by you, at the thing it is about; all are drafts, not the owner's words (`src/core/data/speech.ts`).

| When | What you say |
|---|---|
| The guard post lets you go and the last man has answered | "The airfield. The helicopters are at the airfield." |
| The first wreck in sight; the radio | "No. No, no, no."; "The storm is just too nasty." (his) |
| Then, or at the town's shut gate | "The town gate, then. It stays locked until every keepers' room sounds the all-clear. And the rooms are under the pens. I have to go in through a pen." A loop goes round each zone on the map, "Keepers' room" written by it |
| The first hunter you see that has not seen you, 12 to 24 m off, if you stand | "Get down. It hasn't seen me. Stay low." |
| The first hatch in plain sight, after that | "There. The hatch. That is the way down." |
| In the first room | "The siren. Wind it up, and keep winding until it holds." |
| Each all-clear; the last | "That's one."; "That's the last of them. The gate. Go to the gate." |

The keys stand on the pause sign, and nowhere else.

**What E works is where the free hand goes**, and nothing works that it does not go to. In the rooms this was new, and playing it by hand changed it four times: the
siren's wheel is wound from either side of it, not only from in front; a ladder's rungs are under the hand only when you turn to them; you come off a
ladder facing along its tunnel; a locker outside a station is not reached through its wall.

## Played

Two whole nights were played on the real screen from its pictures and the sounds it started, sneaking: compact, out at 22:42 of the night's clock, hurt twice;
exposed, out at 22:27, hurt three times and one man lost, who came between. The long walks were steered by a tool along the ground's own ways; every hatch, gate, wheel,
ladder, look from under a lid, hiding and shot was done by hand. Sprawling was only played by scripts.

What stopped, bored or looked unfinished, and is mended:

- Four minutes across exposed with nothing heard. The quiet sent a pair to where you had stood, after 100 seconds; one who keeps walking was never met. It
  now goes to where your walk is taking you, after 50 seconds with none within 34 m (R262; 30 since, R318). The scripted sneaker's longest empty stretch went from 245 s to
  168 on exposed, where he had shot the two pairs that live along that walk, and from 160 to 94 on sprawling. The dead do not come, and no animal is added.
- "That's one." was never said: the pen's own pair stood on the roof, and he does not talk over an animal. In a room he does.
- An arm at a far wheel ended in mid-air; it goes to the shoulder. A wall you stood against was lit by a disc; close to, the eyes see all of it.
- A bank had black squares in it (rock drawn among turf), the ground under a roof was bright green, and the wrecks at the airfield shone of themselves.
- The printed map was handed to the graphics card in the frame that first showed it, and the ground ahead was cut a whole patch a frame. The first is done as the
  night is mounted, the second a little at a time.

Not mended: a body that leaps over you is cut by the eye's near edge for a few frames; and a door, a wall or a bank held to your nose is still mostly a dark wall.

### After four fresh players (2026-12-23, `home/night-true`)

They would all pay for it, and were thrown out of it by animals drawn wrong, things that look usable and are not, a hand that does not answer and dark minutes with
nothing in them. What follows from them is R317 to R319. `tools/play/spell.ts` counts it on scripted sneaking nights, eight on each park, before and after:

| A night, on average | before | after |
|---|---|---|
| ticks in which a body flicks between two ways | 190 | 4 |
| seconds of an animal treading on the spot | 8.1 | 0 |
| seconds a hunter that comes for you stands like a post in reach of you | 3.6 | 0 |
| the longest time with nothing to hear or see, seconds (the worst night) | 96 (191) | 46 (97) |
| such times over half a minute | 5.8 | 1.5 |
| hunters seen, and of them while they knew nothing of him | 7.5, 5.8 | 9.6, 7.0 |
| times hurt | 2.5 | 2.9 |

Two more whole nights were then played on the real screen, compact and exposed, sneaking, to the town's gate and the morning.

### After four more (2026-12-23, `home/night-mend`)

`docs/play/two-1` to `two-4`: four of four would pay for it, all out by the town's gate. What broke it for them, and what stands now (R333 to R335):

**The first half minute (R334, `src/core/breach/openingHunter.ts`, `OPENING_HUNT`).** The claw has its man at 1.6 s. The set on the desk asks for him by name, in the voice of one who
will answer at the guard post. The raptor comes down to that voice, noses at the set, lifts its head over the room, comes down and has its face before yours for three seconds, and goes on round
the room, nosing at the walls with its back to you for four seconds at a time. It is a hunter as the night's are:

| You | It |
|---|---|
| are still, or only look | goes past you, every time |
| move where it sees you, or walk within 5.5 m of its back | "huh?", its head up at you, low and still |
| are still again for 1.7 s | snorts and goes on |
| go on | barks, comes round before your face, and throws you on your back; a shot from the tunnel; the guard runs in past your shoulder; both go down |
| creep while its back is turned, or run | is behind you as the door shuts |

You say his name, and "It saw me move." Nobody is caught, and only the first mistake costs a man: his killer's mate follows you to the door and no farther. Ten ways of behaving were played by script on
three parks: touching nothing, clicking and turning, and stepping and stopping cost nothing; walking back, to and fro and at it cost one man; every way out ends at a shut door.

**The last walk (R335, `src/core/breach/animals/bigWay.ts`, `theLastWalk` in `bigOneNight.ts`, `BIG_ONE_NIGHT.last`).** The big one had gone by the flat night's grid, on which a sunk pen and a
district of houses are solid. Sent to where you were, it had no way and trod on the spot for 55 to 140 seconds a night (the steps "exactly the same loudness" of two-1), and after the last siren it was never
met. It goes by the net every body of the night walks now. From when you are down in the last room it stands 45 to 95 m down your way out; it calls as you come up; it comes up that way to
meet you, a leg of 17 m at a time with a stand to listen between; looks round 11 m short of where it heard you; and goes back to stand ahead of you, until you are out, it has had its bite, or three rounds have driven it off.
It hears a step at 16 m, a run at 55, a shot or a lid at 120.

The gate's bolts are drawn far off as the siren holds. It opens when you are 36 m from it, on its rails, before your eyes, the town's lamps coming on down the road beyond, and that is heard by whatever hunts you.
You are out as you walk over its line; the feet and the look stay yours. The leaves meet three seconds after. What was after you is at them twice. The lamps are gone with the blow, and there is rain and your
breath for four seconds; then the town's lamps come back one by one, and the picture goes to black before the card, which says how it ended and who fell, and nothing of money.

**Smaller things.** A round meets the body the picture shows (below). The
all-clear takes the hand from 2.4 m and the hands bring you up to it. A turned wheel's lid has your fingers under its edge, trying its weight, until E lifts it. The arm goes out from lower down and no longer lies across
the picture. The dead go slack. A fall is heard in both boots and your breath, and the eye goes down with it. Only a hand at a hut's rack finds it empty.

**What the picture shows is what is hit (2026-12-24, `src/core/breach/nightBody.ts`).** A stranger put three rounds into the middle of a dilophosaurus that had come low along his track and stood 6 m off, and nothing told him
why nothing happened. He fired from the hip, which is a guess (R238); but played again tick by tick, the line through the middle of his picture passed under the rules' body each time: the raised gun would have missed as well. One body, shares of the
day's animal, stood for every pose, and stayed round the player where the picture had moved the animal back from his face, so that at arm's length every round "hit". Now the two-legged kinds have one source for both
(`src/core/data/nightBodies.ts`: how each is built and how it holds itself in all it does), the large ones are measured from their drawn skins, and which way a head is turned on you goes by the night's clock, not the screen's.
`tools/actors/true-shot.ts` lays the one over the other for every kind, pose, side and range; `src/game/horror/trueShot.test.ts` keeps its worst places.
A round that meets no body is seen and heard where it goes in (`RoundEnds`, `src/game/horror/strikes.ts`, `ROUND_SOUND`): wet earth thrown up, chips off a stone or a wreck, splinters, water, ferns torn on the way, and the rain broken along its line; fired from
the hip, the barrel is thrown to where it went (`AIM.thrown`). So a miss says how far and to which side, and the hip is seen to be a guess.

**Two nights whole by hand on it** (exposed from the claw, 17 minutes; a built zoo from the door, 14 minutes, out with a pair at his heels) showed what no count had: a ladder one walked
through at a tunnel's end; the guard running to him through the air on a hillside (each is on the ground under him now); the square of the airfield's building, wider than its walls, stopping one on open
ground; ferns in the open town gate and a boulder on the road beyond; the map's lesson standing over a bite; the card leaving out a man whose name had been cried; and a big one that, leaving the
guard post by the long way of the ground, came back past the door and bit in the first minute (it goes by a way that keeps off you, judged by what it walks). Who stands in a wall is let out of it:
dropped off a sunk pen's edge at its corner, a scripted player pushed there for half an hour.

**What two more strangers then met** (candidate 111, `docs/play/new-1` and `new-2`, both "Yes, I would pay for this night"), and what stands now. The lip of an open drop is level wet stone that holds
the low sky, read from 6 m out of any lamp (`tile.lip`), and it holds a walker's foot: backward and sideways nobody steps over it, ahead only by pushing on for 0.7 s, at a run as before (`HEIGHTS.lip`). A
hunter that comes over an edge in a bound is heard leaving the stone and landing. Nothing bites through a shut gate, and the gate is heard falling shut behind him. The one left of a pair shot apart stares
for half a second and is no target after. Hands on a hatch's wheel are bitten, after a growl, and not kept waiting (`PROWLERS.hunt.busy`), but for the bite that would be his death. E with nothing in reach
takes the last step itself, a step and a half ahead or a little to one side (`ROOM.stepToUse`), and farther off does nothing. The card that ends the night comes slowly out of its dark and says who of the
men on his radio lived. The big one stood still for good where the net had no way for it from the very cell it stood in, or where there was no place ahead of him to wait at: it goes about on.

| 24 sneaking nights | before this branch | `99b9a1831` | `70019dcc5` |
|---|---|---|---|
| out | 24 | 24 | 24 |
| minutes | 22.1 | 21.7 | 23.2 |
| hurts | 2.3 | 3.5 | 3.9 |
| longest empty stretch, mean and worst | 46.5 s, 97 s | 32.1 s, 45 s | 27.0 s, 37 s |

Of the hurts, the big one on the last walk gives most of the difference (R335). At `70019dcc5` the hunters also learn from a kill and leave off in six ways (`gunshy.ts`, `ends.ts`,
night-rules.md), and a pair eating near him no longer counts as an empty stretch (`spell.ts` EATS), which is most of the last step down.

**Is shooting easier than hiding?** (new-2 said so of candidate 111.) The same 24 nights by one who hides and by one who walks upright and shoots what he sees, the gun at his eye, with the rounds he finds
(`tools/play/gunner.ts`; bodies hit where they are drawn, hunters that learn from a kill):

| a night | hides | shoots |
|---|---|---|
| out | 24 of 24 | 23 of 24 (the one: the script stands at a keepers' gate) |
| minutes | 23.2 | 17.6 |
| rounds, hunters killed | 11.4, 5.1 | 15.2, 8.4 |
| hurts, men lost | 3.9, 1.0 | 5.1, 1.6 |

It is quicker and costs more. One round stays enough for one raptor.

**Then**, after far-3 (the night across the island, candidate 118) and a last walk by hand: a pair kept in a stall lies down again instead of pacing over the lid all night, and what a siren draws to a lid stays its own
time there, 26 to 62 s, no two hatches alike (`ALL_CLEAR.hatchSeconds`). One that looks for him from an edge it cannot come down by looks over and goes on. The big one is let out of whatever its charge has
left it in. Those at a stopped jeep have a place each. The man who falls for him leaves two rounds by his hand (`LOOSE.byTheFallen`), and lies on the page where the rules have him: until 2026-12-24 a page that
drew fewer frames than the rules took steps laid him up to 8 m away. After the second round past an animal from the hip one of his men says how a gun is held, once (R348). **Everywhere the night sends him can be walked to, and nothing holds him**: 0 of 400 laid nights (three scripted builders,
seeds 1 to 36, bare, built and furnished; test parks, islands and hearts), where it was 49 of 366 (`src/core/breach/opened.ts`, `tools/play/finish.ts`).

`tools/play/lastWalk.ts` counts the last walk over scripted nights; `?park=<name>&attack=last` opens a test park's night before its last all-clear.

### What is lit, and what is below (2026-12-23, `home/night-mend-below`, after two-1 to two-4)

- **A hut shows on its roof what is in it** (R333). Dark cartridges on amber: rounds in its case. A green cross on a cold white: a dressing in the white box on its back wall, straight
  in from the door. Each on all four sides, lit while it is there, told apart at 45 m and as two colours at 90; the lamp over the door is cold for a dressing. A hut with neither
  is a dark house, its lamp post out, and it no longer shows whoever stands by it. About 0.45 of the huts have a dressing (`AID`, `src/core/breach/aid.ts`). It is taken by hand,
  hurt, once. Standing on a hut's ground mends nobody any more. The printed map has a red cross on the huts that have one.
- **A hut's case shows what is in it from every side** (2026-12-24, after new-2). It stands before the hut under its counter, two steps from the door (`RACK.front`), a tray open to the
  sky: brass over its rim; bare sockets once he has emptied it; its plate wrenched up where it never had any. No hand goes to an empty one, and E there answers once.
- **The staff shelter is shut**: a shutter down behind its striped bar. It faces the side its door is on, as the map has it; until 2026-12-24 it was drawn facing south on this
  night, and the bar one saw was not the one that answered.
- **Being bandaged is something you do and see** (`BINDING`): the gun goes down, your right hand winds the cloth round your left forearm, four turns in three seconds, the end is pulled
  tight and the red goes. You can walk meanwhile and nothing else. Your sleeve wears it for the rest of the night. In a keepers' room, safe, you do the same by yourself.
- **One thing for each 36 m of a tunnel that no other tunnel of its zone has** (`alongOf`, `keeper.along`): nearest the pen what its animal is given or left (seed, fern, a horn, a
  prop under a cracked roof, meat on a rail), then the keepers' own (a bicycle, a painted wall, a birthday). One tunnel has amber lamps and the next cold tubes.
- **A pen has one name**, on its gate, its door below, the board, the signs and the foot of its ladder, as on the map. Its number is gone.
- **What stands in the pens over you is heard from above**, dull, and not beside you. In step mode it reads `overhead`.
- **A way up out of a cut is lit where one goes into it** (2026-12-24, after new-2). Its battery lamp hangs on an arm before the mouth and lights the first steps, the wall's break and
  the floor. It had stood on the ground behind the wall's face and lit only that. Of the yards' floor 83 to 92 % now has a lit part of a way up in the picture within 32 m, before
  64 to 69 %; of the longer keepers' roads 79 to 94 %, before 40 to 43 % (three test parks and one built zoo).
- **A pen's name is on its fence** (2026-12-24, after new-1; `src/core/view/penSigns.ts`): a board each 24 m of a side with its name and its kind, as the map prints them, hung square to
  the walk, or flat on the fence where a bank comes up to it. The signposts' paint and letters: nothing lights it but what you carry.
- A post's boards give your own light back and are read from 12 m. The map's ring stays on the paper and has a pointer the way you face.

## Three scripted players

`tools/play/one-night.ts`, three nights each on the three test parks, everything on, at `0b97f8453`. Every night ended at the town's gate, none was lost, no blow came without a voice
before it.

| Minutes to the gate, the middle one (hurts a night) | Compact | Sprawling | Exposed |
|---|---|---|---|
| Sneaks: looks, waits, crosses | 22.8 (2.0) | 23.3 (3.7) | 28.4 (2.7) |
| Never played before: walks upright, straight at things | 13.7 (5.3) | 18.7 (6.7) | 20.7 (2.3) |
| Runs whenever he can | 10.8 (2.0) | 14.5 (2.3) | 19.0 (2.0) |

18 to 30 minutes is what one who sneaks takes, on every park. One who walks upright is through compact in under 14, and one who runs is out sooner still, both hurt: the night is
shorter for whoever does not play it. With the same tool (`--places=built`, `--places=thin,rich,fenced`): on seven parks built
by scripted players the sneaker is out of all seven (23.8 minutes, 3.1 hurts), the first-timer out of six (18.0, 5.9); on the seventh he goes to and fro for half an
hour between two rooms as near as each other, which is the scripted player's fault and not the park's. On the three islands both are out of all three, in 13 to 18 minutes. On
the island's landing area, four islands: out in 14 to 21 minutes, the sneaker in 23.

## What a frame costs

`node tools/look/night-cost.ts`: the game's own night and the one night open side by side and drawn in turns at eight places on the walks of each park, 1280 by 800, the
middle time of each, on a rented machine that draws without a graphics card. Read the ratios.

| The mean of eight places | The game's night | The one night | |
|---|---|---|---|
| Compact | 164 ms | 142 ms | 0.87 |
| Sprawling | 135 | 134 | 0.99 |
| Exposed | 130 | 146 | 1.13 |
| All: triangles | 25,800 | 32,800 | 1.27 |
| All: draw calls | 53 | 44 | 0.83 |

Place by place it goes from two thirds of the older night's time to twice it, the twice at one place of exposed. With one part of the picture left out at a time, of the one night's 141 ms:

| Its ground | What stands on it | Hands and gun | Animals and men | Sky, rain, and the look laid over all |
|---|---|---|---|---|
| 63 ms | 18 | 14 | 5 | 49 (with everything else gone) |

The ground is the dearest thing in the picture, near half of the frame: what it covers of the screen, not its triangles. No graphics card has been measured.

**Nothing waits on something being made, but for this.** A sneaker's whole night on compact, every tick timed in the page without its drawing
(`tools/look/night-reel.ts --times`): the middle tick 13 ms, 99 of 100 under 28, and five programs linked after the first second, the last of any note at 3:26 (30 ms). The
first time the map comes up takes 115 ms there. In the rules some twenty ticks a night take 30 to 60 ms on a laptop, where an animal looks for a way it has not got across half a park.

**Laying it** takes 2.4 to 3.3 s of a laptop's processor beside 0.4 for the cut, and the scene then takes as long to mount as the old night's. From the builder it is laid in a
worker: the picture goes to snow and bars for as long as it takes (5 s on a rented machine at work), and the page keeps drawing.

## Over anything the player built

| Way in | |
|---|---|
| The three test parks, from the control room or the door | played |
| Seven parks built by scripted players | played by scripts to the end |
| B in the builder on the test page | opens, laid in the worker, from the control room |
| The islands thin, rich and fenced at their cut | played by scripts to the end |
| The areas of the island | the landing: played by scripts to the end; the stables: opens, not played |
| The island's cut with the line `true` | the whole of it on the page: the night laid, played by a script, its card, and the morning after on the same island (`tools/areas/after.ts`) |
| The running zoo's cut with the line `true` | opens, laid in the worker, with its ground, rooms and hands; not played on from there |
| A saved one night | kept as the level it was laid on, 0.1 MB for 3.7, and laid again (`src/core/save.ts`, tested) |

## Known, and left

- No fresh player has seen it, and nobody has listened to it. The five new lines are drafts, spoken by the drafts' voice.
- The clock of the seconds in which a lost night begins again, and the ending card, are the older ones.
- On the island, the picture that fails is not the island's: it is let go before the night is laid, and the bars roll over a bare page for a second.
- An animal that comes for you and has no way to you looks for one again a few times a second: most of the 30 to 60 ms ticks above.
- The rooms' wall plates have bolts that catch their lamps very brightly.
