This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: the mammoths land

Goal: Dinopark's first half is a bright isometric park builder. Late in it a letter arrives: "The Ice Age. Mammoths land in ten days. Mark out their ground." The player stakes that ground plot by plot (`prop.plot`), a night interrupts, and "afterwards it is morning in the same park ... the mammoths still land" (04 section 8). Today nothing ever lands: a stranger who played on after the night found "a diorama with a wallet". A ruling (R138 in `docs/design/03-rulings-from-the-owner.md`) now makes the open park go on to the day the mammoths arrive on the ground the player marked, as one pen like any other. That arrival is the last picture of the first half and the reward for going on after the night: it should be the happiest frame in the game. The owner on the builder: "bright ... not quite cartoony but it's visually clean. It looks like a happy fun place to live in with lots of bright colors". No glitch art, no corrupted-image noise, no random pixel garbage. Do not copy any existing game's assets, icons, interface or look.

Read first: `docs/owner-notes.md` (a `[...]` marks something set aside: do not design for it), `docs/design/04-builder-core.md` section 8, R138, `docs/art/looks/brochure.md` (your packet: the limits, "Signs and the hand", "The morning after" and "Making another asset"), how the other animals stand in their pens (`src/assets/looks/brochure/assets/animal.*.ts`, and the builder's frames in `docs/play/builder/` and `docs/play/morning-l/`), and `prop.plot` as you made it.

## What to make, most important first

1. **`animal.mammoth`**: a woolly mammoth in the kit's own hand, for the builder only (it never appears in the night, which is over when it lands: say so in the contract's `what`). A new contract entry in `src/contract/asset-names.ts` with the other animals: true size (about 3.2 m at the shoulder), pivot `base`, the same day clips as the other large herbivores of the builder (stand, walk, eat). It must read as a mammoth at the park's widest zoom, where an animal is a few pixels: the dome of the head, the tusks' curve and the long coat's colour against the ground carry it. A herd is four to six, one of them a calf: make the calf a variant, not a second asset.
2. **Their ground.** The staked plots become one pen. Give the game what it lays there, in the pen kit's terms: the ground of a cold steppe (pale grass, patches of snow, a frozen pool where another pen has its pond) that sits beside the park's green pens without looking like another game, and whatever of fence and gate differs, if anything. It must tile over a ground of any size from 9 by 3 cells to 9 by 9 (the core lane fixes the size; plots are 3 cells a side and there are seven). Keep every existing asset's name, size, pivot and footprint; add variants or new names.
3. **The sign and the icon.** The gate sign's animal mark for the mammoth, in the family of the other gate signs, and a 36 px icon for the strip and the card beside `icons.plot`. Neither is ever in the palette.
4. Only if the three are finished and photographed twice: the one card that says they have landed, as a picture area for it (the words are the builder lane's), in the hand of the last card's seals.

Nothing of this may be reachable before the night in the game: no palette entry, no preloaded picture a player could see, no name in a tooltip. Say in your notes anything in the kit that would show it early (a shared atlas page drawn on a loading screen, a looks page linked from the game).

## How to work

- You are in a worktree on your own branch (`art/mammoth`); commit as you go, do not push. Change assets and the kit under `src/assets/looks/brochure/` and your proof pages, and `src/contract/asset-names.ts`. Do not edit `src/game/`, `src/level/` or `src/core/`: the builder and core lanes work in them now. What the game must do goes in your final notes and in the packet under a new heading "The mammoths land", precisely enough to implement without asking you: each name, its variants and what each means, pivot, and where on the ground the game lays it.
- Keep the limits in the packet; say the triangles and calls of the widest day frame with the mammoth pen in it, before and after.
- **Photographs** on a proof page `look-mammoth.html` at 1280 by 800 from the game's opening camera: a park of ten pens with the mammoth ground among them, herd on it, at the widest zoom and at the closest; the same ground one day earlier as staked plots (for the before and after); the gate sign beside two other pens' signs; the icon at true size beside `icons.plot`. Put them in `docs/art/looks/brochure/mammoth/` with a short `review.md` (per item: what you made, what is still wrong). A second pass from your own photographs is required every time: look at each as a stranger told nothing (cover the caption: which pen is new? what animal is it? does it belong to this park?), fix what fails, and photograph again.
- `pnpm typecheck` passes, and `pnpm vitest run src/assets src/contract tools/look-cost` passes, before you finish.
- This machine also runs other work: run one render at a time.

Your final message, at most twelve lines: each item in one clause, names and variants added, what the builder lane must now do (one line each), the frame cost before and after, what you are least happy with, and the commit.

This message is from the Dinopark coordinator agent, not from the owner.
