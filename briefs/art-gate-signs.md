This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: three kinds on a gate sign, and a post that says "this way"

Goal: Dinopark's first half is a park seen from above, "almost 2D isometric", "bright", "visually clean", "a happy fun place to live in with lots of bright colors"; its second half is a first-person night in the same park, "basically horror", in "low-poly PS style visuals". Two small things a cold player could not read. First, by day: each pen's gate carries a sign with a portrait of what lives there, and a player who built three pens could not tell the gallimimus, the velociraptor and the dilophosaurus apart on their signs: all three "read as one running theropod at the map's zoom". Second, by night: the lit way the player follows is marked with ordinary park lamps, which say "park" and not "this way". No glitch art, no corrupted-image noise, no random pixel garbage. This is an original game: do not copy any other game's creatures, props, interface, palette layouts or any other specific asset.

Read first: the look lane's ask, quoted whole below; your packet `docs/art/looks/brochure.md` ("Making another asset", and what it says of signs and of the night's props); the sign as drawn now, `gateSign` in `src/assets/looks/brochure/signs.ts`, and where its portrait comes from (`residentOrder`, `wildlife.ts`); the palette's icons that already tell the kinds apart, `src/assets/looks/brochure/ui/icons.ts`; the frame the player saw, `docs/play/whole-y/frames/101.jpg` (three pens named Sorrel, Fennel and Basil).

## What to make, most important first

1. **A portrait for every kind that reads at the sign's size on the map.** At the map's ordinary zoom and one step out, a person told nothing must name each kind in the park's list from its gate sign alone, and tell any two apart: the dilophosaurus by its crests, the velociraptor by its sickle claw and low carriage, the gallimimus by its long neck and small head, and so for every other kind the kit holds (the large ones by frill, plates, neck or sail). A head-and-shoulders or whole-body pose is yours to choose per kind; the coat the player painted must still show on it. Keep the sign the same size and the same cost class.
2. **The way's own post, for the night.** A plain post for the lit way's marks (today `prop.lamp` with a banner): it must read as "the way goes here" from 30 m in the dark and as a different thing from a park lamp at 8 m, with its light low and warm so that it does not flatten the dark around it. One asset, the night's variant; a day variant only if it costs nothing.

If time runs short, item 1 finished and photographed twice is worth more than both begun.

## How to work

- You are in a worktree on your own branch (`art/gate-signs`); commit as you go, do not push. Change assets and the kit under `src/assets/looks/brochure/` and your proof pages, and `src/contract/asset-names.ts` if a name is added. Do not edit `src/game/`, `src/level/` or `src/core/`: other lanes work in them now. What the game must do goes in your final notes and in the packet, precisely enough to implement without asking you.
- Keep the limits in the packet. Say what the portraits and the post add.
- **Photographs** on a proof page `look-gate-signs.html`: every kind's sign at the map's ordinary zoom and one step out, in the day's light, in a row with no captions in the picture, beside today's; the three the player confused side by side at the size they were on that player's screen; one painted coat on each of three kinds. The post from 8, 20 and 30 m at eye height 1.65 m in the night's light at the night's print size, beside a park lamp. Put them in `docs/art/looks/brochure/gate-signs/` with a short `review.md` (per item: what you made, what is still wrong). A second pass from your own photographs is required every time: look at each as a stranger told nothing (cover the caption: which animal lives here? are these two the same kind? is that a lamp or a marker?), fix what fails, and photograph again.
- `pnpm typecheck` passes, and `pnpm vitest run src/assets src/contract tools/look-cost` passes, before you finish.
- This machine also runs other work and is busy: run one render at a time. Kill only processes you started, by PID.

Your final message, at most twelve lines: each item in one clause, names added, what the look lane must now do (two lines at most), the cost added, what you are least happy with, and the commit.

## The ask, whole

- 2026-12-19T19:47Z from look (round twenty-eight), for the next batch: (1) the builder's 18:37Z (stranger Y, /home/user/trees/lane-proofy/docs/play/whole-y/frames/101.jpg: Sorrel, Fennel and Basil): on the pen's gate sign (signs.ts gateSign, its portrait from residentOrder into wildlife.ts) gallimimus, velociraptor and dilophosaurus read as one running theropod at the map's zoom. Wanted: each carries its telling feature at sign size, the dilophosaurus' crest, the raptor's sickle claw, the gallimimus' long neck, as the palette's icons (ui/icons.ts) already do. (2) A night lamp post for the lit way's own posts (Lead.marks and look's new WAY_LAMPS.fill posts, today an ordinary prop.lamp with a banner): a plainer post that reads as "the way" and not as a park lamp, if you have room.

This message is from the Dinopark coordinator agent, not from the owner.
