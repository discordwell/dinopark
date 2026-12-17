# The first half's fourth stranger

Played 2026-12-17 from 21:17:52 to 21:48:08 UTC on trunk at `93b3a13`, in lane/proof2's `a6dc58f`. That build differs from trunk only in the opening map's line and the test config, and neither shows before the IPO card. I built it with `pnpm build`, served `dist` with `vite preview`, and played in headless Chromium at 1280x800 with software WebGL. The machine's load average was 25 to 36 on 8 threads. A new game on the default seed, from the first frame to the IPO card. Every input was a real mouse or keyboard event sent one at a time by `tools/proof/hand.ts`. I chose each one from the last screenshot. No scripted player did any of it, and I used no `window.__dino` and no `?state=`.

Before playing I had read `docs/owner-notes.md`, STATUS down to the end of "Live", round four's report and the first section of `docs/play/first-timer/`. I had not read the builder's code, `docs/play/builder/`, the rulings or the earlier strangers' first-half findings. STATUS's "Live" names much of what the builder does: the value bar, the path in the hand, the seat, the station's coverage and the strongpoint's band. So I knew more than a stranger would about what exists, but not where it is or how it reads. Every action, hover and frame is in `.audit/hand5` of lane/proof2. The frames below are copies of 20 of the 66.

## What a stranger experienced

1. The first frame reads at once: a bright park entrance, a labelled visitor center, a LAB, and one line from the advisor: "Pick an animal, then give it a pen." (`01`)
2. The seed round took 7 clicks and 3.5 minutes: an animal, its pen came with it, one viewing platform the advisor asked for, "Present the demo", funded.
3. Series A took 29 more clicks and 14 minutes, and I never had to look for the next thing. The advisor named it each time, and a dot on the menu marked its section.
4. The value in the hand made every choice: a platform's path drawn cell by cell with "+$44.6M", a feeding deck "+$173.0M". I placed what the advisor said where the hand said more.
5. It was confusing three times: the advisor's raptor showed "-$13.0M once seen for $14.0M" in the hand (`07`), a pen read "unseen" with my platform at its fence (`06`), and a purple wrench on two fences meant nothing I could find (`09`).
6. "That's an IPO number" came at $369M of $355M after the fifth animal-or-viewing buy. I opened the park 17.4 minutes after the first frame, at action 37.
7. Opening raised the value to $406M with no word why. After day 3 it rose to $443M, again with no word.
8. The six days were 13 minutes of watching a bar with three sirens. Each siren took one click, "Send Reyes", and the day's line said the animal was back in 6 seconds. Nothing I did in the days changed the value.
9. The IPO card: "Valued at $443M. The IPO needed $355M." I was never near failing, and nothing asked me to choose between safe and dangerous.
10. What I would tell a friend after ten minutes: "A tidy little dinosaur-park builder. The lab guy tells you which animal to buy and the hand tells you where it is worth most, and you reach the IPO number in about 15 minutes." Nothing suggested that a second kind of game was coming. The strongpoint ("The insurers insist"), the station and the faces on the siren's button read as park management.

## The counts

| What | Count | Where |
| --- | --- | --- |
| Actions (clicks and keys), first frame to the first opened park | 37, of which 5 were exploring (a T-rex looked at and put back, the wrench clicked, a pen clicked for its card, an Esc) | `.audit/hand5/log.txt` |
| Actions, first frame to the IPO card | 48 | the same |
| Wall time, first frame to Funded / to opened / to the IPO card | 3.4 / 17.4 / 30.3 min | the log's clock |
| Game time | the builder shows no clock; the opening week was 6 days | |
| Refused clicks | 0. Every refusal came while hovering, before a click: "Touches a building", "Touches a pen", "A pen in the way" (twice) | `.audit/hand5` frames 005, 014, 016, 032 |
| A click that did nothing and said nothing | 1, the purple wrench on pen 03's fence | `09` |
| Sirens | 3 (raptor day 4, dilophosaurus and raptor day 6), each answered with one click | `18` |
| Money at the end | cash $48.8M unspent when I opened; never shown again after opening | `15`, `16` |

### Moments I did not know what to do next, and what ended each

1. **Which animal?** The three animals' two little bars have no labels and no tooltip, and no money is on screen (`02`). I chose the dilophosaurus because its red bar was longer. That ended it, and the platform's "Thrill +6.0" against the 3.0 needed ended the doubt (`04`).
2. **"Dilophosaurus: unseen", in red, beside the platform I had just built for it** (`06`). I did not know whether to build another. Nothing on the screen ended it. It went away by itself when the raptor platform's path ran past the first platform.
3. **The advisor's raptor reads as a loss.** "Raptors next. Nothing sells like teeth." With the raptor in hand: "$11.0M -$13.0M once seen for $14.0M" (`07`). I could not read "for $14.0M". I put a T-rex in my hand to compare, put it back and followed the advisor. The platform's "+$44.6M" a minute later ended it (`08`).
4. **The purple wrench.** After I placed the command center by the pens, a purple wrench sat on pen 03's fence, and later on pen 06's (`09`). Hovering it said "Velociraptor 03". Clicking it did nothing. The pen's card shows the animal and the same two unlabelled bars (`10`). It vanished when the park opened. I never learned what it was. STATUS says a defect seen from the seat is marked on the fence, so this was probably that.
5. **Rebuild or start the next day?** Every day ends with "Start day N" over "Rebuild", and nothing says what a rebuild costs or does. I never pressed it.

### Numbers that surprised me

- The raptor in hand at -$13.0M (`07`) and the diplodocus at +$163.7M (`14`). The advisor recommended both. The diplodocus pen alone was worth more than everything before it.
- A $4.2M feeding deck at +$173.0M (`15`), which took the value from $196M to $369M in one click.
- A security station at -$19.5M of value ("upkeep") for a $10.0M price (`13`). It was the one thing the regulation forced on me.
- The value jumping $369.1M to $406.1M at "Open the park" (`16`) and $406.1M to $443.2M at the end of day 3 (`17`), with no line saying why. The value I was building against did not stay still.
- The pens are numbered 01, 03 and 06. Three pens and no 02, 04 or 05.

### Words I did not need, and words I missed

- Not needed: the "price", "upkeep", "closer" and "walk done" tags after the value in the hand. "once seen for $14.0M" read as noise. "Put down (Esc)" sits under every tool.
- Two chips for one purchase, "-$6.0M building" and "-$6.0M building" (`12`), one for cash and one for value. They look like being charged twice.
- Missed: what the two bars on an animal are; what the wrench on a fence means; the money after opening (cash disappears from the bar); why the value moved at opening and after day 3; what Rebuild does; where the loose animal is (the "Velociraptor loose" tag sat in the same place, between pens 01 and 03, for both animals that got out).
- The strongpoint's hint, "$6.0M Value -$6.0M price", is half hidden under the top bar (`11`).

## Findings, in the order met

1. **The animals' two bars have no labels** (`02`, `10`). Your notes ask for almost no text, and the bars are the only place the choice lives, so a first-timer picks by colour. [builder]
2. **A pen beside its own viewing platform reads "unseen"** (`06`) until a walk reaches the platform, and the walk came only when a later platform brought one. In the seed round the same platform counted ("Thrill +6.0"). [builder]
3. **The advisor's raptor shows as a loss in the hand**, "-$13.0M once seen for $14.0M" (`07`). This was round four's finding too. [economy]
4. **The purple wrench on a fence explains nothing** on hover or click (`09`, `10`) and is gone once the park opens. If it is the defect your seat sees, it should say so or do something. [builder]
5. **The command center's hint changes sign with distance**, "-$1.5M price" far and "+$4.3M price" by the pens. That is a good, silent lesson in where to sit. [none; kept]
6. **The strongpoint's band is shown**, and the hint is half under the top bar (`11`). Placing it took 2 actions where the third stranger took 7 minutes. [builder: the tip's position]
7. **Two equal chips for one purchase** (`12`). [builder]
8. **The station's coverage is clear**: red walk cells turn grey, and "Open the park" lights the moment it is placed (`13`). [none]
9. **One feeding deck took the value from $196M to $369M** (`15`), and the IPO number came at the eighth buy of Series A with $48.8M unspent. The gate decided nothing. [economy]
10. **The value moves at "Open the park" and after day 3 with no line** (`16`, `17`). Round three saw it fall at the same click; now it rises. [economy, builder]
11. **The six days are watching.** I took 13 minutes of wall time and 11 clicks. Every click was "Start day", "Fast", "Send Reyes" or the bell. The value did not change on any day but day 3. The day's line is good ("The velociraptor leaned on the wire today. It held."). [economy]
12. **Day 6's report names only the first of its two escapes** (`19`). [builder]
13. **Both escapes' "loose" tags stood in the same spot**, between pens 01 and 03, for two different animals. I never saw the animal outside its fence. [builder, art]
14. **Cash vanishes from the top bar once the park opens** (`16`). [builder]
15. **No Series B appeared.** STATUS describes one paid after day 3. If it is gone by ruling, ignore this. If not, a player never meets it. [economy]
16. **Nothing hinted at the second half**, which is what your notes want. The detail's faces appear on the siren's button only (`18`), and the strongpoint reads as an insurer's demand. [none]

## Frames

| | |
| --- | --- |
| `01-first-frame.jpg` | The first frame: the entrance, the labelled visitor center, the LAB, one line from the advisor. |
| `02-animals-two-bars.jpg` | The seed round's three animals with two unlabelled bars each, and no money on screen. |
| `03-one-click-pen.jpg` | One click made a fenced pen with a pond and the animal. Money appears: $9.0M. |
| `04-platform-thrill.jpg` | The viewing platform in hand: "$2.0M Dilophosaurus 01 Thrill +6.0". |
| `05-funded.jpg` | Funded: "Thrill 6.0. They needed 3.0. Series A: $98M." |
| `06-unseen-beside-its-platform.jpg` | Series A opens with "Dilophosaurus: unseen" beside the platform built for it. |
| `07-raptor-a-loss.jpg` | The advisor's raptor in hand: "-$13.0M once seen for $14.0M". |
| `08-path-in-the-hand.jpg` | A platform's path drawn from the visitor center with "+$44.6M ... walk done". |
| `09-seat-and-wrench.jpg` | The command center by the pens: the purple glow, the watched pens ringed, a purple wrench on pen 03's fence. |
| `10-pen-card.jpg` | A pen's card: the animal's name and the two bars, nothing more. |
| `11-strongpoint-band.jpg` | The strongpoint in hand: the band where it fits is washed; the hint half under the top bar. |
| `12-two-chips.jpg` | Two "-$6.0M building" chips for one strongpoint. |
| `13-station-coverage.jpg` | The station in hand: uncovered walk cells in red, "-$19.5M upkeep". |
| `14-diplodocus-in-hand.jpg` | The diplodocus in hand: "+$163.7M once seen for $2.2M". |
| `15-ipo-number.jpg` | After the feeding deck: $369.1M of $355.0M, "That's an IPO number." |
| `16-opened-value-jumps.jpg` | Opening week: the value is $406.1M a click later; cash is gone from the bar. |
| `17-day-done.jpg` | A day done: "Start day 2" over "Rebuild"; no takings shown. |
| `18-siren.jpg` | A siren: "Send Reyes: 6s, 0% guests hurt" with his face; Stun preselected. |
| `19-day-six-done.jpg` | Day 6 done: only the dilophosaurus is reported. "Ring the IPO bell". |
| `20-ipo-card.jpg` | The IPO card: "Valued at $443M. The IPO needed $355M." Where I stopped. |

## Against the earlier strangers, and the rulings

Written after the play. Only then did I read `docs/play/first-timer/README.md` whole and rulings R66 to R78 and R83 to R86.

### The earlier strangers' first-half findings

| Earlier finding | Now | What I saw |
| --- | --- | --- |
| First play 1: the first animal is chosen blind | same | Names still cut off ("Dilophosau...", "Velocirapt..."); the two bars still have no labels (`02`) |
| 1.2: the site's edge cannot be seen | gone | The ghost refuses on hover; I never tried off the site |
| 1.3: the top bar's button jumps under the pointer | gone | Each button stayed where I clicked it, four times |
| 1.4: the strongpoint reads as the way out | better | It read as an insurer's demand, in the park's colours (`12`) |
| 1.5, 1.6, 1.15, 2.4 to 2.6, 2's last item: the walk (first cell, scolding, cannot branch, no end drawn, loop misses pens, site blocks the loop, "misses a viewing point") | gone | I never touched the walk tool; every path came with its platform (`08`) |
| 1.7: which building is the visitor center | gone | Labelled from the first frame (`01`) |
| 1.8: Build and Numbers open only on their arrows | gone | A click on "Animals" opened it |
| 1.9: "10 cells from the bunker" | gone | "at least 10 cells from the command center", and the band is washed (`11`) |
| 1.10, 2's "the value only falls": doing what the advisor asks ruins the park | gone, except one line | The value rose with every step but one: the advisor's raptor still shows "-$13.0M" in the hand (`07`) |
| 1.11: most days nothing happens | better | Every day ends with a line ("leaned on the wire today. It held."), but no number moves and I only watched |
| 1.12: the siren speaks of people not shown | better | "Send Reyes" with his face and "0% guests hurt" (`18`); the loose animal still not seen outside |
| 1.13, 1.17, 1.18: the IPO card's "Why", the negative valuation, the sale | not met | I passed the bell at $443M |
| 1.14: the advisor never sends you back to the animals | gone | Raptors, then the diplodocus, by name |
| 1.16, 2's camera: the tyrannosaur close-up | not met | I bought no tyrannosaur |
| 2: the glass tunnel is silent; undo leaves a platform alone | not met | I used neither |
| 3: the strongpoint's ghost prints a raw float | gone | "$6.0M Value -$6.0M price" |
| 3: the strongpoint's band is not shown (7 minutes) | gone | Washed; 2 actions (`11`) |
| 3: the value falls at "Open the park" with no line | same, as a rise | $369.1M to $406.1M at the click, no line (`16`) |
| 3: a viewing point counts for the wrong pen | not met; a cousin | A pen read "unseen" beside its own platform (`06`) |
| 3: no Series B line at day 3 | same | No Series B, and the value rose at day 3 with no line (`17`) |
| 3 (its notes, not its write-up): two "-$4.0M building" chips for one buy | same | Two "-$6.0M building" chips (`12`) |

Counting each earlier finding once (the grouped rows hold several): of 32, 17 are gone, 3 better, 4 the same (one of them now a rise instead of a fall) and 8 not met. None is worse. New this time: the purple wrench (`09`), "unseen" beside its own platform (`06`), and the gate decided nothing (`15`).

### The rulings

| Ruling | As I met it |
| --- | --- |
| R66: the value against the gate, and each part's effect in the hand | As written. It decided every placement I made. |
| R67: doing what the game asks never ruins the park | As written. Following the advisor never lowered the value, except the raptor's line in the hand. |
| R68: every day ends with something that happened, one line and one number | Half. A line every day, never a number that moved; the value moved once, after day 3, with no line. |
| R69: never below zero; a missed bell says why | Never met. I was never near it. |
| R70: a small breakout is seen | Half. I saw a face, a name and "0% guests hurt", but not the animal outside its pen or the team leaving its station. Both "loose" tags stood in one spot. |
| R71 to R74, R77 | Night rulings; not in the first half. |
| R75: the advisor leads up to the first opening day, then steps back; 35 to 50 minutes; five pens; the last third is the player's choice | Not as written. The advisor led every step to "That's an IPO number" before the first opening day. Following it with the hand's best spot made the gate in Series A. I rang the first bell at 30 minutes with three pens, and I chose nothing about danger. |
| R76: no lurch; an animal before its view shows as "out of sight", not as a loss | Misread. "-$13.0M once seen for $14.0M" read to me as a loss after it is seen. One click moved the value by half the gate, though the hand showed it before the click. |
| R78: the walk lays itself; an unseen pen is named | As written for the path. The unseen pen was named, but it was a pen with a platform beside it. Funded to open took 13.5 minutes for 8 buys and no walk work. |
| R83: the bell close; no exhibit moves the value by a multiple | Half. $443M is 1.25 gates (R92: anywhere under 2.5 is near enough). One feeding deck moved the park 1.9 times. |
| R84: raptors and a diplodocus each raise the value in the hand | Not as written for the raptor (`07`). As written for the diplodocus (`14`). |
| R85: a loop is worth making | Never noticed. Nothing in the hand or the advisor's lines suggested a loop, and I never opened the walk tool. |
| R86: every siren costs something, whichever button | Not experienced. Both sirens I answered cost nothing I could see: stun, 6 seconds, nobody hurt, the value unchanged. "Lethal" I never tried. |
