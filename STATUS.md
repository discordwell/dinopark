# Status

Updated 2026-12-16T20:50Z by the coordinator.

## Playable now

No game yet. The toolchain is on `main`: an empty game page, an asset viewer page, a screenshot harness and a headless boot check.

## How to run

```
pnpm install
pnpm build          # typecheck and build to dist/ (works from any subpath)
pnpm test           # vitest
pnpm dev            # the game page and viewer.html?asset=demo.crate
pnpm shots          # photographs every registered asset into shots/
pnpm play:headless  # boots the built game headless; will grow into a whole run
```

## In flight

- **Stage 1, mechanics drafts.** Five blind drafts, each with its own simulation: four on Claude (builder-first, breach-first, twist-resistance-first, smallest-game-first) and one on Codex. They land under `docs/design/drafts/` when all five are in.
- **Asset style stage.** Three competing looks from GPT Astra (Codex), each a real rendered pen with one large predator, photographed from the builder view and at eye level. A blind panel picks one.
- **Runtime tech.** Collision, path-finding, the first-person and top-down camera rigs and a fixed-step loop, built ahead of the rules because every rule set needs them.

## Next

1. Stage 2: three judges, a synthesis into `docs/design/01-mechanics.md`, a referee.
2. Stage 3: the typed contract.
3. Stages 4 and 5: the headless game, then a rough playable build on `main`.

## Decisions you might want to change

- Draft folders are named `seat-a` to `seat-e` so that judges cannot tell the angle or the model from the name. The mapping is in the coordinator's notes and will be written into the drafts' index when they are committed.
