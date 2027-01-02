# Headless play

## Decision (2026-12-16)

With `?headless=1` in the address, the game clock moves only when the headless player calls `window.__dino.step(seconds)`. In that mode the game never reads real time, and each call to `step` draws one frame. Without the flag, the browser's frame loop calls the same `step` with the time since the previous frame.

A scripted run therefore gives the same result on a fast machine and a slow one, and the player can stop the game at any moment to read its state or take a screenshot.

## The pages' handles

Each part of the game puts its own handle on the window while it is on the page, with a `step(seconds)` that moves its clock and draws one frame.

| Handle | While | Type |
| --- | --- | --- |
| `window.__run` | the zoo is on the page: `run()` the state, `log()` what the player did, `act(action)` one click as the rules take it, `enter(entry)` anything else he does, `skip(ticks)`, `screenAt(cell)` | `RunHooks`, `src/game/running/runGame.ts` |
| `window.__control` | an animal is out and the control screen is up | `ControlHooks`, `src/game/control/controlScreen.ts` |
| `window.__areas` | the island | `AreasHooks`, `src/game/areas/areasGame.ts` |
| `window.__dino` | the night and its ending card | `DinoHooks`, `src/contract/hooks.ts` |

`tools/save-check.ts` goes through all of them, one after the other.

## The `window.__dino` object

The type is `DinoHooks` in `src/contract/hooks.ts`; the app shell (`src/game/app/hooks.ts`) installs it for the night, and the tools in `tools/` drive it.

| Member | Meaning |
| --- | --- |
| `ready` | `true` once the game accepts `act` and `step`. |
| `state()` | `{ time, game, screen }`: the clock in seconds, the whole `GameState` (plain JSON) and which screen is up. |
| `view()` | The current screen's view model, exactly what the renderer draws. |
| `act(input)` | A `GameInput` for a discrete act (a card's continue) is applied at once and returns its `Advance`. `{ hold: Partial<FirstPersonInput> }` is held: the next `step` feeds it to every tick, and its presses (fire, choose, a turn) to the first tick only. Returns null for held input. |
| `step(seconds)` | Advances the clock by whole 30 Hz ticks and draws one frame. |

The tech demo keeps its own handle at `window.__tech` (`src/techdemo/main.ts`, `pnpm tech:check`).

## Ways to play without a person

- `node tools/play/running.ts` plays the zoo, `node tools/areas/table.ts` the island and `node tools/play/one-night.ts` the night, in Node, by scripted players and with no browser. See [tools/play/README.md](../../tools/play/README.md).
- `node tools/areas/host.ts` plays the same islands twice, the beds and the seats counted by hand and seen to by the hotel manager (R422): presses, guests and money by day.
- `node tools/areas/hands.ts all` lays, moves and sells everything of every tray in every kind of zone with the pointer, as a player does, and ends with what cannot be done by hand; it builds the page first.
- `node tools/areas/asRead.ts zoos 3` and `isles 3` (after `pnpm vite build`) press what is on the page as a person does, from twelve places, and hold what stood on it as it was chosen against what stands on it on arrival and what the press did. Advice for a release: one zoo and one island take a few minutes. `tools/areas/deadRules.ts` lists rules of style that are beaten wherever they should count.
- `node tools/areas/twoRules.ts prices|back isles|zoos 1-12` asks the built page, by its own buttons and pointer, whether the price said first is the price paid, and whether Escape is one step back that costs nothing; build first.
- `node tools/areas/threeRules.ts moves|numbers|stands isles|zoos 1-12` asks it three more things: whether the view, a list or a card moves back that the player has moved himself; whether a promised number is the one at its place and the one that comes of it; and whether the ground shows where a thing may stand, and a refusal names what is in the way.
- `node tools/areas/threeRules.ts still isles|zoos 1-12` opens every card, window and tray with the clock standing and counts what of it moves, or is covered, in its first five seconds with nobody pressing; `--only=shield` or an animal's name asks one of them. `tools/areas/still-shots.ts` photographs such a card of two builds.
- `node tools/areas/threeRules.ts so isles|zoos 1-12` holds what the page says against the rules by trying (the goal, the crowds, the threat, a wish, walls, fields, rooms, sums). It and every other rule of that family can be asked of games that players have kept (`games all --games=DIR`), and of scripted ones with rides and breeding in them (`--rides`). `tools/areas/trueShots.ts` photographs the places of 2027-01-02 in those games, of any build.
- `node tools/play/runningShots.ts` plays a scripted player's zoo again on the built page, entry by entry at its own ticks, and photographs its moments.
- `node tools/save-check.ts` (`pnpm check:save`) leaves the built game in the middle of each part by a reload and goes on from there.
- `node tools/proof/hand.ts <url> --step` lets an agent play the page tick by tick ([notes/play/HOW.md](../play/HOW.md)).
- `pnpm play:node [persona] [seed]` plays a run of the first builder's rules to its ending through `advanceGame`. No page builds by those rules any more; the night they end in is the game's.

**Games the tests share.** In a test run what a scripted player has made (`playIsle`, `landingZoo`) is played by the first file that asks for it and kept for the others in `node_modules/.cache/plays`, under all the code of the rules: a changed rule plays anew (`src/testing/playsKept.ts`, `RULES`). Within one file the second asking plays it, so a test that compares two plays still compares them.

**Determinism.** The rules give the same bits in Node and in the browser (`src/core/geom/exactMath.ts`), so a log played again in Node must end in the page's own state. `jsonDiff` in `tools/proof/run.ts` names the first path that differs.
