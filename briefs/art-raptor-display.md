This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: a raptor's warning is a raptor's

Goal: Dinopark's second half is a first-person night in the park the player built: "basically horror", in "low-poly PS style visuals". The owner's rule for what hunts you there: "the hostile dinosaur pool to draw from the pool of dinosaurs in your park". A cold player whose park held one velociraptor and no dilophosaurus wrote of their night: "red neck frills spread", and then that most of what attacked them were dilophosaurs, and that the rule looked broken. The rules were right and the picture was wrong: your velociraptor's night warning (`warningDisplay` in `src/assets/looks/brochure/runners.ts`, about line 421, and `motion.ts` about line 170) fans red quills sideways from the cheek, 1.83 times wider at night, and from the front it is a frill. The warning is the best-read tell in the night (three cold players fired on it and killed with one round) and must stay exactly as readable. This batch gives each of the two pack hunters a display that is its own, so that a player names the animal rightly from its outline alone.

Read first: R165 in `docs/design/03-rulings-from-the-owner.md`; your packet `docs/art/looks/brochure.md`, the rigs' clip lists and "The second fight" (your `warn`, `rise`, `mourn` all raise the display); `docs/play/first-half-u/frames/331.jpg` and `docs/play/breach-w/` (frames of the warning as two cold players met it: one wrote "dilophosaur", the other "raptor ... with its red crest up"); `src/core/data/look.ts` (`FAR_SHAPES`) for where an animal becomes a far shape.

## What to make

1. **The velociraptor's display**: a narrow crest of quills raised up and back along the skull and the nape, tall rather than wide, flushing red as it rises, with whatever second sign makes it read from the side as well as from the front (the tail's tip, the arms' feathers: choose, and say why). No fan spread sideways from the cheek or the neck in any clip. It must be as loud at 15 m as today's: measure today's display first (red print pixels and the outline's width and height at 7, 15 and 24 m in the night's light), and match or beat it in area while changing the shape.
2. **The dilophosaurus's display** stays a frill round the neck, with its twin head crests; check that nothing in its clips could be taken for the raptor's new crest, and widen or round it if that is needed to keep the two apart.
3. **Every clip that raises a display** on both rigs (`warn`, `rise`, `mourn`, the strike's last second, and any other you find) carries the new shapes, and the far shapes at 24 m and beyond keep the difference if an outline that small can.
4. **The test that guards it**: a check beside your others that renders both animals' warning outlines from the front at 15 m and fails if the raptor's is wider than it is tall or the dilophosaur's is taller than it is wide (or a better measure of the same thing: say which and why).

## How to work

- You are in a worktree on your own branch (`art/raptor-display`); commit as you go, do not push. Change assets, rigs and the kit under `src/assets/looks/brochure/` and your proof pages. Do not edit `src/game/`, `src/level/` or `src/core/`: other lanes work in them now. If the game must change anything to show the new display (a parameter it passes, the 1.83 it applies at night), say so in your final notes and in the packet under a new heading "A raptor's warning", precisely enough to implement without asking you.
- Keep the limits in the packet. Say what the change adds to the rigs' size.
- **Photographs** on a proof page `look-raptor-display.html`, into `docs/art/looks/brochure/raptor-display/` with a short `review.md`: the old and the new velociraptor warning and the dilophosaur's, side by side, from the front, three-quarters and the side, at the night's print size from 7 m, 15 m and 24 m in the night's light; then each as a black outline only. A second pass from your own photographs is required: cover the captions and name each animal from each outline as a stranger told nothing would; fix what you name wrongly or slowly, and photograph again.
- `pnpm typecheck` passes, and `pnpm vitest run src/assets src/contract tools/look-cost` passes, before you finish.
- This machine also runs other work and is busy: run one render at a time. Kill only processes you started, by PID.

Your final message, at most ten lines: what each animal's display now is in one clause, the measured area and outline before and after at 15 m, what the game's lanes must do (one line), the size added, what you are least happy with, and the commit.

This message is from the Dinopark coordinator agent, not from the owner.
