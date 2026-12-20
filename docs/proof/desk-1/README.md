# The response screen, prototype 2: frames

Page: `/?desk=1` on the test page only. The plain address is unchanged.

Commit: lane/desk, the commit that added this folder. The move and breakout frames are from 025915ed.

Made by:

- the move and the breakout: `node tools/desk-frames.ts 16 .audit/frames5`. The page is headless on a clock it steps. The follower plays seed 16 to the first siren of Series A's day 2 (Juniper, a stegosaurus). The tool then presses Evacuate, sends the keepers at the animal and shoots every 10 s.
- the hand frames, at 4395a671 (a commit before 025915ed, which has the truck drive the keepers out of the pen; `hand-08` shows the drawing before it): `node tools/proof/hand.ts 'http://localhost:48771/?desk=1&seed=16' .audit/hand-desk 48761`. That run is played by hand from the first letter: two pens built, day 1, day 2. Day 2's siren is Juniper, here a gallimimus.

Each line says what a person told nothing would read in that frame.

## The move there (2 s, twelve frames)

- `there-01.jpg`: the park as it was, zoomed out. Nothing says why it is about to change.
- `there-02.jpg`: the picture goes soft and a bright scan line runs across it: "the game is glitching".
- `there-03.jpg`: a dark rim closes in round the picture: "it's a screen".
- `there-04.jpg`: the park shrinks into a monitor on a dark wall. A second monitor's edge shows at the right: "I'm looking at a monitor; there's another one".
- `there-05.jpg`: both pictures are out of focus, a warm one and a cool one, on black: "turning from one screen to the other".
- `there-06.jpg`: the same, the warm one leaving left: "panning across a dark room".
- `there-07.jpg`: the two glows side by side, neither readable: "between two screens".
- `there-08.jpg`: the cool one comes to the middle: "the other screen".
- `there-09.jpg`: the cool screen, blurred, with a bar along its bottom: "a different screen with controls".
- `there-10.jpg`: the cool screen in focus in its bezel: the same land close up, an animal at a gate, a crowd, a bar of cards.
- `there-11.jpg`: pushing in. Juniper's plate, Keepers / Station / Helicopter, Stun / Lethal, Evacuate.
- `there-12.jpg`: full screen, cooler and bluer than the park: "a control screen for this spot".

## The breakout, alarm to money

- `break-01-response.jpg`: a stegosaurus with a red-dot plate "Juniper" stands outside its gate, a crowd of guests beside it. Keepers lit; Station and Helicopter grey; Stun lit; Evacuate gold: "it's loose; those are my options".
- `break-02-response-0s.jpg`: Evacuate pressed (tick). A dashed line comes from the top edge to Juniper: "I sent someone".
- `break-03-response-20s.jpg`: the line still runs to Juniper and the crowd has gone. The animal walks along the road: "help is coming from up there".
- `break-04-response-40s.jpg`: a blue truck drives down the road toward the animal.
- `break-05-response-60s.jpg`: the truck has stopped by Juniper and short marks fly from it: "they're shooting it".
- `break-06-response-80s.jpg`: Juniper on its own on the road, slowed. The truck is out of sight by the gate: "did they leave?".
- `break-07-response-100s.jpg`: the stegosaurus at the gate by the truck: "they're putting it back".
- `break-08-response-120s.jpg`: Juniper walks inside its pen. The truck waits outside: "it's home".
- `break-09-response-140s.jpg`: the plate is gone and the truck sits by the pond inside the pen: "how did the truck get in there?" (a fault: see below).
- `break-10-response-160s.jpg`: the zone is quiet with no plate: "over".
- `break-11-money.jpg`: a small red "-$0.4M" floats up from the gate toward the cash: "that cost money" (only if the eye finds it).
- `break-12-money.jpg`: the cash reads $9.0M, down from $9.4M: "it cost me $0.4M".

## The move back (2 s, twelve frames, and the builder after)

- `back-01.jpg` to `back-03.jpg`: the quiet response screen shrinks into its bezel. The cash still reads $9.0M.
- `back-04.jpg` to `back-08.jpg`: two blurred glows cross the dark, the cool one leaving right: "turning back".
- `back-09.jpg`: the warm screen in its bezel, the stegosaurus back in its pen: "the park again".
- `back-10.jpg` and `back-11.jpg`: pushing into the park picture, soft, with scan lines.
- `back-12.jpg`: the park in focus at the siren's close view. The cash reads $9.0M, −$0.4M.
- `back-13-builder.jpg`: the view glides back out to where it was and the day runs on.

## By hand (realtime, the first player's own park)

- `hand-01.jpg`: the park fuzzing at the moment of the siren: "something broke".
- `hand-02.jpg`: after Evacuate. Juniper (a gallimimus) stands in the crowd on the keepers' lane by its back gate.
- `hand-03.jpg`: after the drag. The keepers' line runs in from the left edge to Juniper, and the guests walk off.
- `hand-04.jpg`: a blue truck comes down the lane with the line still running to Juniper.
- `hand-05.jpg`: the truck stands at Juniper and short marks fly between them: "they're shooting it".
- `hand-06.jpg`: Juniper's plate shows a crescent at the truck: "it's asleep, they've got it".
- `hand-07.jpg`: the truck stands inside the pen with the crescent plate over it: "they took it home".
- `hand-08.jpg`: the plate is gone. Two keepers with a pole walk out of the pen. The truck still stands in the pen.
- `hand-09.jpg`: back in the park after the move. The day ended: "Day 2: 152 guests of 440. The day made $0.2M."

## Findings, each on its frame

1. `there-01.jpg` and `hand-01.jpg`: the move starts on the park with no siren seen first. A cold player reads the fuzz as the game breaking before they read it as a move to another screen.
2. `break-09-response-140s.jpg` and `hand-08.jpg`: the truck and its keepers are one point in the rules. After a large animal is walked home on foot, the truck jumps from the gate to the keepers in the pen. After a small one is carried home, the keepers are drawn walking out while the truck stands in the pen.
3. `break-11-money.jpg`: the bill's float is small red type on green. It is easy to miss, and the cash's change (`break-12`) carries the news.
4. `break-06-response-80s.jpg`: at the siren view the keepers are a few pixels and their truck sits off the animal's side. The darting is read from the truck's marks, never from people.
5. `break-01-response.jpg` and `hand-02.jpg`: the crowd stands within a few metres of the animal. 09 says fifty metres off, and the guests can read as the animal's audience.
