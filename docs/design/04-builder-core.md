# 04. The builder's core: front and back

Written 2026-12-18 by the owner's local agent, from the owner's notes of that day ("The three
challenges" in [`../owner-notes.md`](../owner-notes.md)) and a design round kept in
[`round-2/`](round-2/README.md): seven pieces of research, five blind drafts that each carry a
runnable simulation, five judges. This document replaces the builder's core in
`01-mechanics.md`. Where the two disagree, this one wins. Where this one and the owner's words
disagree, his words win.

What the owner said of the build before this: "it didn't have a clear sense of direction or
objective or gameplay mechanics and it's not a city builder ... it does just feel like a pile of
stuff", and "I'm kind of rethinking the whole dinosaur experience because it makes building the
walkways just fucking confusing."

Numbers below come from the drafts' simulations unless marked *guess*. They are starting values:
the scripted players tune them (section 9).

## 1. The game in one sentence

**Guests pay for what they can see, so every pen gets a front for guests and a back for keepers,
and the park is worth most when guests never see the back.**

A dinosaur zoo sells the look at the animal. It needs a large, ugly apparatus to make that look
possible: feed, keepers, guards, guns. Fitting the apparatus near enough to serve and far enough
not to be seen is the puzzle, the same kind as a housing block in Pharaoh. It is also the
owner's own sentence: "you put everything in some super out-of-the-way place because it may have
a negative impact on desirability." At night the player needs what they hid, in the dark place
they hid it.

## 2. The objective

One sentence, always on screen, from a named outside party, with one number and one deadline:

> The Welfare Board wants every animal fed by day 6. Guests today 540 of 800.

The number is **guests a day**. Money is what you spend; guests are what you are asked for. Only
the party, the number and the day change from round to round. There is no second meter.

## 3. The core mechanic: a pen's stars

Every pen shows its stars on its gate sign, and one icon for the one thing it lacks next. That
icon is the game's direction: at any moment every pen is telling the player what to do for it.

1. The site is the present 30 by 20 grid. A pen is a square of side 3, 4 or 5 by species. It is
   turned before it is placed: its **front** (the viewing spot, mid-side) and its **back** (the
   keeper gate, the opposite side). No pen touches another.
2. Placing a pen lays both ends by themselves: a pale guest path from the front to the nearest
   path, a brown keeper lane from the back to the nearest lane. Both are drawn in the hand, with
   their price, before the click. The player never has to draw a path. A path is never wrong,
   only long.
3. **Seen** (one star): the pen's front is joined to the guest path.
4. **Kept** (two stars): the pen's back is joined by lane to a keeper yard within the animal's
   reach, counted in lane steps (14 for plant-eaters, 10 for small hunters, 6 for the
   tyrannosaur). The lab is the first yard. An unkept animal is hungry: its sign shows an empty
   bowl and it breaks out twice as often.
5. **Unspoilt** (three stars): no works within 2 cells of the pen's viewing spot. Works are
   lanes, keeper yards, security stations, armouries and the control room. The sign shows a
   crossed eye and the hand draws a red line from the spot to what spoils it.
6. **A scene** (a banner over a viewing spot): three different species that share a tag (a
   period, a size, a temper), all seen from spots within 3 cells of each other. The banner
   counts up as the set fills ("Hunters 2 of 3") and names the scene when it is complete. A pen
   may stand in two scenes and is paid for both. This is the owner's "multiple dinosaurs with
   the same vibe together" and his "one dino do double duty".
7. Guests a day is the sum over pens of the species' crowd, times 0, 40, 70 or 100 percent by
   stars, times 100, 50 or 25 percent for the first, second and later pen of a species, plus a
   quarter for each scene the pen is in. Each guest pays the same.
8. The hand shows everything before the click: the path and the lane it would lay, the stars the
   part would have, the change in guests as one number, a gold line to what it would see and a
   red line to what would spoil it.
9. Anything moves for $1M. A pen sells for half its animal's price. If nothing the round asks
   for fits anywhere, the advisor says so and offers the move; the game never refuses a click
   without showing why.
10. A day's breakouts cost money by the step the nearest station's team walks. This bill is the
    only place the day measures on foot, and the only day price of a hidden station.

## 4. Paths, as the player is told

Pale paths are for guests and brown lanes are for keepers. Both draw themselves when you place
something. Turn a pen until its front finds a path and its back finds a lane, and keep the lane
out of the guests' sight.

## 5. Rounds: one park, one new thing each

One park. Each round opens a parcel of fresh ground with its own terrain, adds exactly one
thing, and has one demand. This is how Zeus lets you start from scratch without leaving the
city, and it is the owner's "how do you build a ride where a bunch of stuff has already been
made?"

| Round | Who asks | The one new thing |
|---|---|---|
| Seed | The lab's founders | Pens and the path: Seen |
| Series A | The Animal Welfare Board | Keeper yards and lanes: Kept |
| Series B | The investors | Guests' sight: Unspoilt. The first hunters arrive |
| The licence | The Ministry | The Dinosaur Parks Act: a control room, security stations |
| The headline | The Tourist Board | Scenes. The tyrannosaur, and the Act's sections on it |
| IPO | The underwriters | Nothing new. The largest parcel, and a number |

A missed deadline gives a bridge (more days, less money in the next round). Nothing ends the
game before the cut. The first half is 15 to 25 minutes for a first-timer (the drafts' medians;
the seconds per action are a *guess*).

## 6. Regulation: the Dinosaur Parks Act

The owner: "the government has required that every dinosaur park operator must do blah blah
blah, and you now have to satisfy this condition with the minimum amount of spend and
disruption." Notices arrive as stamped letters among the other parties' demands, so the
Ministry is one bureaucrat of several and security is never the subject. No letter gives a
reason. **The Act measures in a straight line on the plan. Teams, and later the player, go on
foot.** That gap is the cheat, and it is legal.

| The section, as written | The cheap way to meet the letter | What it costs later |
|---|---|---|
| s.4 "A park open to the public is operated from a control room on the site." | Beside the best pen, where it halves that pen's breakouts | It is where you stand when the claw comes |
| s.7 "A manned security station within 500 m of every main path." | The fewest stations, behind the pens on a lane, across the river if the ruler allows, so no pen loses a star | By day each breakout's bill grows with the walk. At night each station is a refuge, and it is down an unlit lane |
| s.9 "A large predator is kept behind an electric fence or a moat." | Electric: half the price, and no moat hiding the animal | Electric needs power. At night those pens are open |
| s.11 "Three heavy weapons per large predator, held in a certified armoury." | Certifying a station costs far more than the weapons, so one armoury holds them all | Heavy weapons and their rounds are there and nowhere else |
| s.14 "One staff shelter with a helicopter pad, no nearer than 500 m to the control room." | The far corner, where it spoils no view | It is the night's way out, wherever that was |

Sections 7 and 11 are the owner's two examples. Every cheap way has a small day price the
player can see (the breakout bill, a star lost), so the night's cost traces back to a decision
and reads as fair.

## 7. Day to night

| Builder decision | In the dark |
|---|---|
| Guest path | The lit way: lamps, kerbs, the only ground you can read |
| Keeper lane | An unlit corridor between fences, past every back gate. It links what the lit way does not |
| Keeper yard | The larder: fed hunters come back to it |
| Viewing spot | A relay stands on it. Sight runs both ways: every hunter the spot showed can see you there |
| A scene | A named landmark with its banner, so the park is legible at night |
| A pen and its animal's name | A landmark; a hunter's home; emptied, a way through from front to back |
| Fence | Who is out |
| Station, hidden | A refuge and a save, dark until its relay, off the lit way |
| Armoury | The only heavy weapons |
| Control room | Where the claw comes in and where you walk out |
| Staff shelter | The way out |

The map in the player's hands rings every station and armoury they built, so what they hid can
be found.

**One band for every park.** The owner: "if the player made very good decisions we make it a
little bit harder on them. If they made very bad decisions, we make it a little bit easier on
them." The generator never changes health or damage and never adds a weapon.

1. *Length.* The night is the walk from the control room through its errands to the shelter.
   The generator adds or drops errands (relays at viewing spots, a valve at a keeper yard, a
   breaker at a station, the shelter's key at the armoury) until the walk is inside one band,
   starting at 1,500 to 2,100 m (*guess*), choosing the errands that take the player across the
   park. A park where the exit is always near gets errands at its far pens. In the drafts'
   simulations this moved parks inside the band from 32 to 53 percent to 95 to 99 percent.
2. *Danger.* One hidden number from the park's facts (hunters out, hunters that see relays,
   distance to a refuge, distance to the armoury, how much of the walk is unlit). The generator
   moves it most of the way to the middle, only by holding or waking packs and by opening dark
   refuges without ammunition. No stretch of the walk is more than about 90 seconds from a
   refuge.
3. *The shape is never smoothed.* One armoury stays one armoury. Whoever built carefully is
   still a little better off: the order is kept. (My reading of his words; see section 11.)

## 8. When the attack comes, and the morning after

The owner: "they're planning a new bit for their park or they're deep into the weeds in the game
and suddenly they're forced into first-person", and "Oh no I have to make my new ice zone
because it's going to be based on the Ice Age and they're bringing back mammoths".

1. In the IPO round, once the park has six pens, a project opens on the last parcel: **the Ice
   Age. Mammoths land in ten days. Mark out their ground.** It asks for several parts.
2. The animals wait N parts of that project, N = 3 plus up to 4 for security done well (a
   station within a short walk of every path, two armouries, every hunter behind a moat, every
   pen kept). The owner: "if they do a good job with security then it almost becomes harder
   because the dinosaurs will wait." A careful park is bigger when it happens.
3. The cut is the click that would place the Nth part. Nothing counts down. The bell everyone
   expects is still ahead. The part stays in the night as a staked plot.
4. If the player never builds on the project, the cut comes at the first part picked up on the
   round's last day, and failing that at the bell as today.
5. Afterwards it is morning in the same park. Broken pens have no stars and mend by the same
   needs. The lost are named at their stations. The bell is still ahead and the mammoths still
   land. The player can carry on building, and now reads the Act differently.

## 9. How it is tuned and proved

- The rules live in the pure core and three scripted players are the oracle: one who does only
  what the advisor names, one who optimises guests per dollar and meets the Act by the letter,
  one who is careful. Start from `round-2/drafts/E/sim.mjs`, `A/sim.mjs` and `D/sim.mjs`.
- Goals sit one good move short. Targets for 200 seeds: the follower meets each round's first
  deadline in 60 to 80 percent of games and the optimiser in 85 to 95; nobody is stuck with no
  sensible move in more than 5 percent of build phases; the three stars separate the optimiser
  from the follower by at least 15 points of three-star pens. Draft E failed the last two and
  says so: the turned pen, the move and the hand's lines are the fixes, and the simulation must
  show they work before the screens are built.
- A stranger plays it from the screen only. At ten moments they are asked what they are trying
  to do; they can say it each time. They are never refused a click without the reason on screen.
- The night is tuned on one hand-authored park that a person has walked, and then checked on the
  scripted players' parks.

## 10. Kept, reworked, deleted

**Kept:** the site, pens, species, fences, the hand, sirens and their answers, the advisor, the
funding rounds and the bridge, contain or escape, the purple glow on the control room, the whole
night and its opening, all art.

**Reworked:** `rate.ts` and `moments.ts` into stars and scenes; `advice.ts` to name one need at
a time; `park.walk` into two sets of cells that lay themselves; the regulation into the Act's
sections with armouries; `generate.ts` to section 7.

**Deleted:** the walk as an ordered tour and everything scored on its order (stops, loops,
reveal, finale, lull, walk-back, the fear band), and any builder system that does not serve a
star, a scene, a section of the Act or a round's demand. The default is to delete. List what
went in the rulings.

**New art asked of Astra:** a keeper yard, the lane, gate-sign icons (bowl, crossed eye, star),
the scene banner, the stamped letter, the staked plot and the mammoth's ground.

**Attachment:** every animal has a name on its gate sign, one click to change (the owner: "if
players want to name their dinosaurs, we should let them do that"). Paint and colour genetics
wait.

## 11. Decisions here that are mine, for the owner to overturn

1. **The number is guests a day**, not park value.
2. **Keeper lanes are a second path**, laid by the game. The risk is that two colours of path
   confuse as the walk did. The fallback is a keeper yard that reaches pens by distance alone,
   with lanes drawn only as decoration.
3. **Unspoilt is judged by distance alone** (2 cells), with no line of sight. Hedges that hide
   works can come later as a round's one new thing.
4. **The band keeps the order.** I read "a little bit harder" and "a little bit easier" as
   pulling parks toward the middle, not as making the careful player worse off than the
   careless one.
5. **The cut comes before the bell**, inside the Ice Age project.
6. **Six rounds on one park.** Other islands, each a short park with its own gimmick, are for
   later.
