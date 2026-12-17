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

## Two ways to play a run without a person

- `pnpm play:node [persona] [seed]` plays the whole run in Node through `advanceGame` with the scripted player (`src/core/scripted`), with no browser. It is the fast check that the rules reach an ending.
- `pnpm play:headless` opens the built game with `?headless=1`, waits for `ready`, saves `shots/play/00-boot.png`, and exits non-zero on a page error or a console error. Unit `proof` extends it to replay a scripted run through `window.__dino` and save a shot of each act.
