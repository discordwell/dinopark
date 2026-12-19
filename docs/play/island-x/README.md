# Island, cold: one stranger's first half hour

Played 2026-12-19, 16:41 to 17:09 UTC, on `?island=1&seed=6`, at 1280x800 with a mouse and keys, by someone who had never seen the game. The full timeline, click by click, is in [timeline.md](timeline.md). Frames are in [frames/](frames/).

**What I knew beforehand.** The brief and the hand's instructions said only this: I ran a small dinosaur zoo on the mainland, a regulator shut it, and I have just landed my animals in crates on an island I leased. My session's memory index named the project ("dinopark") and spoke of "cold players", "strangers" and "lanes", but said nothing about this screen. The last commit subjects ("status: … is live", "Merge commit …") said nothing about the game. I read nothing in the repository before writing this verdict.

## What it is, as I'd tell a friend

It's a little island cut into squares. You start on one square with a hotel, a plane and nine crated dinosaurs, then buy the squares around it one at a time and put a herd and a jeep-tour track on each, so more guests come and sleep in your resorts. Three goal-givers in turn (an island council, a tourist board, investors) set "N guests in beds a month by month M", and you chase that number.

## Which land was mine

The bright green square with a white outline in the north-west: hotel, pool, runway, a control tower and five crates stamped FENNEL, HAZEL, QUILL, NETTLE, SORREL ([01](frames/01-first-screen.jpg)). I guessed it from the first picture, because it was the only green and outlined square and my crates were on it. I was sure 52 s in (16:42:05): with a crate picked, hovering it showed the tag "Ours" and the advisor said "This one's ours. Drop the crates here." Squares I didn't own had dashed edges and a kind and price on hover ("Scrub $4M", "Grass $4M"), and dropping on them gave a red stamp, "NOT OURS YET".

## What the game asked, by when, and whether I met it

| Asker | Goal as written | Met? | How I knew |
|---|---|---|---|
| Island council | "0 of 30 guests in beds a month by month 4" | Yes, 32 at month 3 | Nothing on screen said so. The banner just changed to the tourist board's goal between two of my pictures. The sound log had `verdict.met`. |
| Tourist Board | "… of 100 … by month 12" | Late: 91 at month 12, then 107 at month 13 | Advisor: "Month 12: 91 of 100. 2 more months, and $10M." ([09](frames/09-missed-month-12.jpg)). Banner: "Month 13: 107 of 100. Done." ([10](frames/10-done-107.jpg)) |
| The investors | "… of 200 … by month 20" | Yes, at month 19 (I think) | The sound log had `verdict.met`. On screen the banner **disappeared** and the game froze (see worst moments). I never saw "200". |

## What I did, in order

1. Read the advisor ("…you're going to need to go upscale. And that means... resorts.") and closed his bubble.
2. Dropped all nine crates (Bramble to Nettle, $1M each) on my square. Each landed in its own small pen wherever the game chose, not where I clicked.
3. Opened my square's menu and chose Tours over Roam, Hunt or Locked. That met the council goal by month 3.
4. Bought a grass square ($4M), put 12 gallimimus on it, chose Tours, then bought a Fence and a Station.
5. Built a Resort ($12M) when the advisor said "Beds are full!". Added 6 raptors when he said "Then raptors". Set Keep to 8 when he said the raptors eat faster than the gallimimus breed. Planted a Field.
6. Bought a second grass square: stegosaurs, Tours, a second Resort, a Fence.
7. Missed month 12 at 91 of 100. Bought a forest for triceratops (Tours cleared its trees) and another grass for gallimimus, and got 107 at month 13.
8. For the investors, bought more squares: diplodocus, triceratops again (that Tours also built a resort), stegosaurs, gallimimus by the beach.
9. Got stuck at 150 ("Airstrip's full! A runway lands 400 a month.") until I found the Runway button ($20M), which shows only while the home square is selected.
10. Bought one more grass square with diplodocus and reached 200 at month 19. Then everything stopped answering, so I tried every input I had.

## Time lost and waiting

Play ran from 16:41:13 (first picture) to 17:09:20 (I stopped), which is 1,687 s. Clock times come from `date -u` after each hand call.

- **Lost (L): 92 s, 5.5 %.** That was 17:00:04 to 17:01:36, hunting for the runway: it was named but not on the island view, and appeared only after I clicked the home square. Short gaps where I didn't know what a control did (Keep "off" did nothing when clicked) were under 10 s each, so I didn't count them.
- **Waiting (W): 418 s, 24.8 %.** That was 29 s at 16:53:16 to 16:53:45 waiting for a month to tick (beds weren't full, so no Resort button), 22 s at 17:02:51 to 17:03:13 waiting for a month, and 367 s from 17:03:13 to 17:09:20 in the frozen end state.
- **Up to the freeze** (16:41:13 to 17:03:13, 1,320 s): L 92 s, 7.0 %; W 51 s, 3.9 %. I was busy nearly all the time. The clock ran me rather than the other way round.

## Best and worst moments

**Best**
- 16:45, Escape zoomed out to the whole island for the first time ([04](frames/04-whole-island.jpg)). It's a long bright island of coloured squares (scrub, sand, grass, dark forest, grey high land) with a little town and pier in the far corner, set in turquoise sea. My plot was a tiny square in one corner, and I instantly wanted the rest.
- 16:48, the advisor said "Beds are full! A resort sleeps 40 more." and a Resort button appeared ([05](frames/05-beds-full-resort.jpg)). It told me exactly what I lacked, at the moment I hit it.
- The hover previews on Tours, Roam and Hunt ("Builds a track / 40 wanted, 40 beds", with the banner number shown dashed as a preview) let me choose with the real numbers in front of me.

**Worst**
- 17:03, the end froze with no words ([12](frames/12-frozen-end.jpg)). The banner and the animal row vanished. Every zone choice read "$0M / +$0M a month" in red, and a lone "Resort $0M" button stayed but was refused on my own square. Buying "Forest $19M" or "High land $19M" with $301M was refused with a red X. Month stayed at 19 and money at $301M for 6 minutes while the month bar kept cycling. If I won, it didn't say so. If it broke, it looked like a win that broke.
- Clicks on the add-on buttons passed through to the map. Buying a Fence, a Station or the Runway also selected the land square under the button ("Grass $4M / Click again to buy", [06](frames/06-station-click-through.jpg)) or jumped the camera. This happened five times.
- Raw decimals floated over my land: "−1.402979015621500 7", "−1.80031392480754", "+9.18454294042903 1" ([08](frames/08-raw-decimals.jpg)).
- The first goal ran in real time. A month is about a minute, so "by month 4" meant four minutes, and nothing said the clock was running.

## What I wanted to do that the screen wouldn't let me

- Put a crate where I clicked. Each one went to a spot the game picked, and Sorrel landed in the far corner.
- Put triceratops in with the stegosaurs. That was refused twice with only a refusal sound, no words and no stamp. I guessed "one kind per square".
- Keep a forest and still run tours. Tours cleared every tree on the square.
- Buy the grey high land, or anything at all after the end.
- See who is in each of the nine pens. Names float over them, but I never saw the animal behind a name.
- Pause, or slow the months.
- Try the right mouse button. My hand had none, which is a limit of the tool and not the game.

## A place or a board?

Zoomed in, it's a place. It's bright and sunny, with orange tracks, pink stegosaurs, long-necked diplodocus, a resort with a pool, flowers and palms. Zoomed out it's a pretty board. Playing it was a board too: every square offered the same four tiles and the same three add-ons, and I made the same choice (Tours) on all ten squares because Tours was best on every number for guests. I never stopped to watch an animal.

## Would I go on playing?

I'd have gone on until the freeze, because the goals ladder pulled me along and each new square was quick to set up. After the freeze, no: nothing was left to do, and nothing told me whether I'd finished.

## The five changes I'd make first

1. **Finish the investors' goal with words**: "200 of 200. Done." and then the next goal, or a real ending. Don't freeze the island with $0M prices, refused buys and a stuck month.
2. **Stop clicks on the bottom buttons (Station, Fence, Guest shelter, Field, Runway) from reaching the map under them.**
3. **Put the Runway (and every building the advisor names) where I can find it**, or have the advisor say "on your home square".
4. **Say that time runs and how fast**, and make a met goal a moment on screen. The council's "met" passed between my pictures with no word.
5. **Say why a drop is refused**, the way "NOT OURS YET" does, and **round the floating money**.

## Nothing explained these

THREAT gauge (its needle jumped to the middle on my first crate and never said why). The mouse picture bottom-right. That each crate costs $1M (shown only after the drop). How long a month is. "wanted" (how many want to come, I guessed). The gold "+5", "+11", "+13", "+42" tags beside herds. The red first icon in the raptor row (the advisor's "red raptors" half explains it). The "<8" arrow tag beside Keep, and the pale-blue number. What Roam and Hunt do to the animals or the guests. Why a Locked square earns money (home square, Locked "+$6.3M a month"). Why land prices rose from $4M to $8.5M to $19M (the advisor's "Far from town it's dirt cheap" hints at it). What "High land" or "Town" are for. Whether the "$10M" at month 12 was a fine or a grant. The jeep badges on squares. Why Triceratops was refused on the stegosaur square. Why the Station/Fence/Shelter row sometimes didn't appear after choosing Tours (it came back when I reopened the square). Everything in the end state.

Colours I worked out myself, and as far as I could tell I was right: orange outline means selected; white outline means mine; dashed edges mean for sale; red outline with an X means refused; a red price means I can't afford it; a dashed number in the banner is a preview.

Sounds, as the hand reported them (I saw names, not audio): ui.pick, island.crate, island.coin, park.month, advisor.say, ui.click, ui.refuse, park.plot, build.resort, verdict.met, verdict.metLate. verdict.met at 17:03 was the only sign that I'd met the investors' goal.

## Answered from memory, then checked

Written at 17:10 before looking again. Checked against [13](frames/13-check-first-grass.jpg) at 17:10:05.

1. **Which land would I buy next, and why?** Another grass square next to mine (about $8.5M now), because grass with 12 gallimimus and Tours gave the most guests and money for the price. Or the grey High land ($19M), to find out what it does. *Check:* I couldn't buy anything at that point; every buy was refused.
2. **What does each button beside a square do, and what does each cost?** Locked (−$1M, closed to guests, still earns). Tours (−$4M, builds a track; −$16M when it also builds a resort). Roam (−$1M; −$13M with a resort). Hunt (−$1M; −$13M with a resort). Station +3 security $8M, Fence +2 $4M, Guest shelter +1 $3M, Field $2M (feeds more after two months), Resort $12M (40 beds), Runway $20M (home square only; 400 a month). Keep −/+ is free and sells animals above the number. *Check:* matches what I saw in the zone menus I opened earlier. The end state shows every price as $0M.
3. **How many of each animal live on the land I used most, and is it going well?** I said about 20 gallimimus and 8 raptors, Security 5, steady. *Check:* **wrong on the gallimimus.** There are about 12 (6 + 6 icons, with a dash). The raptors are 8 (dash) with a "+11" gold tag. Security is 5, and there's a crop field inside the track. It's steady but not growing. The stegosaur square next to it is the one growing (about 15, green up arrow).
4. **What do the numbers on my land mean, and which way is good?** "Security N" runs from 0 to 10, and 3 to 7 is good (the advisor said so). The icon rows are head counts: a green up arrow means growing, red down means falling, a dash means steady. Floating ±$ is what the square earned that month. The gold "+N" I don't know. *Check:* nothing on screen changes these answers.

## Against the design (read only after the verdict above)

Read at 17:13 UTC: `docs/design/07-island.md` §1 to 6 and §21, and the owner's "Zoo, then island" in `docs/owner-notes.md`. Everything above was written before this.

**Where what I played matched**
- The first screen is §2's row 0 almost word for word: the council's letter, the owner's "…And that means... resorts." (his spelling, "unfortuantely", included), the airstrip, control room and resort on a solid-edged square, crates with zoo names, and the town at the far east edge ("3/4 of the way across the island", his). His "start … from the one town" and "land away from town super cheap" both came across. I read the price rise as distance from town, and rule 2's $4M + $1.5M a person gives exactly the $4M, $8.5M and $19M I saw.
- Every assistant line I met is in §2 and arrived when its thing was on screen: the crates, "Each square's a zone…", "Prey first!…", "Every zone gets a security rating, 0 to 10…" (his 3 to 7), "Beds are full!…", "Red raptors eat faster…", "Plant a field…", "Airstrip's full!…", and the bridge "Month 12: 91 of 100. 2 more months, and $10M." One new thing at a time held. I never had two lines at once.
- §21 frames 1 to 4 held for me: the hovers "Grass $4M", "Ours" and "Town"; the switch inside the diamond with price and pay on each tile; "Builds a track"; "Builds a track and a resort" at $16M where no resort stood; the dashed preview in the top bar; the chip after the first month; the build bar's "Station +3 $8M", "Fence +2 $4M" and "Guest shelter +1 $3M". The switch's numbers are what made my choices feel like mine (§5, "picks by the number in the hand").
- His "introduce certain plants" (Field), "huntable zones" (Hunt), "seed the prey animals first", and "you have to control the population somehow" (Keep) are all on the screen and all taught by the assistant.

**Where it didn't**
- **The end.** By rule 9 the investors' letter is the last before the cut, and rule 14 says "Else the cut comes at the last letter's bell". The night should begin. What I got at the bell (month 19) was a day frozen with no words: no letter, no animal bar, every setting "$0M", every take refused, the month stuck. The Ice Age's letter ("Mammoths land in six months…", due 3 months into the investors' letter once a raptor safari of 6 or more has run 3 months) never came, though I'd had a raptor safari of 6 to 10 since month 7. So nothing pointed me at the high land. Whatever the cut is meant to be on this page, a player sees a broken game.
- **§21.7, "a click … never reaches the ground behind it".** The build bar's buttons (Station, Fence, Guest shelter, Runway) passed my click through to the zone under them five times.
- **§21.1 and §21 "refused with its reason".** I got the red X but never the words "NOT NEXT TO OURS" or "NEED $604M": the town and the high land were refused in silence, though both came during the freeze. Rule 4's "one herd of plant-eaters" was the reason my triceratops were refused on the stegosaur square. No word said so, and that refusal came before the freeze.
- **§21.7, "the zone that moved them shows the change over its sign for a moment ("−12")".** That explains the floating numbers I took for money. They're guest changes, and they showed as "−1.402979015621500 7", "+9.18454294042903 1" and "+5.4": unrounded.
- **§6, "at most 4 rows (then "+N")".** So "+11", "+13" and "+42" are heads the sign doesn't draw. I guessed births, and nothing on screen tells a first-timer otherwise. On my first grass square the sign drew four rows (two of gallimimus, two of raptors) and "+11", so the gallimimus were probably about 23, not 12. My checked answer 3 was probably wrong a second time.
- **Rule 9, "A letter met pays … the council's grant is $12M".** My money jumped from $40M to $56.5M at month 3 and nothing said why. A grant the player doesn't see is a grant that doesn't teach.
- **Missing from my game, though §2 and §21 have them:** "Guest escape +1 $6M" on the build bar; a T. rex in the animal bar and its line "Guests on the drive all ask for a T. rex."; the stable (I never set Roam, so this one may be my doing); the chip's card on click (I never clicked the chip, so I can't say it's missing).
- **Pace.** §2 times the first-timer at island minute 37 for the runway. I got there at real minute 19, because a month here passed by itself in about 66 s (Month 0 to 19 in 1,258 s, 16:42:15 to 17:03:13). §2's "first hour as built" has the person end each month. I never saw a way to end one, and nothing said the clock runs by itself. Either way, the first letter's "by month 4" was four real minutes for me.
- **The THREAT gauge.** His passage says the zoo "will lie to you and give you a threat meter but in reality the threat is basically minimal". The island keeps the meter in the corner. It jumped once on my first crate and nothing on the island ever explained it. §2's row 0 lists "the threat meter" on the top bar with no line for it.
- **His "give each area its own facilities and maybe, like, a small zoo that's themed to go with the area".** On this screen every area I built ended up the same: track, resort, station. §5 says why (Tours is the best money on most land). I played it as a board of identical squares, and the forest's trees were cleared for the track, which §4 says is the hunters' cover.
