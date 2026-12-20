# Handoff: desk (prototype 2, the chair's move and the response screen)

Written by the coordinating agent from the lane's final report, 2026-12-20. The lane ran once and ended.

## Goal

When an animal breaks out in the zoo, the player's view pulls back from the park to show it was a monitor, turns
to a second screen, and there the player answers the breakout with a few units and two switches; then the view
turns back to the day with the bill paid. This is 09's build order step 4 (the move) and the first slice of step 3
(the response screen), built behind a switch so it can be played cold before it replaces the siren's card.

The owner's words it serves, in `docs/owner-notes.md`: "The design document, as sent 2026-12-17" (mild breaches as
a little strategy game, "you can pick between stun gun vs lethals."), "The map, the air, and the coward's way
out, 2026-12-19" (the view fuzzing and pulling back to show the main interface was a monitor, then moving to a
second screen; the main gates and Evacuate), and "Zone control and the keeper tunnels, 2026-12-19". The design is
`docs/design/09-zones-and-screens.md` sections 7 and 8.

## Branch and head

`lane/desk` at `db938195`. It holds `main`, the gameplay and actors lanes' heads of that hour, and the art batch
`art/round7`. State: **on main and live on the test door** since 2026-12-20T07:20Z (candidate 69
passed every stage of the gate with 2,766 tests).

## What is done, and how you know

- **Where:** on the test door only: `/?desk=1` (a new zoo) or `/?park=compact&desk=1`. Each siren opens the move
  (2 seconds, the art's two stills) into the response screen in place of the siren's card. The plain address is
  unchanged: `src/game/app/plainAddress.test.ts` also keeps the response art out of the plain page's graph.
- **The screen:** the zone under a cool grade, name plates, the cash, and a bar with Keepers, Station and
  Helicopter cards (a kind the park lacks is grey), the Stun/Lethal switch and Evacuate. A card is dragged onto
  the animal or onto ground. The breakout plays out, its bill rises into the cash, and the move back returns to
  the day with the bill already taken off.
- **The rules:** `src/core/desk/`. `npx vitest run src/core/desk` passes: on compact, sprawling and exposed each
  pair of orders differs by 09 section 7.3's margins (Stun or Lethal on a large animal: $0.5M and 3.1 minutes
  against $2.2M and 1.4; Evacuate at once or never with keepers alone: 3.7 guests hurt against 15.8; nobody
  answering: 14 guests hurt). A breakout nobody answers ends by itself at 180 seconds. Replaying from the orders
  gives the same outcome.
- **Frames:** `docs/proof/desk-1/` (there-01 to 12, break-01 to 12, back-01 to 13, and a day played by hand,
  hand-01 to 09 with one line a frame in its README). Remade by `node tools/desk-frames.ts 16`, which steps the
  page's clock.
- **Words:** `deskWords.test` holds the screen to Keepers, Station, Helicopter, Stun, Lethal, Evacuate, the
  animal's name and money; "evacuate" was added to the judged words as plain.
- **Whole suite** at the head before the last merge of `main` (docs only since): 2,749 passed, 2 failed, both
  timeouts of `src/game/app/testDoor.test.ts` under heavy load; that file alone passed 16 of 16.

## What is half done

- **Step 4 of its brief, the forced first breakout** (one large animal, Stun slows it, keepers lead it home): not
  built. Seed 16's first siren happens to be a stegosaurus that plays that way; nothing forces it. No test is red;
  there is no test yet.
- **No cold player has played it.** R188 holds: nothing of 09 reaches a screen beyond the test door until one has,
  in step mode (`docs/play/HOW.md`), and neither of two says "first person" of the move.
- **No sound.** The sound lane has the cues named (`DESK_SOUND`: the chair's roll, the radio, the truck, the
  gates, the siren); the desk does not play them yet.
- Left out of 09 section 7: flyers, weather and the grounded helicopter, the main gates with their slip and the
  owner's warning words, men hurt shown, more than one animal a pen, the medics' van.

## The next three steps

1. A cold player in step mode on `/?desk=1&seed=16` and `/?park=compact&desk=1`, briefed with what
   `docs/play/HOW.md` lists and nothing of the goal; then mend what they misread. The lane's own three guesses at
   misreadings, each with its frame: the move starts on the zoomed-out park with no siren seen first, so the
   fuzz reads as a glitch (`there-01.jpg`); keepers are a few pixels and the darting reads only from marks flying
   off the truck (`break-06-response-80s.jpg`); grey cards read as locked or too dear, and the crowd stands a few
   metres from the animal and reads as an audience (`break-01-response.jpg`).
2. Wire the sound lane's cues, and force the first breakout to be one large animal (step 4).
3. Ask the builder lane for its two hooks (below), frame the zone as wide as the art's (360 by 240 m), and make the
   truck its own point so it stops jumping into the pen after a large animal is walked home
   (`break-09-response-140s.jpg`).

## Brief, asks, and what is written nowhere else

- Brief: `lane-desk1-brief.md` (on `coordinator/state`, `units/`). Report: `lane-desk-1.json` there.
- Open ask to the **builder** lane: a hook to hide its loose animal during a desk siren (a stand-in hides it by
  name and position today), and a camera or hook to frame the zone wider.
- Open question for the **owner**: should a tap on Stun/Lethal throw the switch? The art's rule is a drag from
  the chosen side to the far stop; a tap does nothing (arrow keys throw it when focused). A cold player will
  likely tap.
- Learned: where the art kit and the rules differ the lane drew the rules (keepers drive out in a truck; a small
  animal rides home in it). The kit's pieces are drawn at a quarter of the builder's guest scale, inside a holder,
  because at their own scale a truck was longer than a cell. The bill comes off the builder's cash when the
  response ends, not at the day's end. Breakouts last 2 to 4 minutes, longer than 09's 1 to 3; a keepers-only
  darting is slow and quiet with nothing to do after the first drag. Desk pages save nothing.
