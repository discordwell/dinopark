# Judge: the conversion

Lens: do the day's decisions become the night.

## Scores

| Draft | Score | Reason in one line |
|---|---|---|
| D, Seen and unseen | 8 | The day's one skill is the night's foot-gun, and the generator leaves it standing. |
| A, Front and back | 7 | The richest day-to-night table and the strongest measured armoury foot-gun; the weakest trigger. |
| E, Front and back | 6 | Built backwards from the night, but its own sim shows the owner's flagship foot-gun does nothing. |
| B, Themed districts | 5 | The owner's Ice Age image, written as a rule a real player walks past. |
| C, Charter | 4 | Hands the cheat's victim a rifle, and is over in 12 minutes. |

Ranking: D, A, E, B, C.

## D: 8

The only draft where the mechanic itself converts. By day you draw sightlines; at night "Sight runs both ways: every hunter it showed can see you there", and "What you need is what you hid". The night already runs on being seen, so the best viewing spot is the worst place to hold a relay. The temptation is the core skill (each works in view "costs 10% of the park's guests"), so nobody is nudged into hiding the station. The generator is the most honest: "The shape is never smoothed: one armoury stays one armoury", order kept (careful 45, optimiser 51). The trigger counts parts, not days, so it cannot be outrun: 94 to 100% cut with a part in hand.

Against it:
- The cheat "shows by day only as a larger breakout bill": thin evidence for hindsight.
- "One station covers most of the map at 500 m", so the optimiser builds one: "one station, one life". A cliff, not a foot-gun.
- "Hidden works may be unfindable at night, as in the strangers' nights." Four of five strangers never switched anything on. Unfindable is not fair.
- The interrupted plan is thin: the IPO round has "Nothing new but the largest parcel".

## A: 7

Every day object has a night job a player can say aloud: dirt track is "the quiet way", a barn is "where hunters feed between hunts". The best carry-over in any draft: "Stunned breakouts: that animal is loose and that member missing". The armoury foot-gun measures strongest: the money player "walks 27 cells (about 650 m) unarmed, against 6".

Against it:
- The worst trigger: "59 to 73% of attacks fired on a placement"; the rest fire "during the next day's report", when nobody is mid-anything. Its own words: "'Deep in planning' is a click, not a project."
- The rule that pushes stations backstage is "the hardest rule to read" (24 exposed cells at the median).
- §3's "evacuation point with a helipad" is the loudest wording of that clause in any draft.

## E: 6

A's idea with two better conversions: s.9's electric fence is the cheap letter and "Electric needs power" (7.4 hunter pens open against 1.0); and "An emptied pen" is a way through, the owner's "you have to get into a cage".

Against it, in its own words:
- "The armoury foot-shot measured weak": all three players are 336 to 384 m from an armoury. The owner's own example does not convert.
- The generator then "leaves a rifle at the first station", erasing what is left.
- "Day breakouts are rare (1 to 2 a game), so the visible day price of a hidden station may never be seen."
- The advisor says "Paperwork. Cheapest way wins." A foot-gun the advisor ordered is the advisor's fault.
- Firing on a pick-up "may read as a crash", and a part never placed has nowhere to stand as "a staked plot".

## B: 5

Recognition by name is good: the district the player named "SMALL HUNTERS" is where "Every animal round that relay hunts". The cheat's day price is the best written: "Clever Girl is out. Small Hunters shut 2 days."

Against it:
- The timing rule has a hole. Marking "a plaza and three lots is free", the animals wait "2 days plus up to 6", then it fires on "the first, second or third marker the player places". Four free markers take a minute; a careful park waits 7 to 8 days. `sim.mjs` hides this: its player places no marker until the wait is over (`if (st.belled && st.day >= st.armDay)`).
- The correction inverts the order. Raw danger "19 to 107" becomes "30 to 39, the careful park highest", the optimiser's hunters half asleep (0.49). The lesson in hindsight: security made it worse.
- It deletes "fence tiers as a choice" and "keeper tunnels", and "a path never changes your value": fewer decisions to recognise.

## C: 4

- "the man's cache (a rifle in a refuge near the start when the armoury is far)" is "placed 95%" for money players. Whoever put every weapon in one room is handed one at the door.
- "Cheating costs little by day ... most of the price comes at night. That can feel unfair". It will.
- "11 to 13 minutes" to the attack: nothing loved long enough to burn.
- The fuse "arms when the evacuation pad stands" and is "1 day" for money players. The pad becomes the tell.

## Best idea from each draft that did not win

- **A:** day siren answers persist: the stunned animal is the one loose, the hurt member the one missing.
- **E:** the fence clause: electric is the cheap letter and fails with the power; a moat costs appeal and holds.
- **B:** a named project on fresh ground ("The Ice Age. Mammoths land in 10 days") as what the cut interrupts, fired by D's count of parts.
- **C:** security notices arrive among unrelated demands (Welfare Board, the town), so the Ministry is one bureaucrat of several.

## Flaws that would sink a draft

- **C:** the man's cache annuls the armoury foot-gun, and the half is too short to invest in.
- **B:** the trigger as written misses any player who marks the lots at once; its sim does not test that.
- **D:** sunk only if hidden works stay unfindable; the map must ring every station and armoury.

## What the final design should be

D's core: show the animals, hide the works; relays on viewing spots; sight runs both ways. Add E's electric-or-moat clause and A's siren carry-over. Law by ruler, cost on foot, and every breakout names its price, as B writes it. In the IPO round a named project opens on fresh ground; the cut is the confirm click of its Nth part, which stands staked at night. The generator moves packs and errands only, never gives a rifle, keeps the order. The map rings what the player hid. Build the owner's attack-now parks first.
