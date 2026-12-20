# Handoff: island (the island's day screen)

Written by the coordinating agent from the lane's final report, 2026-12-20. The lane ran five rounds and wrote no
page of its own.

## Goal

The screen a player sees through the island's day: the whole island and its zones, the build bar, crates and
lots, the letters, each zone's switch, and the click that ends the day. The rules under it are the core lane's;
the night it hands over to is the builder's and the night lanes'.

The owner's words it serves, in `docs/owner-notes.md`: "Zoo, then island, 2026-12-19" and "Corrections to 06,
and the animals' minds, 2026-12-19". Ruling R185 holds how the day ends: with no card and no line, so the break
comes while the player is planning something.

## Branch and head

`lane/island` at `162a8592` (main merged). State: **in the gate** in candidate 75 when this was written; the
README's table says where it ended up. Its earlier head `ac7b5c7d` is on main and live on the test door
(`/?island=1`, `/?day=island`).

## What is done, and how you know

`pnpm check:island` is the lane's check and a stage of the gate. It plays the screen in a browser in seven parts
(the hand, the follower on 20 seeds, the stranger, the herds, steady, the day's end three ways, six scripted
players to the cut) and passed at the head. `--only=<part>` runs one part.

- **The day ends without a word** (R185). With the night after it, the cut sets no line, not for one frame; on
  the test page with nothing after it the line reads only "The day is over." A words test fails on "night",
  "dark" or "next ... comes" in any string the day can show (`islandLines.test.ts`, `atTheCut`).
- **Nothing moves under a resting pointer.** A cold player's four wrong clicks each have a check that fails on
  them (`check:island --only=steady`, `tools/island-steady.ts`): the switch hides while the view glides, build
  pieces keep a fixed order, the bar holds still at the month's roll, and held land is let go when the pointer
  leaves. Measured on the old screen: 24 moves at month rolls, 6 when a large animal arrived, 28 in a glide; now 0.
- **What holds guests shows without a hover:** "N wanted, N beds, N seats" under the letter, the limiting one red.
- **Every refusal has a few words** where a sound alone answered (TWO AT MOST, ONE A ZONE, ROAM ONLY, HUNT ONLY,
  COAST ONLY, HIGH LAND ONLY, NOT FOR SALE, LOCKED, NEED $X, NEXT MONTH). The last has its own code in the rules,
  `{code:'this-month'}`, for a fourth part of the same goal in one month.
- **A new island opens on the whole island** for 2.5 s, then eases in to the landing
  (`ISLAND_LOOK.openFarSeconds`). A zone's first pens no longer stand under its own switch.
- **A real bug mended with its test:** the crates line came up at month 2 after every crate was open
  (`withdrawn()` in `islandLines`, test in `islandLines.test.ts`).
- **Frames of one whole day**, the landing to the cut on seed 6, with every stall written down:
  `docs/play/island-screen-5/` (15 frames and a README).
- **Whole suite** at the head: 2,808 passed, 1 expected fail, 7 skipped; build, save check and `check:opening`
  green.

## What is half done

- **The first frame after the cutting click takes 6 to 12 seconds** on a machine without a GPU. The island's own
  code is 49 ms of it (`node tools/island-cut-frame.ts --seed=6`); the rest is the night building its level and
  linking shaders after the island is disposed. Two mends are named for the builder: build the night before
  disposing the island, or hold the island's last frame until the night's first is drawn. One 8-second island
  frame at the cut in a played run was not reproduced under the profiler and is not explained.
- **The rules' newer fields are not drawn:** `IslandView.holds` (what holds guests, by cause) and
  `IslandView.statement` (a month's largest cost and the resort that lost most). They are on `lane/core`, not on
  main, and the statement is null while running costs are off.
- **Stalls a cold player would meet**, from the frames' README, none mended: nothing says what makes guests
  want to come ("0 wanted" on the first frame); the build bar's "+3", "+2", "+1" and the bare $2M sprout have no
  name until hovered or built; a setting's new "wanted" shows only at the month's end; "Mammoth ground" does not
  say it goes on high land; a building that earns nothing does not say why.
- `check:island`'s players part still lists some buttons as "unsteady" or "not drawn", as it has since the third
  round.

## The next three steps

1. With the builder: the wait after the cut, so the night's first frame follows the click.
2. The stalls above, the first frame's "0 wanted" first, then one cold player through the island from the first
   screen in step mode (R155 keeps the six rounds on the plain address until one gets through).
3. When core's branch lands: draw `holds` and `statement`, and what a trim would do to a zone's rating before the
   click (the core page names the field).

## Brief, asks, and what is written nowhere else

- Brief: `lane-island5-brief.md` (on `coordinator/state`, `briefs/` and `units/`). Report: `lane-island-5.json`.
- Open ask to **builder**: the two mends for the wait after the cut. To **core**: keep `{code:'this-month'}` when
  merging; a per-zone net, which two of the ideas for showing running costs without a new panel need.
- Learned: "Locked" paying more than "Tours" is right by the rules as written. The airstrip line is correctly
  never sent while guests are below the seats. Every setting pays $0M on an empty zone, so a switch says nothing
  until animals are in. The scripted follower on seed 6 meets neither the hunter nor the refused fourth part, so
  those two frames were never taken. The check's budget is 40 minutes; on a heavily loaded machine it has needed
  more.
