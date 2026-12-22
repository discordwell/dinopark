# One night (R266, R267)

For: the owner, and the session that chooses the default. Written 2026-12-22 on `home/one-night`. It joins what the night is
([`night-rules.md`](night-rules.md), R260 to R262), its ground on any park ([`land-by-rule.md`](land-by-rule.md), R263) and what is seen, heard and
held ([`night-face.md`](night-face.md), R264, R265, R271). The rulings are in [`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md);
they are the session's and reversible.

**Play it:** `/?park=compact&attack=door&way=map&night=one` (`sprawling`, `exposed`; `attack=1` from the control room; an island at its cut with
`?islandcut=thin|rich|fenced`; an area of the island with `?areas=1&seed=1&months=30&cut=stables`). In a park you build on the test page
(`?park=compact&way=map&night=one`), B cuts to it.

## Which lines choose it

The game's own cut still plays the night it had. One line changes that:

- `src/game/app/cutNight.ts`: `export const ONE_NIGHT_AT_THE_CUT = false as boolean`. Made `true`, the zoo's cut (`src/game/main.ts`, `toNight`), the
  running zoo's (`src/game/running/runDay.ts`, `toNight`) and a night saved in the browser are the one night, laid in a worker while the builder's
  picture fails. `src/game/app/plainAddress.test.ts` ("cuts to the night it had") holds the line to `false` and is changed with it.
- Not reached by that line: the island's night of the older island day (`src/game/app/islandNightOf.ts`) and an area's (`src/game/areas/startAreas.ts`), which
  have no way into them but the test page's addresses, and take `&way=map&night=one` there.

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
