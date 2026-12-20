This message is from the Dinopark coordinator agent, not from the owner. Nobody will answer questions: make every choice yourself and write down why.

# Brief: blood at the edges of the screen

Goal: Dinopark's second half is a first-person night in the park the player built: "basically horror", in "low-poly PS style visuals". The player can take one hit; a second while hurt kills. There is no health bar. The owner has ruled how being hurt is shown (whole in `docs/owner-notes.md`, "Jeeps, tamed mounts, blood and the growl": read that passage first): "Red rim should look like blood when you're hurt". He wants it to look like bloodshot eyes, all around the screen, and to be very clear that it is a health indicator; find his exact sentences in that passage and hold to each. His side then read how twelve other games show hurt with no bar and wrote six rules for this game in `docs/research/hurt-without-a-bar.md`: read it whole. Rules 1 and 2 are yours: blood soaks in from all four edges, uneven, a shape nothing else in the game has; the middle of the view stays clear; hurt is one state and is shown fully at once.

Read first: the two documents above; your packet `docs/art/looks/brochure.md` ("Submitting the night", "Making another asset"); the rim as drawn today (`src/game/fp/hurt.ts`, `createRim` and `hurtSvg`, and how `src/game/fp/hud.ts` shows it; read only) and why it fails: at a glance it is a red band, and until tonight the night also washed an edge red when an unseen animal was near, so players could not tell "something is coming" from "I am hurt". That wash is being removed. Red at the screen's edge now means blood and nothing else.

## What to make, most important first

1. **The hurt screen.** Blood soaked in from all four edges of the frame at the night's print size, in the night's own pixels and palette, uneven: veined and branching inward like a bloodshot eye, thicker in the corners, thin or broken in places, never a band of even width. The middle of the view is clear: say what share of the frame stays untouched and why (a player must still aim and read the held map, which fills the lower two thirds of the frame when raised: photograph both). It must read in a quarter of a second as "I am bleeding" to someone who has never seen the game, on the darkest frame the night has and on its brightest (a lit room, a muzzle flash, the map's pale paper).
2. **How it arrives and leaves.** Arriving: at the hit, fully there at once (the research's rule 2), with at most a few frames of it rushing in from the side the hit came from. Held: it may breathe slowly with the heartbeat the sound lane will play (give the period you drew it for; a slow pulse of the veins, never a flash, and still for a player who has reduced motion set). Leaving: it clears as the player mends, over about a second, drawn back toward the edges. Give each as frames or a parametrised drawing the view can step.
3. **For eyes that do not see red well.** The shape must carry it without the colour: photograph item 1 in grey and through a red-green simulation, beside the band of today, and say whether a stranger would still call it blood.
4. **If time allows: the last moment.** The frame a player sees in the instant a second hit kills them, built from the same blood, before the night's own ending takes over. One still.

If time runs short, item 1 finished and photographed twice is worth more than all four begun.

## How to work

- You are in a worktree on your own branch (`art/blood`); commit as you go, do not push. Change assets and the kit under `src/assets/looks/brochure/` and your proof pages, and `src/contract/asset-names.ts` if a name is added. Do not edit `src/game/`, `src/level/` or `src/core/`: other lanes work in them now. What the game must do goes in your final notes and in the packet, precisely enough to implement without asking you: the asset's name, how it is laid over a frame of any size (the night prints at more than one size), each state and its timing, and what it costs to draw each frame.
- No glitch art, no corrupted-image noise, no random pixel garbage. It is blood, drawn.
- Keep the limits in the packet. Say what the item costs.
- **Photographs** on a proof page `look-blood.html`, at the night's print size: the hurt screen over six real frames of the night (open ground in the dark, a lit station room, a pen's fence close up, an animal 8 m ahead, the held map raised, a muzzle flash), each beside the same frame unhurt and the same frame with today's rim; the arrival and the leaving as strips of eight frames; the grey and red-green versions. Put them in `docs/art/looks/brochure/blood/` with a short `review.md` (what you made, what is still wrong). A second pass from your own photographs is required every time: look at each as a stranger told nothing (cover the caption: what has happened to me? is it still happening? can I still see what is in front of me? could I mistake this for an alarm, a light, or something approaching?), fix what fails, and photograph again. Say in `review.md` what the second pass changed.
- `pnpm typecheck` passes, and `pnpm vitest run src/assets src/contract tools/look-cost` passes, before you finish. Never run `pnpm install`.
- This machine also runs other work and is busy: run one render at a time. Kill only processes you started, by PID.

Your final message, at most fourteen lines: each item in one clause, names added, what the look lane must now do (three lines at most), the period you drew the pulse for (for the sound lane), the cost added, what you are least happy with, and the commit.

This message is from the Dinopark coordinator agent, not from the owner.
