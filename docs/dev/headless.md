# Headless play

## Decision (2026-12-16)

With `?headless=1` in the address, the game clock moves only when the headless player calls `window.__dino.step(seconds)`. In that mode the game never reads real time, and each call to `step` draws one frame. Without the flag, the browser's frame loop calls the same `step` with the time since the previous frame.

A scripted run therefore gives the same result on a fast machine and a slow one, and the player can stop the game at any moment to read its state or take a screenshot.

## The `window.__dino` object

| Member | Meaning |
| --- | --- |
| `ready` | `true` once the game accepts `act` and `step`. |
| `state()` | A snapshot of the game for the player to read. For now it is `{ time }`, the clock in seconds. |
| `act(input)` | One player input. It does nothing yet. |
| `step(seconds)` | Advances the clock by `seconds` and draws one frame. |

`pnpm play:headless` opens the built game with `?headless=1`, waits for `ready`, saves `shots/play/00-boot.png`, and exits non-zero on a page error or a console error. Later stages extend it to play a whole run.
