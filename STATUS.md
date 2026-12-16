# Status

Updated 2026-12-16T20:40Z by the coordinator.

## Playable now

Nothing yet. The repo holds the owner's notes, the design frame and the brief for the mechanics drafts.

## How to run

Nothing to run yet. This section gets the commands as soon as a build exists.

## In flight

- **Stage 1, mechanics drafts.** Five blind drafts, each with its own simulation: four on Claude (builder-first, breach-first, twist-resistance-first, smallest-game-first) and one on Codex. They land under `docs/design/drafts/` when all five are in.
- **Toolchain scaffold.** pnpm, Vite, TypeScript, three.js, vitest and a Playwright screenshot harness, so the asset style stage and the first playable slice can start the moment the mechanics are settled.

## Next

1. Stage 2: three judges, a synthesis into `docs/design/01-mechanics.md`, a referee.
2. Stage 3: the typed contract.
3. Stages 4 and 5: the headless game, then a rough playable build on `main`.

## Decisions you might want to change

- Draft folders are named `seat-a` to `seat-e` so that judges cannot tell the angle or the model from the name. The mapping is in the coordinator's notes and will be written into the drafts' index when they are committed.
