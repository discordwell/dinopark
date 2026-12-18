# Seed and Series A, as a stranger sees them (round twelve, step 4)

Taken by `tools/first-half-check.ts` on seed 16. It used the plain address, a 960x540 window, real
clicks and keys. The page's clock is stepped. Every move is the advisor's follower's: the palette
tile, R until the hand faces its way, then a click on the map. Each day runs from its button. The
one breakout is answered with the card's Stun button. Each letter and verdict is put away with its
button.

Command:

```
npx vite build && DRIVE_NO_BUILD=1 node tools/first-half-check.ts docs/play/builder/13-seed-a 16
```

The run printed "all checks passed" (log in `.audit/r12/first-half.txt`). Most frames come in two
zooms: the view the game left the player in, and a "-near" frame. The near frame is the wheel
turned in over the last thing placed, until four cells across it fill about a third of the window.

Words are the words a person can read on the frame (the page's text, counted in `frames.json`).

| Frame | Words | What a stranger would think they are trying to do |
|---|---|---|
| `01-letter.png` | 15 | "The lab's founders want guests to see the animals: 100 of them, by day 2." The goal is plain. The page does not say what "day 2" counts from, but the next frame's top bar shows it again. |
| `02-build.png` | 57 | "Pick an animal; I have $25M." The owner's clone line (31 words, the owner's wording) is most of the text. The view still frames the gate and the lab, because it glides to the parcel a second later. A stranger knows to pick an animal from the left. They cannot yet tell where an animal goes. |
| `03-held.png` | 35 | "Put this triceratops pen here: one star, +68 guests." The view has glided to the advisor's spot. The ghost pen fills the view, and the ground it fits on is lit. The clone line has gone and the advisor says the need. The R tile (the turn picture) may read as a fourth palette entry. Nothing on it says "turn". |
| `r0-built.png` | 31 | "Two pens; 128 of 100; run the day." It is clear: the advisor says "That should do. Run the day." and the button is lit. A stranger may read 128/100 as already met, though it is what the day will bring. |
| `r0-built-near.png` | 31 | The same frame. The view was already this near after the glide, so the wheel took 0 notches. It shows the stegosaurus, Juniper's gate sign with one star and a bowl, and the yard machine. A stranger could not tell what the bowl on the sign means. |
| `r0-day.png` | 19 | "The day is running." The button greys out and the advisor goes quiet. The guests walk in at the gate, off this view. At this zoom a stranger sees no guests, so they could not tell the day is running except by the grey button. |
| `r0-verdict.png` | 21 | "Done: 128 of 100, MET." The founders' letter is stamped MET and the advisor says "Day 1: 128 guests of 100. Done." Clear. |
| `r1-letter.png` | 14 | "Now the Animal Welfare Board: keep every animal fed, 440 guests by day 3." Clear. Since this round, the last day's line no longer stands over this letter. |
| `r1-built.png` | 30 | "Four pens and a keeper yard (the feed building); 504 of 440; run day 2." The reaction "Bramble: ★★" stands where the need line was. A stranger does not know Bramble is a pen's name until they find its gate sign. The red pennant with a crossed eye stands on every sign. It suggests something is wrong with each pen, though nothing is in Series A. That is art's pennant, asked of art at 08:25Z. |
| `r1-built-near.png` | 30 | Rook the gallimimus and Tansy's sign, with the feed building and its lane. It reads as a park. The crossed-eye pennants are the most noticeable mark on it, and they mean nothing yet. |
| `r1-siren.png` | 23 | "An alarm about Juniper: Stun for $1.7M or Lethal for $3.5M." The choice and both bills are plain before the click. The pen is lit red. Juniper (purple) stands on the lane outside her back gate, but at this zoom she is small, and a stranger may not see her. |
| `r1-siren-near.png` | 23 | "Juniper is out: stop her." She stands outside her back gate by the yard machine, and the advisor's face half covers her. In the first take of these frames she stood in her pen, and a stranger would have taken the siren for a false alarm. That was fixed before this take (see below). |
| `r1-day.png` | 18 | "Day 2 is running." As in `r0-day`. |
| `r1-verdict.png` | 20 | "Done: 504 of 440, MET." The button says "To work ▸", so a stranger expects another round. |
| `r1-cut.png` | 0 | The control room, BREACH on the wall. A stranger who expected another round of building is thrown into the night with no word. That is the surprise the design asks for, but nothing on the verdict hints at it. |

## Fixed this round because of these frames

- The last day's line stood over the next party's letter. The letter now opens on a clean page, and
  the first-half check asserts it.
- The page's frames gave the screen the time since the page loaded, and the hooks' step gave it no
  time at all. Reactions, glides and the owner's beat were wrong in both. One step now drives both,
  and the first-half check asserts that the day's line goes after its 3.5 s.
- The build opened on the gate, the car park and the lab, with no free ground, so the player could
  not see where a pen goes. It now glides to the round's parcel, and a held part glides the view
  to the advisor's spot.
- Nothing showed where a held pen fits: TAKEN and NOT OURS YET came up four times running. Every
  cell the held part fits on is now lit.
- The owner's clone line covered the map while the player worked. It now leaves at the first part
  taken in hand.
- "Put a keeper yard on its lane" was refused (TAKEN). The line now says "beside its lane".
- During a siren the animal stood in its pen, so a stranger could not tell why they must choose.
  It now stands outside its back gate while the card is up.
- The near frames were a fixed four notches in and showed a fence and a pond. They now zoom
  to the size of a pen.

## What a stranger still would not understand

1. The siren at the far zoom: the loose animal is small, and the advisor's face can cover it.
2. Whose name "Bramble: ★★" is.
3. The crossed-eye pennant on every sign in Series A (art's).
4. The bowl on a gate sign (the lack).
5. That 128/100 before the day is a forecast, not a result.
6. That the R tile turns the pen.
7. That Series A's verdict leads to the night.
