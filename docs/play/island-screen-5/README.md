# The island, round five: a stranger's pass on frames alone

Seed 6, `?island=1`, from the landing to the cut, 1280 by 800, software GL on dinopark-w2. The frames are made by
`node tools/island-shots-5.ts` (the round-five follower on seed 6, played through the screen's own click path). Each
frame below was looked at cold, as a player told nothing would see it. Each entry names every moment where that player
would not know what to do next. Where something was fixed after the frame was taken, the entry says so.

The follower on seed 6 never met the hunter or a fourth Ice Age part in one month, so there are no frames 13 or 15.

| Frame | What the screen shows | Where a cold player stalls |
|---|---|---|
| 01-landing-opens | The whole island, far out, for 2.5 s. The assistant's landing line. The council letter: "0 of 30 guests in beds a month by month 5" and under it "0 wanted, 40 beds". The crates and the animal bar. | "0 wanted": nothing says what makes guests want to come. The letter's goal is clear; the way to it is not. |
| 02-landing-eased-in | With nothing pressed, the view eases into the landing: the resort, the runway, the crates by the plane. | None. The crates are named, and each one sits on the bar with its animal's head. |
| 03-crate-in-hand | Bramble in hand (lit on the bar), its name follows the pointer, "Ours" over the landing. | None. |
| 04-crates-down | Nine pens on the landing, each named with its stars. Three "−$1M" costs stand in a column. The forest tip next door: "Forest $4M / Feeds 48 / View" with its bars. | The stars beside each pen name: nothing says what fills them. |
| 05-land-held | Grass held: "Grass $4M / Feeds 80 / View / Click again to buy". | None. The second click is asked for in words. |
| 06-zone-taken | The new zone close, its switch (Locked lit, Tours, Roam, Hunt, each with its pay a month, all +$0M) and the build bar (+3 $8M, +2 $4M, +3 $10M, +1 $11M, +1 $3M, Resort $12M, a sprout $2M). | Every setting pays $0M on an empty zone, so the switch says nothing yet. The build bar's "+3", "+2" and "+1" buttons are icons with a number and a short band. A cold player does not know what each one is until it is hovered or built. The $2M sprout has no name until it is lit. |
| 07-gallimimus-dropped | Gallimimus 12 in the zone, the pack shown as heads over them, the switch now pays (Tours +$3.7M, Roam +$1.6M). The Gallimimus price rose to $18M, and Diplodocus $32M is in red. | Why the price went up is not said. Red as "you cannot afford it" is learnt by trying. |
| 08-tours-hover | Hovering Tours: "Builds a track / 42 wanted, 40 beds / 12 → 17", and the letter previews "40 of 30". | "12 → 17" beside a gallimimus head: a cold player guesses it is the pack's size, and the guess is right only because of the head. |
| 09-tours-set | Tours lit, the track and the tour building drawn, Locked now costs −$1M to go back. Field $2M lit on the bar. | The letter still reads "0 wanted" until the month ends: the 42 the hover promised is not seen at once. A player who sets Tours and looks up may think it did nothing. |
| 10-build-bar-hover | The pointer on the +1 $11M button names it "Armoury". | The name alone does not say what an armoury does. The band beside "+1" shows how far it would raise the zone's rating, and that is learnt only by building. |
| 11-stegosaurus-refused | Stegosaurus dropped on the Gallimimus zone: the red ticket "GALLIMIMUS LIVE HERE". | None. The refusal says why. |
| 12-month-two | "Month 1: 40 of 30. Done." and a green "+$12M" under the cash. The month's builds lit on the bar with their names. | The assistant said "This one's ours. Drop the crates here." at month two, after every crate was open. **Fixed** in da4d1fbc: the line is withdrawn from waiting once the last crate is open (regression test in `islandLines.test.ts`). |
| 14-ice-letter | Month 17, far out. The investors' letter, "150 of 200 guests in beds a month by month 21", with a mammoth head. The hold line "150 wanted, 160 beds, 150 seats", with wanted and seats in red. A "Mammoth ground" button on the bar. | What "Mammoth ground" does: nothing on the frame says it takes a high zone. The letter's mammoth head is the only link between the goal and the button. "150 seats" in red says the runway holds guests back; the fix (a runway build) is on a zone's build bar, out of sight here. |
| 16-before-the-cut | The marked high zone with its mammoth and "3 of 7"; the button reads "Mammoth ground 3 of 7 $0.5M". | None for the next click: the button says what is left and what it costs. |
| 17-day-over | The test page, where nothing follows: "The day is over.", the bar empty, the island far out. | Why the day ended at 4 of 7 is not said. That is by design (R185: the day gives nothing away about what follows it). |

## What a cold player would still stall on

1. What makes guests want to come ("0 wanted" on the first frame) is learnt only from the Tours hover.
2. The build bar's number buttons ("+3", "+2", "+1") and the bare $2M sprout carry no name until hovered or built.
3. A setting's new "wanted" shows only at the month's end, so its effect is not seen when it is set.
4. "Mammoth ground" does not say it goes on high land.
5. The day ends at the Ice Age's fourth part, and the screen does not say why. That is by design.
