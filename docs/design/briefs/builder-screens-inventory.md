# What of the builder's screens survives 04

Written 2026-12-18 by the builder lane (round eleven) from `docs/design/04-builder-core.md`, on
lane/builder at the commit that adds this file. The rule is 04's section 10: kept are the site,
pens, species, fences, the hand, sirens and their answers, the advisor, the funding rounds and the
bridge, contain or escape, the purple glow on the control room, the whole night and its opening,
and all art; deleted is the walk as an ordered tour and everything scored on its order (stops,
loops, reveal, finale, lull, walk-back, the fear band), and any builder system that serves no star,
scene, section of the Act or round's demand. The default is to go.

Nothing here is deleted yet. The site serves the old builder until the new rounds have screens,
and it serves one game, never two behind a switch.

**Counts.** By file (28: the 26 source files of `src/game/builder/`, the console, the cards; each
test goes with its file): **12 stay as they are, 14 stay with a named change, 2 go.** By system
inside the two big screens (the 37 rows of the second table): **12 stay, 11 change, 14 go.**

## By file

| File | Verdict | What changes, or what reads it |
|---|---|---|
| `advisor.ts` | stays | The portrait and one line at the bottom. Its line comes from the new core's `advise` (one need at a time, 04 section 10) in place of `view.advice`. |
| `builderScreen.ts` | changes | Most of what it holds changes or goes; by system in the next table. What stays is its frame: the top bar, the palette, the tip beside the pointer, the card a click opens, the advisor, the scene underneath. |
| `crowd.ts` | stays | Small people in one batch. |
| `danger.ts` | **goes** | R93/R94 drawn: the week's breakout chance as a red ring (`chanceRing`, `escapeMark`), the hand's "Risk +$M" (`riskNote`), the value's moves (`moveNote`) and the Series B moment (`seriesBCard`). 04 has no week's chance and no value: a breakout is a bill on the day it happens (section 3.10) and the round's money arrives with its party's letter. Read by `builderScreen.ts` (`riskNote`), `penLines.ts` (`escapeMark`), `consoleScreen.ts` (`moveNote`, `seriesBCard`). |
| `dayPens.ts` | changes | The painted plaque becomes art/signs' gate sign (picture, name, 0 to 3 stars, one lack icon); the closed-eye pennant becomes the `path` lack. The deck's food by diet stays: the deck is the pen's front (art/back's `penEnds`). The gate moves from "the side facing the walk" to the pen's turned front. |
| `dayPlan.ts` | changes | Adds the keeper lanes and yards (art/back's `lanePieces`, `yardPieces`, `fence.service`) beside the guest path; the path's cells come from the new park's path set instead of `park.walk`. |
| `exhibits.ts` | changes | Each exhibit is laid knowing its turn, so the habitat's back bank and the keeper gate (`gate.keeper`) sit at the back. |
| `figures.ts` | stays | A number that moved and its cause; the bar's second number becomes guests a day (see the top bar below). |
| `flutter.ts` | stays | The flags. |
| `glide.ts` | stays | The view's glide between framings. |
| `groundLabels.ts` | changes | The `stop` and `pen` names go from `NAMES` (no stops; the gate sign names a pen). `dayLabel` stays: the day's one number on its cell, which becomes the breakout's bill. |
| `island.ts` | stays | The island under the park. |
| `isoPointer.ts` | changes | R85's drag that lays a walk (`draws`, `onDraw`) goes: "The player never has to draw a path". Pan, zoom and the hover stay. |
| `panels.ts` | changes | The stylesheet loses the stop table, the gauge, the chips and the risk ring; `staffCard`, `money`, `esc`, the panel and overlay stay. |
| `parkPicture.ts` | stays | The night's paper map ("The map in the player's hands rings every station and armoury they built", 04 section 7). |
| `penLines.ts` | changes | The hover line and the card become the gate sign's facts in words only where a picture cannot carry them: the name (click to rename, 04 section 10), the stars, the one lack. Out: the awe and menace bars (`barLegend`), hunger with what it smells (`preyOf`), R39's mended defect (`mendLine`, `mendAt`), "No viewing point sees it". |
| `pick.ts` | changes | A click waits for the view whose ghost carries its command: stays. Its drag path for the walk goes with R85. |
| `roam.ts` | changes | The amble stays. `feedingPose` (R50, the diplodocus fed by hand) goes with R50's beat unless the front's deck keeps hand-feeding; also read by `src/lookspage/day-pens/photo.ts`. |
| `sightline.ts` | **goes** | Hides trees between the camera and an animal held for R36's arrival beat, which goes. Read by `topDownScene.ts` (`posed`). |
| `snapshot.ts` | stays | The last picture of the park, for the cards. |
| `still.ts` | stays | Still against moving entities. |
| `tipAt.ts` | stays | Where the tip stands beside the pointer. |
| `topDownScene.ts` | changes | Stays as the one scene of the builder and the console. Changes: the held pose (`posed`, R36) goes; R39's seat reach becomes the control room's watch (s.4: it halves the breakouts of the pens beside it); the guests walk the path's cells and stop at fronts instead of looping a tour with stops; the hand's lines (gold to what a spot sees, red to what spoils it) and the laid path and lane are drawn here from art/signs' pieces. The coverage of `stationReach` stays (s.7). |
| `viewed.ts` | stays | The ground the view shows, for the sound. |
| `walkLife.ts` | changes | The kiosks, beds and flags line the guest path only, never a keeper lane. |
| `wayIn.ts` | stays | The way in and the hall's first frame. |
| `console/consoleScreen.ts` | changes | By system in the next table: the siren and its answers stay; the value's moves and Series B's moment go; the Numbers become the round's demand. |
| `app/cards.ts` | changes | Demo day's card (thrill against the needed) goes: Seed ends on its party's verdict in guests a day. The bridge card, the IPO bell and the ending stay. |

## Inside the builder and the console

| System | Where | Verdict | Why, or what replaces it |
|---|---|---|---|
| The round's name on the bar | builder | stays | |
| Cash on the bar | builder | stays | Money is what you spend (04 section 2). |
| Thrill or Value of the goal on the bar | builder | **goes** | Replaced by the one sentence: party, number, day, and the number so far ("Guests today 540 of 800"), on art/signs' strip. |
| The main button, gold when next, shut with the part it waits for (R98) | builder | changes | Stays as the button; what it does becomes "run the day" (04 rounds run days to a deadline), its picture the one need. |
| Palette group Animals | builder | changes | Stays; the part is turned before it is placed (a key and the wheel's press), and each tile shows the crowd the animal draws in place of the awe and menace bars. |
| Palette group Viewing (platforms, decks, glass) | builder | **goes** | The viewing spot is a pen's front, laid with the pen. Read by `HINT` (`demoView`, `walk`, `view`, `walkLoop`, `deck`, `look`) and the advice keys behind it. |
| Palette group Fences | builder | stays | Wire, electric, moat (s.9). |
| Palette group Security | builder | changes | Stations stay (s.7); certifying an armoury and its weapons join (s.11). |
| Palette group Buildings | builder | changes | The keeper yard and the staff shelter join; the command center is the one control room (s.4). |
| Palette group Tools (remove) | builder | changes | Remove becomes sell (half the animal's price) and move ($1M), 04 3.9. |
| The animals' bar legend (`ANIMAL_BARS`) | builder | **goes** | No awe or menace in 04. |
| The tool card (how a part is placed, Put down) | builder | stays | |
| Coverage while a station is in hand (R) | builder | stays | s.7, measured in a straight line on the plan; the owner's sentence stays its text. |
| The Numbers drawer: the gauge and "Would add most" | builder | **goes** | "There is no second meter" (04 section 2). |
| The Numbers drawer: Fear and Guests chips | builder | **goes** | The fear band goes; guests a day is on the bar. |
| The Numbers drawer: Walk order (stops, up and down) | builder | **goes** | The ordered tour. Reads `view.stops`, `orderStops`. |
| The Numbers drawer: All of it (appeal, ticket, revenue, multiple, valuation, lines) | builder | **goes** | Reads `view.ratings`. |
| The tip: price, or why not | builder | stays | The refusal's reason comes from the new core's `Refusal` codes. |
| The tip: Thrill, Value, "once seen", Risk | builder | **goes** | Replaced by one number, the change in guests (04 3.8). |
| The tip: which pen a viewing point faces | builder | **goes** | No viewing points of their own. |
| The ghost's cells, green or red | builder | stays | |
| The ghost's spur and R78's `fits` overlay | builder | changes | Become the laid path and lane before the click (`preview().laid`), in art/signs' ghost pieces. |
| The station's card (R37, who works there) | builder | stays | The night's people; "the lost are named at their stations" (04 section 8). |
| The pen's card | builder | changes | Name (click to rename), stars, the one lack; nothing else. |
| R39: occupy another command center ("Move in"), its reach, the near seat's lines | builder | changes | One control room; its purple glow stays (04 section 10); "Move in" goes with the second center. |
| R36: the first large predator's arrival beat and the owner's "underwhelmed" line | builder | **goes** | Serves no star, scene, section or demand. The owner's lines are his words; the core lane keeps them in `advisor.ts` data, so where they are said again is a ruling. |
| R50: the first animal fed by hand, its beat and the owner's "expect" line | builder | **goes** | As R36. |
| Arrival lines by species, reaction lines | builder | changes | Fewer: the advisor says the one need; reactions only to a star earned or lost and a scene completed. |
| The walk tool's drag and Trim (R85) | builder | **goes** | Paths lay themselves. |
| Guests walking a looped route with stops | builder | changes | Guests walk the path to the fronts. |
| The lab's keepers, the entrance staff | builder | stays | Keepers move to the lanes once lanes exist. |
| The siren: stun or lethal, the station sent, the team walking (R9, R70) | console | stays | "sirens and their answers ... contain or escape" are kept. The bill grows with the team's walk (04 3.10). |
| The day clock and its speeds (Pause, Play, Fast) | console | changes | Stays if a day keeps running in ticks with sirens to answer; becomes one "run the day" if a day is `runDay`'s whole (open question 2). |
| The value's moves with their causes | console | **goes** | No value. |
| Series B's moment | console | **goes** | Each round opens with its party's letter (art/signs). |
| The day's report line and its number on the ground (R68) | console | stays | The number becomes the day's breakout bill or guests. |
| Rebuild between days | console | stays | Building between days is the game. |

## The plan for Seed and Series A (round twelve), from the core lane's functions

What the core lane has published by 07:10Z: `d28f3f61` on lane/core, "04's rules as a pure model
with three scripted players (first cut, untuned)", in `src/core/frontback/` with its numbers in
`src/core/data/frontBack.ts`. No line in `asks/builder.md` yet and no `docs/design/core-account.md`;
its step 4 (the screen's pure functions) is not done. What exists that a screen can read:

- `reading(park): ParkReading` (hand.ts): per pen `stars`, `seen`, `kept`, `keeperSteps`,
  `spoiledBy`, `scenes`, `lack: 'path' | 'bowl' | 'eye' | null`, `guests`; for the park `guests`,
  `counted`, `breaches`.
- `preview(park, action): Preview` (hand.ts): `priceM`, `laid: { path, lane }`, `stars`,
  `guestsDelta`, `spoiledBy`, `spoils`, `feeds`, `scenes` ("Hunters 2 of 3"), or `refusal`.
- `advise(park): Need` (players.ts): `section | bowl | animal | no-room | eye | open`.
- `runDay(park): { park, report: DayReport }` (day.ts): guests, counted, takings, upkeep,
  `breakouts: { pen, steps, billM }[]`, `verdict`.
- `act(park, action)` (actions.ts): pen (with `turn` and `fence`), building, move, sell, fence,
  certify, rename; `ROUNDS[round]` gives party, guests asked, days.

### The screen's types

The screen reads one value a frame, made from those functions by a view function in the core
lane's folder (its step 4). These are the types round twelve asks for; field names follow the
core's own.

```ts
/** The builder of 04, one frame. Every word on screen is in here; nothing else is drawn as text. */
interface FrontBackView {
  /** The top strip: the party's mark and the demand, e.g. Welfare Board, 450, day 5, 210 so far. */
  readonly demand: { readonly party: PartyId; readonly guests: number; readonly byDay: number; readonly today: number; readonly counted: number; readonly day: number }
  readonly cashM: number
  /** Per pen, everything its gate sign carries (art/signs' gate sign: picture, name, stars, one lack). */
  readonly signs: readonly { readonly pen: number; readonly species: SpeciesId; readonly name: string; readonly stars: 0 | 1 | 2 | 3; readonly lack: Lack; readonly front: number; readonly back: number }[]
  /** The two sets of cells that lay themselves, for the ground (art/back's lane pieces beside the path). */
  readonly path: readonly number[]
  readonly lane: readonly number[]
  readonly buildings: readonly { readonly kind: BuildingKind; readonly corner: number; readonly turn: Turn }[]
  /** The part in hand over a cell, turned: what the click would do, or why not (preview, worded). */
  readonly hand: HandView | null
  /** The advisor's one need, as a picture (the palette row or the pen it points at) and at most one short line. */
  readonly need: { readonly need: Need; readonly line: string }
  /** The parts of this round's palette: a round shows only what it has introduced (04 section 5). */
  readonly palette: readonly { readonly part: PartId; readonly priceM: number; readonly crowd?: number; readonly affordable: boolean }[]
}

type HandView =
  | { readonly ok: true; readonly priceM: number; readonly laid: Laid; readonly stars: 0 | 1 | 2 | 3 | null; readonly guestsDelta: number; readonly sees: readonly number[]; readonly spoiledBy: readonly number[]; readonly feeds: readonly number[]; readonly spoils: readonly number[] }
  | { readonly ok: false; readonly why: string; readonly cell: number | null }
```

`PartyId` and `PartId` do not exist yet: `ROUNDS[i].party` is a sentence, and a part is an
`Action` without its cell. The ask to the core lane is below.

### What is on screen in Seed and Series A, and in how many words

The owner, twice: "There's way too much text." The target is the round's words countable on one
hand of the bar plus one line of the advisor, against the 22 to 36 words a frame counted in rounds
seven and eight.

| Element | Seed | Series A | Words | Astra's piece |
|---|---|---|---|---|
| The top strip: party's mark, the number so far against the number asked, the day | founders, 100 a day by day 2 | Welfare Board, 450 by day 5 | about 6 ("Day 2 · 60 of 100 guests") | art/signs: the letter's strip and each party's mark |
| The letter when a round opens | the founders' | the Welfare Board's | one sentence, the party's | art/signs: the six letters |
| Cash and the main button | yes | yes | 2 to 3 | (as now) |
| The palette: Animals; Buildings | animals only | the keeper yard joins | names under pictures | art/back: `building.yard` for the yard's tile |
| The hand: ghost, laid path (and lane), price, stars, guests change | path only | path and lane | 2 numbers | art/signs: ghost path and lane pieces, star preview; art/back: lane pieces |
| Gate signs: picture, name, stars, one lack | Seen (1 star), lack `path` | Kept (2 stars), lack `bowl` | the name only | art/signs: the gate sign with its star clip; art/day-pens' plaque until it lands |
| The pen's front and back on the ground | the front (deck, gate sign) | the back (keeper gate, lane, yard) | none | art/back: `gate.keeper`, `penEnds`, `lanePieces`, `fence.service`, `yardPieces` |
| Red and gold lines | no (Unspoilt is Series B) | no | none | art/signs: from Series B |
| The advisor | the one need | the one need | one line | (as now) |
| A day's end | guests, the verdict | guests, a breakout's bill by steps walked | one line | (as now) |

Seed needs art/signs' strip, letter and gate sign (stars 0 to 1, the `path` lack), the ghost path;
art/back's deck as the front. Series A adds art/signs' `bowl` lack and second star, the ghost lane;
art/back's keeper gate, lane and yard. Neither needs the red or gold lines or the scene banner.

### After Series A, while the later rounds have no screens of their own

The coordinator's intent: every round plays in the new rules, with plain screens for what is not
yet drawn. What that means, round by round, and what it costs:

- **Series B (Unspoilt).** The third star and the crossed-eye lack are on the gate sign already;
  the hand's red line is art/signs' piece, so with it this round is nearly free. Without it the
  crossed eye shows the fault and the click is not explained before it is made: the stranger's
  question "why did it lose a star" has no answer on screen. Cost: one round's red line, about a
  day of the builder lane once art/signs is merged.
- **The licence (the Act).** Stations, the control room and the shelter are buildings the palette
  already places; the Act's sections arrive as stamped letters (art/signs). A plain screen here
  is the letter's sentence and the coverage overlay that exists. Certifying an armoury is a
  button on a station's card. Cost: the armoury and the shelter have no day art of their own
  until art/back's variant 36 and a shelter asset; they would stand in as a station and the
  strongpoint.
- **The headline (scenes, the tyrannosaur).** The banner is art/signs'; without it a plain label
  over the spot ("Hunters 2 of 3") is the cheapest honest form, and it is text the owner did not
  want. Cost: words on the map for one round.
- **IPO and the cut.** The Ice Age project and the staked plot are not drawn anywhere yet
  (art/signs' fifth item, only if time allowed). Until then the cut has to come at the bell as
  today (04 8.4, its fallback), which is the old game's ending and keeps the night's door open.
- **The night from a new park.** The breach generator takes the old `ParkState`. Until the core
  lane's step 5 converts an `FbPark` to it (or the gameplay lane reworks the generator to 04
  section 7), the published game after Series A cannot reach the night from a new park at all.
  This is the largest cost of "every round in the new rules": the test door's reference parks
  and `cutAt` stand on the old state, and a game whose builder is new and whose night is old has
  no path between them. One game, never two behind a switch, means the old builder cannot be
  kept for the rounds that have no screens.

So the honest order is: Seed and Series A drawn; Series B to IPO on plain screens from the same
view (the gate sign, the strip, the letters, the existing coverage and cards), the cut at the
bell; and the site does not change to the new builder until the conversion to the night exists,
because a published game that cannot reach its own second half is worse than the old one.

### Open questions

1. Who words a refusal and a need: the core lane's comments name a `screen.ts` that does not
   exist yet. The builder lane can word them, but then the scripted players and the screen can
   drift. Asked of the core lane.
2. Does the day still run in ticks with sirens a player answers, or as `runDay`'s whole day with
   breakouts settled by the bill? 04 keeps "sirens and their answers"; the core's first cut has no
   choice in a day. The console's one surviving system depends on it.
3. Is the deck the front of every pen (art/back draws "a pen's public deck opposite a keeper
   gate"), and does hand-feeding (R50) survive as the deck's use, or go?
4. One control room or several: R39's occupy-another-center has no place in 04's section 6
   ("operated from a control room"); the glow stays.
5. The owner's three advisor lines (dated in `src/core/data/advisor.ts`): two were said by the
   beats that go here (R36's arrival, R50's feeding). Where they are said in the new builder is a
   ruling for the coordinator.
6. The site's paper is 50 m a cell in the new core (`FB_SITE.cellPaperMetres`) and 24 m a cell in
   the world the art and the night are built at. The screen draws at 24 m; the Act measures 500 m
   as 10 cells. Confirm that the 24 m world stays and only the ruler is paper.

## For round thirteen: what the later rounds still need on screen (round twelve, step 5)

Since round twelve the plain address plays Seed and Series A on the new core and cuts to the night
after Series A's verdict (`CUT_AFTER_ROUND` in `src/core/view/fbFlow.ts`; the test door's parks
follow it). Moving the cut back to the IPO needs the rounds below on screen. Shortest first:

1. **Series B (Unspoilt): the hand's red line.** The palette, the letter, the strip and the gate
   sign's third star already show; the hunters come into the palette and the owner's "Personally I
   recommend..." line is wired to them (`ownerMoment`). Missing: the red line from a spot to what
   spoils it (`handPreview`'s `spoils` is drawn only from Series B and was never seen played), and
   the sign's crossed eye means "no lack" today because the kit picks the pennant by stars (asked
   of art, 08:25Z). About half a day.
2. **The IPO and the cut: one card.** The Ice Age project and the staked plot are not drawn; the
   cheapest honest IPO is the round's verdict card with the investors' number and the button that
   is the cut (the verdict's click already holds the mouse). Then `CUT_AFTER_ROUND` moves to the
   last round. About half a day once the rounds before it play.
3. **The headline (scenes, the tyrannosaur).** A scene is three species sharing a mark; the
   advisor names the need and the hand shows the change in guests, but nothing on the plan says
   which pens make a scene. Without art/signs' banner, a plain label over the spot is the cheapest
   form, and it is text. "Underwhelmed?" is wired to the first large predator, a beat after
   (`FB_VIEW.ownerBeatSeconds`). About a day.
4. **The licence (the Act).** The palette must open the control room, the shelter and the
   stations, certify an armoury (a button on a station's card), and draw the Act's sections as
   letters (art/signs' stamps) with the coverage overlay that exists in `topDownScene`. The
   shelter and the armoury have no day art of their own yet. The night today gets its control room
   and shelter from the conversion; once the licence plays, they come from the player's park.
   The largest: two days, and an art ask.

Before those, from step 4's frames (docs/play/builder/13-seed-a/README.md), shortest first, each
under an hour:

- The breakout is not drawn: during a siren the animal stands in its pen, so a stranger cannot tell
  why they must choose Stun or Lethal. Draw it at its fence or outside its gate while the card is up.
- "Bramble: ★★" (a star earned) does not say it is a pen's name: put the species' picture before it.
- The strip's guests before a day are a forecast, and a stranger reads 128/100 as already met.
- The R tile (the turn picture) does not say "turn".

The stuck nights are fixed: core's 434ea2fb ends all 24 of the scripted players' nights after
Series A (the coordinator's gate of 8731e47d: batch 24 of 24). Core's 005ad657 sounds a siren on
Series A's first day when no die did, so every player now meets the card.
