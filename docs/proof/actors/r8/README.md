# Round eight: a man's death is not yours (R132 (2))

Each sheet is one hit, played on the built page from a state saved by the scripted first-timer one second before
it (`node tools/actors/hit-states.ts <dir> --case walk|relay|last`), drawn at 24 frames a second of game clock
(`node tools/actors/scene-frames.ts <state> --fps 24 --seconds 4`, add `--hold E` for the relay). The top row is
the published logic (main 7970037e), the bottom row this branch. The labels are frame numbers; the hit lands on
the first labelled frame plus one.

| Sheet | Case | Where the striker stood | Before | After |
| --- | --- | --- | --- | --- |
| 01 | walking, compact | ahead, about 20 deg | hands gone 2.2 s, eye lurched back, a second raptor roared over the man for about 1 s | hands low in the frame throughout; the man runs in from the left into the middle; the second raptor steps aside |
| 02 | walking, sprawling | behind, 180 deg | hands gone 2.6 s; the eye whipped round in 5 frames and was drawn back; a warning raptor in the face hid him | your own look turns over 0.40 s (10 frames), hands in the frame, the raptor in the way swung to the edge |
| 03 | holding E at a relay, compact | behind, 141 deg | hands gone about 2.7 s, the man seen from behind, then the pack | the look turns over 0.31 s (7 frames), he runs in, goes down in the middle above your hands |
| 04, 05 | the last man, sprawling and exposed | behind, 176-179 deg | as 02 | as 02; afterwards the row reads 0/6 |
| 06 | the row's marks | | the spent man's name in signal red, his face ringed in red | a proposal for look (drawn with `--css`): name and ring in the paper colour |

What changed (src/game/fp/witness.ts, WITNESS, GIVE_WAY and HANDS in src/core/data/look.ts):

- Nothing draws the eye where your own look is not. No throw back, no two seconds held on his face, no turn back.
- He falls inside the middle half of the frame's width: nothing swings; a level look is lowered to his middle.
  Otherwise your own aim is turned to him at 450 degrees a second (never under 0.2 s), fed to the rules a share
  a frame through the same input as the mouse, so a move of the mouse counts from the first frame and nothing is
  handed back because nothing was taken.
- The hands hang low in the frame for his scene (as on the long walk) and come up the moment you fire or throw.
- Any other animal between your eye and him steps out of the line for the scene (`giveWay`).
- A man a death of yours cost (R129 (1)) lies where you went down, so every crossed face of the night has a body.
