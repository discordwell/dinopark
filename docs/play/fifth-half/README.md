# The fifth first half

A new game on `main` at 857a41b (merged into lane/proof2 as 61f6058), built with `pnpm build`
and served by `vite preview`. I played it through `tools/proof/hand.ts` at 1280x800 and read
every frame before the next click. Start 03:53Z, IPO card 04:54Z: 61 minutes wall, game clock
0 to 549 s. I had not read the builder's code, docs/play/first-timer/, docs/play/fourth-half/
or docs/play/builder/ before writing this. I had played the fifth night an hour earlier, so I
knew a night follows; I did not know what the day does to it.

## Ten lines

1. The opening week is short and gentle. A thrill player who places five animals' worth of
   pens, a seat and a station is past the goal before opening, at $389.5M of $355.0M.
2. I was never near failing. The value never dropped below the goal after opening, cash never
   went below $11.8M, and the only escape was back behind its fence in 7 seconds with nobody hurt.
3. The hand (the floating price card under the pointer) is the best thing in the half. It shows
   price, value, risk and a percentage before every click, and it taught me the game.
4. Two numbers in the hand changed my plan. A diplodocus is worth the same as a raptor
   (+$85.9M each) at 8% against 81%. A platform at the T-rex costs $24.8M of risk where the
   animal alone cost $3.5M.
5. Placing things is a hunt: 13 refused hovers, 6 of them for one diplodocus pen. The ghost
   hangs down-left of the pointer, and "A pen in the way" marks a whole block of 16 red cells
   when only one corner touches a pen.
6. A viewing platform that took me past the goal greyed out "Open the park" and gave no word.
   The reason (the regulation sentence) showed only when I hovered the grey button.
7. Safe against dangerous was asked four times: the command center beside the T-rex ("Risky,
   boss"), the risk percentage on every animal, stun or lethal, and Reyes (7 s, 18% hurt) or
   Dana (25 s, 35% hurt). The first three cost me nothing I could see.
8. The week was partly mine. Rebuild between days let me act on the Numbers panel's advice
   (+$131.4M from one platform). Days 1 and 3 I only watched, and day 1 rolled into day 2
   without a stop.
9. The escape came at the platform I had just built, which felt fair and mine. The card showed
   -$55.7M on every choice, yet cash and value did not move afterwards.
10. Nothing in the day named a second kind of game. The "Underwriters' drill" line in Numbers
    and "You'll see everything from there" were the only hints. Ringing the IPO bell dropped me
    straight into the night's black-and-white desk with no word between.

## Counts

| | count | how |
|---|---|---|
| clicks | 54 | `awk '{print $2}' .audit/half5/log.txt \| sort \| uniq -c`: includes 8 menu opens, 3 Numbers peeks, 1 missed button |
| pointer moves (hovers) | 50 | same |
| keys | 4 | Esc, to put a tool down |
| wheel | 2 | zooming out to find open ground |
| refused hovers | 13 | read off frames: 2 seed, 2 T-rex, 1 station, 6 diplodocus, 1 raptor, 1 second station |
| refused clicks | 0 | the hand refuses before the click; one click missed a button (mine) |
| refused state | 1 | "Open the park" grey after the goal was passed (regulation) |
| moments of not knowing | 7 | listed below |
| surprising numbers | 6 | listed below |
| words read (advisor lines) | 27 | distinct advisor lines, counted from the frames and notes |
| pieces placed | 12 | 4 pens, 3 platforms, 1 feeding deck, 1 command center, 1 strongpoint, 2 stations |
| animals | 4 | dilophosaurus, T-rex, diplodocus, raptor |

Money in order: seed $9.0M after the first pen; Funded, Series A $98M; Series A start cash
$104.6M, value $153.6M; value $317.1M after five pieces; $412.1M after the raptor's platform;
$389.5M after the second station; Series B $32.6M after day 2; $556.8M after one more
platform; "You are public. Valued at $557M. The IPO needed $355M."

## The three questions

**Was I ever near failing?** No. Every step pushed the value up, cash never fell below $11.8M,
the goal was passed before opening, and the only escape cost nothing visible. I could not
have lost this week by trying the obvious things.

**Did anything ask me to choose between safe and dangerous?** Yes, four times, and twice the
choice was real:

- the command center beside the T-rex ("Right next to the tyrannosaurus? Risky, boss. You'll
  see everything from there, mind.", frame 06). I took the risky seat. The day never showed
  me what it changed.
- the animal list's Escapes bar and the hand's percentage. These made me choose the diplodocus
  over the raptor, and then the raptor anyway for its value.
- the escape card: Stun 50% -$55.7M or Lethal -$21.0M, then Send Reyes 7 s / 18% guests hurt
  or Send Dana 25 s / 35% (frame 15). The game paused while I chose. This was the one moment
  of the half that felt like a decision under pressure.

**Was the opening week mine?** Partly. The Series B card's Rebuild and the Numbers panel
("Would add most") gave me one real move, which was worth +$131.4M, and the escape came at the
thing I built. The rest of the week, two of four days, I watched guests walk with nothing to
press but Fast.

**A second kind of game?** Not before the bell. The day's own words were "Underwriters' drill:
1 cells from the command center to the headline's pen: nothing off at the IPO" and the
advisor's "You'll see everything from there". Neither said there is a night. The bell went
straight to the breach (frame 18) with no card between.

## Moments of not knowing

1. Seed: no money on screen until the first pen was placed (cash appeared as $9.0M).
2. "closer" in "+$19.8M closer" on the strongpoint, and "farther off" on a second T-rex
   platform: closer to what?
3. Why the platform price is $5.4M in the hand when the menu says $2.0M (a walk is drawn with it,
   but the hand does not say so).
4. Why "Open the park" went grey after I passed the goal (frame 09). Found by hovering.
5. Which pen the "A pen in the way" block meant: 16 cells red, one corner touching a pen.
6. Whether the escape's -$55.7M was paid. Cash and value did not move.
7. What the command center's place changes. "Risky" was said and never shown.

## Surprising numbers

1. Diplodocus value +$85.9M = raptor +$85.9M, at 8% against 81% escape.
2. A diplodocus's risk shown as "+$0.5M", a plus, where every other animal's is a minus.
3. T-rex risk -$3.5M alone, -$24.8M with its platform.
4. A second station: "-$22.6M upkeep Risk +$1.2M" against the first's "+$29.3M".
5. The day's takings, "$48,421 of the day's takings", against a cash line in millions that does
   not move.
6. "1 cells" in the Underwriters' drill line.

## Findings and asks

1. **The grey Open button gives no reason** (frames 09, 10). Ask: builder.
2. **"A pen in the way" over a whole 4x4 block** when one corner touches; the ghost sits
   down-left of the pointer (frames 04, 08). Ask: builder.
3. **ui.refuse plays at the open and at each day start** beside park.chime and park.crowd, a
   refuse sound on a good event (`heard` at 04:38 and 04:47). Ask: builder (whoever owns
   operations sound; copy to sound).
4. **The escape's -$55.7M never shows as paid**; the card's figure and the after-state disagree
   (frames 15, 16). Ask: economy.
5. **Diplodocus value equal to raptor's at a tenth of the risk**, so the safe pick is free.
   Risk on a gentle animal is shown with a plus. Ask: economy.
6. **No pressure in the week**: passed the goal before opening, lowest cash $11.8M. Ask: economy.
7. **The "+$131.4M platform" chip covers "Back to the console"** (frame 14). Ask: art.
8. **Day 1 rolls into day 2 without a stop**, while day 2 stops for Series B. Ask: builder.
9. **"1 cells"** in Numbers. Ask: builder.
10. **No bridge from the bell to the night** (frames 17, 18): the card says "Ring the bell"
    and the next frame is the dark desk. Ask: builder (copy to gameplay).

## Frames

- 01-first-frame.jpg: the seed round before any click.
- 02-animals-draws-escapes.jpg: the labelled bars.
- 03-funded.jpg: "Thrill 6.0. They needed 3.0. Series A: $98M."
- 04-trex-a-pen-in-the-way.jpg: a 4x4 red block for one touching corner.
- 05-trex-platform-risk.jpg: "Value +$114.0M scarier Risk -$24.8M 84%".
- 06-risky-boss.jpg: the command center beside the T-rex.
- 07-station-open-lit.jpg: the first station lights Open.
- 08-diplodocus-refused.jpg: one of six refusals for the diplodocus.
- 09-past-goal-open-grey.jpg: $412.1M of $355.0M, Open grey.
- 10-regulation-on-hover.jpg: the reason, only on hover.
- 11-open-when-ready.jpg: "That's an IPO number. Open when you're ready."
- 12-numbers-day-2.jpg: Would add most, Underwriters' drill.
- 13-series-b.jpg: the Series B card, Start day 3 / Rebuild.
- 14-chip-over-console.jpg: the value chip on the button.
- 15-trex-out.jpg: stun or lethal, Reyes or Dana.
- 16-nobody-hurt.jpg: "back behind its fence in 7 seconds. Nobody hurt."
- 17-you-are-public.jpg: the IPO card.
- 18-the-bell-rings-the-night.jpg: the frame after the bell.

## Against the fourth stranger

Written after the above, once I had read docs/play/fourth-half/README.md. The fourth played
trunk 93b3a13 on the default seed and took the careful road (no T-rex); I took the thrill road.

| | fourth | fifth |
|---|---|---|
| actions to the IPO card | 48 | 54 clicks + 4 keys + 2 wheels |
| wall time to the card | 30.3 min | 61 min (frames read one by one at about 2.4 fps; not comparable as play time) |
| refused hovers | 4 | 13 |
| days in the week | 6 | 4 |
| sirens | 3, one click each | 1, two choices (stun or lethal, then a team) |
| IPO value | $443M (1.25 gates) | $557M (1.57 gates) |
| near failing | no | no |
| safe against dangerous asked | never | four times, twice for real |
| a second game hinted | no | no |

| Fourth's finding | Now | What I saw |
|---|---|---|
| 1. the animals' bars have no labels | gone | "Draws" and "Escapes" (02); names still cut ("Dilophosau...") |
| 2. "unseen" beside its own platform | gone | the unseen mark showed on pens without a platform, and went when one came |
| 3. the advisor's raptor reads as a loss | gone | "+$85.9M once seen", later "+$98.7M" |
| 4. the purple wrench | not met | no wrench seen |
| 5. the command center's hint changes sign with distance | changed | "-$4.0M price" both near and far; the lesson moved into the advisor's "Risky, boss" (06) |
| 6. the strongpoint's hint half under the top bar | not checked | |
| 7. two equal chips for one buy | gone | one chip per buy |
| 8. the station's coverage is clear | same (kept) | red walk cells, Open lights on placing (07, 11) |
| 9. the gate decided nothing | same | past the goal before opening; one platform +$131.4M on day 2 |
| 10. the value moves at Open and after day 3 with no line | better | flat at Open; the day-2 rise came with "+$35.9M Series B" in the bar |
| 11. the days are watching | better | four days, Rebuild with Series B money, one escape with choices; days 1 and 3 still only watched |
| 12. day 6 names only one escape | not met | one escape |
| 13. both "loose" tags in one spot | gone | the T-rex stood outside on a red patch by my platform, tag over it (15) |
| 14. cash vanishes after opening | gone | cash in the day bar |
| 15. no Series B | gone | "SERIES B $32.6M" after day 2 (13) |
| 16. nothing hints at the second half | same | the bell drops straight into the night (18) |
| words: what Rebuild does | better | pressed it: "Series B is yours, boss. Spend it where the screams are." |
| R75: the advisor leads every step | better | "The rest of the way to the IPO is yours" after the first station |
| R86: a siren costs nothing | same | -$55.7M on the card; nothing moved after |
| pens numbered 01, 03, 06 | gone | 01, 02, 03, 04 |

Gone 8, better 4, same 4 (one kept on purpose), changed 1, worse 0 among the fourth's items; 3 not met or
not checked. New and worse this time: "Open the park" greyed with no word after the goal was
passed (09), 13 refused hovers against 4, and ui.refuse at each day start.
