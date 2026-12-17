# Headless play

## Decision (2026-12-16)

With `?headless=1` in the address, the game clock moves only when the headless player calls `window.__dino.step(seconds)`. In that mode the game never reads real time, and each call to `step` draws one frame. Without the flag, the browser's frame loop calls the same `step` with the time since the previous frame.

A scripted run therefore gives the same result on a fast machine and a slow one, and the player can stop the game at any moment to read its state or take a screenshot.

## The `window.__dino` object

The type is `DinoHooks` in `src/contract/hooks.ts`; the app shell (`src/game/app/hooks.ts`) installs it and the tools in `tools/` drive it.

| Member | Meaning |
| --- | --- |
| `ready` | `true` once the game accepts `act` and `step`. |
| `state()` | `{ time, game, screen }`: the clock in seconds, the whole `GameState` (plain JSON) and which screen is up. |
| `view()` | The current screen's view model, exactly what the renderer draws. |
| `act(input)` | A `GameInput` for a discrete act (a builder command, a card's continue) is applied at once and returns its `Advance`. `{ hold: Partial<FirstPersonInput> }` or an operations tick input is held: the next `step` feeds it to every tick, and its presses (fire, flare, choose, a console command) to the first tick only. Returns null for held input. |
| `step(seconds)` | Advances the clock by whole 30 Hz ticks and draws one frame. |

The tech demo keeps its own handle at `window.__tech` (`src/techdemo/main.ts`, `pnpm tech:check`).

## Ways to play a run without a person

- `pnpm play:node [persona] [seed]` plays the whole run in Node through `advanceGame` with the scripted player (`src/core/scripted`), with no browser. It is the fast check that the rules reach an ending.
- `pnpm play:headless [seed] [--player proof|thrillSeeker|careful|twistAware]` builds the game, opens it with `?headless=1&seed=N` and plays the whole run through `window.__dino`. The default seed is 1 and the default player is the proof's own (`tools/proof/player.ts`: section 9's thrill-seeker park as builder commands, the standing orders in operations, and a breach bot that follows the level's tour on the nav grid, holds use at each relay, shoots fodder within 20 m and escapes at the strongpoint). A persona name uses the scripted player's `scriptedInput` instead.
- `pnpm play:headless [seed] --input` plays the paths a person takes first with real mouse and keyboard events (`tools/proof/byHand.ts`): the palette and map clicks for the seed buildings, pens, the walk, views and stations; W, E and the mouse in the pen walks; the console's buttons; Enter on the cards; and W, Shift, E, the mouse and clicks in the breach. `window.__dino` only moves the clock and reads the state to aim the next click. Commands that have no click path yet (`setTier`, `orderStops`, `placeGlass`, `inspect`) go through `act`, and the log says so.

## How `play:headless` plays

The player runs in Node and sees the page's state: each move reads `state().game` through `page.evaluate`, picks a move, and sends it as the same calls a page script makes.

| Act | Calls |
| --- | --- |
| Seed, Series A | `act` with a builder command; a pen walk is `act({ hold })` and `step(1)`. |
| Demo day, IPO | `act` with `continue`. |
| Operations | `act` with a console tick input (one command, then `step(1/30)`); otherwise `step(1)`. |
| Breach | `act({ hold })`, then `step(0.5)`; a shot, a flare or a choice takes `step(1/30)`. |

`yawDelta` and `pitchDelta` in a hold are presses, like `fire`: the session adds them on the first tick of the next `step` only. So a move turns and walks in one call.

The run fails (non-zero exit) on a page error, a console error, a refused input, a flat screenshot, or no ending within 20,000 moves or two hours of game clock. It saves `shots/play/NN-<what>.png` at 960x540: the first screen, each act change, the regulation overlay (pressed with R once two stations stand, r36 and R10), the test ride, the roll call at the bunker door (r66, R5), the headline's first strike, and the ending card (r94). It writes the transcript, every `act` and `step` call in order, to `shots/play/transcript.json`.

**Determinism.** After the run, the transcript is replayed in Node through the shell's own session and loop (`src/game/app/session.ts`, `src/game/tech/loop.ts`, both free of the DOM), and the browser's final `GameState` must equal Node's as JSON. `jsonDiff` in `tools/proof/run.ts` names the first path that differs.

A whole run takes about 1,100 moves; on this machine's software WebGL each move draws one frame, so a browser run takes several minutes. `tools/proof/run.test.ts` plays the same run in Node in about a second.
