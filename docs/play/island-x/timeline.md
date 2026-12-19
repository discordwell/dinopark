# proofx notes (cold player, island-x)

Context disclosure: my memory index (session context) names the project "dinopark" and mentions "cold player", "strangers", "lanes", and that a cold player brief says only what the first screen shows. Recent commit subjects: "status: 6a4d2905 is live", "Merge commit ..." -- nothing about the game itself. Read before verdict: only lane brief + proofx-hand.md. asks/proofx.md: does not exist (empty).

## Timeline

16:41:06 ready. 16:41:13 first picture (001). fps 60.25 (op=fps).

### Before first click (from 001 alone)
- What is this place: an isometric island, a bright green square plot with a hotel+pool, a runway with a small plane, a control tower, and five wooden crates labelled FENNEL, HAZEL, QUILL, NETTLE, SORREL; sandy rocky land around it, divided by dashed lines into more plots.
- Which of it is mine: the bright green square with the white outline (it holds my crates and the plane I came on).
- What the screen asks for, by when: "Island council: 0 of 30 guests in beds a month by month 4" -- get 30 guests sleeping here per month by month 4 (now Month 0).
- What I should do first: read the man's bubble (resorts), then probably uncrate an animal -- the top button row (Bramble, Juniper, Moss, Rook, Sorrel, Fennel, Hazel, Quill, Nettle) looks like my named animals.
- What I expect: clicking a name lets me place that animal (or opens its crate) on my green plot.

### First meetings (words/icons/colours)
- THREAT gauge top-left with a needle near the left (low) and a "+" -- some danger meter; low is good? unknown.
- "$55.8M" -- my money. "Month 0" with an empty bar -- time, bar fills to next month.
- Man with glasses + speech bubble: advisor. Text: "now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts." (typo "unfortuantely").
- Padlock icon on the runway end near the tower: something locked.
- Mouse icon bottom-right with highlighted left button: a hint to click/drag?
- Speaker icon bottom-right: sound toggle.
- Bottom row "Gallimimus 12 $12M", "Stegosaurus 4 $16M", ... "Dilophosaurus 6 $15M": a species with a number and a price -- I guess the number is herd size and the price is cost to buy. Icons coloured differently (blue/orange/teal).
- Top row names with dino head icons: my animals by name? 9 names, but only 5 crates on the ground.
- Dashed lines over the sand: plot boundaries -- other land to lease/buy.

16:41:43 click advisor bubble (002 hover: nothing; 003): bubble closed. Expected: next line of talk. Got: bubble gone, nothing else. Hovering buttons shows no tooltip (004).
16:41:57 click "Bramble" (005): button turns orange, a "Bramble" tag follows the pointer, advisor says "This one's ours. Drop the crates here." Sounds: ui.pick, advisor.say. Expected roughly this. So top row = my crates to drop.
16:42:05 hover green plot (006): plot brightens, tag "Ours" -- confirms the green square is mine (first sure moment ~1 min in).
16:42:15 click at (560,520) (007): a small fenced patch labelled "Bramble" appears at ~(540,400), NOT where I clicked (it went next to the hotel). Money $55.8M -> $54.8M (cost $1M, never shown before the click). THREAT needle jumped from low to the middle. Month bar started to fill. The crate stacks reshuffled their labels (HAZEL, QUILL, NETTLE, SORREL, FENNEL). Bramble button left the row. Sound island.crate. Half expected: placed yes, but position, cost and threat jump were surprises.
- New: "Ours" tag; "Bramble" label over a fenced patch = an enclosure. Threat rises when I drop an animal? Unexplained.
16:42:42 click Bramble patch (010): a 2x2 menu over my plot: "Locked" (orange, current), "Tours -$4M +$0.3M a month", "Roam -$1M +$0.2M a month", "Hunt -$1M +$0.2M a month". Whole plot outlined orange. Expected: info on Bramble. Got: choices for the whole plot. So the padlock on the runway = this plot's mode.
- Hover previews (011-014): Tours "Builds a track / 1 wanted, 40 beds", Hunt & Roam "1 wanted, 40 beds"; a "Security 3" (Tours) / "Security 2" (Roam, Hunt) tag appears by the hotel; council count shows a dashed "1". Meaning I took: wanted = guests who want to come, beds = hotel room. Security = ? (not yet explained).
DECISION 1: Tours vs Roam. Tours costs $4M vs $1M, earns +0.3 vs +0.2, security 3 vs 2, all "1 wanted". Picked Tours because "builds a track" sounded like the guest thing and the advisor said upscale. Screen showed: icon on runway changed padlock -> jeep, Security 3 stays shown. Whether it mattered vs Roam: could not tell.
16:43:14 (015): Month 1. Money $54.8M -> $49.1M. Council "1 of 30". Advisor: "Every zone gets a security rating, 0 to 10. People are most comfortable between 3 and 7." Locked option now reads "-$1M +$0.3M a month" (so switching back costs money too). Sounds park.month, advisor.say, island.coin.
!! A month is about 60 s of real time (month 0 ran 16:42:15-16:43:12). Deadline "month 4" = ~4 minutes. Felt rushed; nothing told me time runs.
16:43:26 Juniper picked, hovering the sand plot SW shows "Scrub $4M" (016) -- buyable land, "Scrub" its kind. 
16:43:40 Juniper dropped (017), -$1M floating text; menu incomes rose (Locked +0.6, Roam +0.5, Hunt +0.5). More animals = more income.
16:44:06 Escape closes the menu (018). Moss/Rook/Sorrel dropped by 16:44:24 (019): Month 2, council "6 of 30", $44M. Fennel/Hazel/Quill/Nettle by 16:44:48 (020): all 9 down, $40M. Every crate auto-places itself somewhere on the plot (not where I click) -- Sorrel went to the far west corner.
- Each crate costs $1M; never said before.
16:45:0x misclick at (900,600) landed on the SE plot: "Grass $4M / Click again to buy" (021) -- nice two-step buy guard.
16:45:1x Hand error: an op I mistyped ('x=720,') then made the next click fail too ("Invalid parameters"); a move first cleared it. My typo, not the game.
16:45:28 (024): Month 3, $56.5M (from $40M), and the top banner CHANGED to "Tourist Board: 32 of 100 guests in beds a month by month 12". Sound log shows verdict.met at month 3. I never saw a "you met it" moment on screen -- it happened between my pictures; the only trace is the new banner and the icon change (palm tree/sun badge instead of the council star). So: council goal (30 by month 4) met with 32 at month 3. Menu now shows Locked +$7.8M, Roam/Hunt +$6.3M a month.
16:45:4x Escape (with menu open) -> view zoomed all the way out to the WHOLE ISLAND (025). Best moment so far: a long island of squares -- brown scrub, sand, light grass, dark forest, a grey rocky square, a colourful town with a pier in the far SE corner, small islets in turquoise sea. My plot is a tiny square in the NW. Mouse icon now highlights the wheel.
16:45:58 click "Gallimimus 12 $12M" (026): advisor "Prey first! A dozen gallimimus on grass'll double in a few months. Then raptors." So 12 = head count. Tag follows pointer.
16:46:30 click unowned grass with herd picked (029): red stamp "NOT OURS Y..." with an X, sound ui.refuse. Clear. Month 4, $61M.
16:46:48 clicking the herd button again un-picks it. Click grass: "Grass $4M Click again to buy" (030). 16:47:04 bought (031): camera flies in, -$4M, advisor "Each square's a zone. Far from town it's dirt cheap." Menu opens on Locked with all +$0M.
16:47:17 Gallimimus dropped (033): $57M -> $45M, a dozen orange runners, a row of 12 little dino icons above them + a dash slot. Menu now: Tours +$3.8M, Roam +$1.6M, Hunt +$0M a month.
- Hover Tours (034): "Builds a track / 40 wanted, 40 beds", Security 2, banner preview 40. Roam (035): "38 wanted, 40 beds", Security 1. 
- I read "40 beds" as the hotel's size: 100 guests needs more beds than I have. Nothing yet tells me how to get beds. (advisor said "resorts" at the very start.)
DECISION 2: Tours vs Roam on the grass: Tours +3.8M/40 wanted/sec 2 vs Roam +1.6M/38/sec 1. Took Tours (better on every number).
16:47:38 Tours built (036): an orange oval track and a yellow building; new button row appears: "Station +3 $8M", "Fence +2 $4M", "Guest shelter +1 $3M" -- security add-ons, I think (+N = security points). Herd icon row shows a green up-arrow (growing?).
16:47:57 click "Fence +2 $4M" (038): a fence of posts along one edge of the grass, Security 2->4, $45.1M->$41.1M. BUT the same click also hit the map under the button: the add-on row vanished and the forest square below showed "Forest $4M / Click again to buy". One click did two things (button + map) -- looks like click-through. Expected: only the fence.
16:48:14 home plot menu (039): no add-on row for the home plot (it has Tours since month 0 but no Station/Fence/Shelter offer). Hover Locked: "44 wanted, 40 beds", Security 5; Hunt: 37 wanted, Security 2 (040-041). Home plot has no track drawn even though it is on Tours.
- "40 beds" everywhere = island beds, the cap.
16:48:47 Escape -> zoom out to the island again (Escape = whole island). Month 6, "40 of 100". Advisor: "Beds are full! A resort sleeps 40 more." A new button "Resort $12M" appears above the animal row (043). Good: the game told me exactly the thing I was missing, right when I hit it.
16:49:21 Resort placed on the grass square (045): $49.3M -> $37.3M, sound build.resort. Small building visible at this zoom. Gallimimus icon row is now three rows (herd grew).
DECISION 3: Resort on the grass square (by the track) vs the home square (by the hotel). Took grass because it had the tour. Screen showed no difference I could see.
16:49:46 wheel up over the grass -> zoomed in (046). Month 7, "42 of 100", $45.4M. Resort is a big hotel building at the top corner of the grass. Gallimimus icon rows: 6+6+6+5.
16:49:58 picked "Velociraptor 6 $12M" -> no preview of what they'd do (047). 16:50:08 dropped (048): blue raptors among the orange herd, Security 4 -> 2 (out of the 3-7 band), a gold "+5" tag by the gallimimus row (births?), blue icon row of 6 with up-arrow. $33.4M. Advisor said "Then raptors" so I did; the game punished it with security and didn't warn.
16:50:19 reopen grass menu (049): add-ons now "Station +3 $8M", "Guest shelter +1 $3M" (Fence gone -- one each). Roam +$4.6M, Hunt +$4.2M.
DECISION 4: Station (+3 -> 5, $8M) vs Guest shelter (+1 -> 3, $3M). Took Station to sit mid-band. Screen: Security 5, a blue police-like building with a star (050). Roam's income rose to +$8.3M.
16:50:30 CLICK-THROUGH AGAIN: buying Station also put "Grass $4M / Click again to buy" on the SW square under the button (050). Reproduced: every add-on button click also clicks the map under it.
- Diplodocus price turned red ($32M > my $25.4M): red = can't afford. Nice.
16:50:47 Month 8, $50.7M. Advisor: "Red raptors eat faster than the gallimimus breed. Set a keep and I'll sell any above it." A new control on the grass: "Keep off <8 (-) (+)". Gallimimus row has a red down-arrow and "+13"; the first raptor icon is red. Raptors now 10.
- I read "red raptors" as the red-marked raptor icon; never sure. "+13" -- 13 born? sold? unclear. The "<8" arrow tag reads as a suggested keep.
- Hover previews: Roam "64" (Sec 4), Locked "32" (Sec 9), Hunt "37" (Sec 4, +$21M a month!). Banner real value on Tours: 78 of 100 (054). Tours wins for guests; Hunt for money.
DECISION 5: stay on Tours (78 guests) vs switch to Hunt (+$21M/month, 37 guests). Kept Tours: the goal is guests.
16:51:14 click "off" on Keep: nothing happened ("Ours" tag shown -- went to the map?). Expected it to switch on.
16:51:25 click (+): Keep became "9" (pale blue). 16:51:37 click (-): Keep 8 (057). Raptor row now shows red down arrow (being sold down to 8?).
16:51:37 Month 9, money $50.7M -> $79.9M (+$29M in one month, unexplained). Advisor: "Plant a field and the land feeds more. Takes two months." Button "Field $2M".
- Beds: hotel 40 + resort 40 = 80 < 100. I need a second resort too.
16:51:54 Field $2M clicked (058): money -2M, no field drawn at that moment; later (061) crop rows appear inside the track on the grass. Button didn't ask where -- it went to the selected square.
16:52:13 Escape x2 -> island (059). 16:52:36 bought the grass square SW of the first one (061), $73.9M; menu all +$0M.
16:52:50 Stegosaurus 4 ($16M) dropped there (062): four pink plated animals, a row of 4 icons, Security 2. Month 10, $85.9M. Tours hover: "Builds a track / 84 wanted, 80 beds"; Hunt +$8.4M, Roam +$2M.
16:53:00 Tours chosen (063): track + yellow tour building; banner fell 78 -> 74 (?). No Station/Fence/Shelter row offered this time, and the Security tag for this square disappeared.
16:53:16 island view (064): no Resort button (beds aren't full now: 74 < 80). Grey square = "High land $19M".

### 5-minute check (16:46, 16:51, 16:53 -- late, the clock ran me)
- 16:46: trying to get the herd onto grass; I know because the advisor said "prey first ... on grass"; done when the herd stands on my grass.
- 16:51: trying to stop raptors eating the herd (advisor); done when the gallimimus arrow stops being red.
- 16:53: trying to reach 100 guests by month 12; the banner says it; done when it says 100 of 100 -- but I have only 80 beds and the Resort button only appears when beds are full, so I am waiting for the game to let me build.
16:53:45 Month 11 (065): $112M, "80 of 100", Resort button back. BUG ON SCREEN: floating numbers over my land read "-1.402979015621500 7", "-1.80031392480754", "+9.18454294042903 1" -- raw unrounded decimals.
16:54:04 2nd resort on the stego square (066), $100M. Zoom in (067): "74 wanted, 120 beds" preview; add-on row is back for this square (Station/Fence/Shelter).
16:54:38 Fence bought (068) $96M, Security 4. Triceratops 4 picked and clicked on the stego square: sound ui.refuse but NO visible reason (no stamp, no word). Again at 16:54:52 (069): refused silently. I guess one species per square? Nothing says.
16:54:52 Month 12, "88 of 100", $129.4M.
16:55:06-22 bought Forest $4M SE of the stego square; camera flew to it and my next click landed on the next square: "NOT OURS YET" (072). Camera moving under the pointer caused a wrong click.
16:55:35 Triceratops placed in the forest (073), $105.4M; Tours preview "95 wanted, 120 beds", Security 2.
16:55:47 Tours chosen (074): the forest is CLEARED for the track (trees vanished) -- surprising, felt like a loss. Month 13. Advisor: "Month 12: 91 of 100. 2 more months, and $10M." Banner: "Tourist Board: 91 of 100 guests in beds a month by month 14". So I MISSED the month-12 goal (91/100); the game gave two more months and (I think) a $10M fine. Money still $145.6M so the fine didn't hurt.
16:56:04 Station in the forest (075): Security 2->5, $137.6M. Click-through again: "Grass $4M / Click again to buy" on the square under the button. This time I used it: 16:56:20 bought it (076, "Beach $4M" next door -- sand with palms is "Beach").
16:56:34 Gallimimus 12 on the new grass (077), $121.6M, Tours preview "107 wanted, 120 beds".
16:56:44 Tours chosen (078): banner "Month 13: 107 of 100. Done." Sound verdict.metLate. Month 14, $159M. Floating "+5.4" over the triceratops. So the Tourist Board goal was met one month late (it was due month 12; I had 91 then).
- Took 15.5 min from first picture to here.
16:57:09 island view (079): new banner "The investors: 107 of 200 guests in beds a month by month 20" (icon back to the star badge). No ceremony for "Done" beyond the one-line banner.
16:57:29-47 bought grass E of grass1 ($4M) and put Diplodocus 4 ($32M) on it (081): 4 long-necks. Tours preview "128 wanted, 120 beds". 
DECISION 6: Diplodocus ($32M) vs Dilophosaurus ($15M) for the new square. Took Diplodocus: big plant-eaters seemed safer for security after the raptor lesson. Screen: Security 2 (same as everything new), wanted +21.
16:57:59 Tours (082). Month 15, 111 of 200. 16:58:15 Fence; click-through again selected a forest: "Forest $8.5M" -- prices rise toward the town.
16:58:33 bought that forest, Triceratops in (084). Tours now reads "-$16M / Builds a track and a resort / 143 wanted, 160 beds" (Roam/Hunt -$13M): the resort is folded in once beds are short. Neat but only visible on hover.
16:58:43 Tours (085): track + resort, trees cleared; $113.3M. Security tag gone for this square again after a resort was built.
16:59:01-16:59:34 Station in the triceratops forest; click-through selected "Grass $8.5M"; bought it; Stegosaurus in (088): Tours preview "161 wanted, 160 beds". 
16:59:46 Tours; my next click (aimed at Fence) hit the map because the add-on row does not show right after choosing Tours -- only on reopening the square. Got "Grass $8.5M / Click again" instead (089).
17:00:04 (090) Month 17, $195.3M, 150 of 200. Advisor: "Airstrip's full! A runway lands 400 a month." Gallimimus refused again (silently) on the stego square -- the grass buy click had not registered because the camera had moved.
17:00:41 bought the grass by the beach (092) $182.8M; Gallimimus in; Tours preview "Builds a track and a resort / 184 wanted, 200 beds" but banner preview stays 150 (093) -- the airstrip caps it at 150.
17:01:15 no Runway button on the island view (095). LOST ~1.5 min (17:00:04 -> 17:01:36): advisor named a runway but not where to buy it; Resort had appeared on the island view, Runway did not.
17:01:36 clicked the home square (096): button "Runway $20M" appears ONLY with the home square selected. 17:01:55 clicked it (097): -$20M; camera jumped to the stego square (click-through under the button again). No runway visible anywhere I looked.
17:02:18 (098) Month 19: "184 of 200", $271.9M -- the runway lifted the 150 cap (wanted 184 now count).
17:02:40 bought grass next to the beach square (two clicks), Diplodocus in (099): Tours "210 wanted, 200 beds", banner preview 200. 17:02:51 Tours.
17:03:13 (101) sound verdict.met. The screen changed into something odd: the top banner is GONE, the animal row is GONE, the zone menu reads "Locked $0M / +$0M a month", "Roam $0M", "Hunt $0M" (prices in red), and a lone button "Resort $0M" sits at the bottom. Money $301M, Month 19. op=text confirms (also "+42", "+11" tags).
- Expected: "200 of 200. Done." and a next goal, like at month 13. Got: no words at all. I take it I won the investors' goal (200 by month 20) -- the sound says so, the screen does not.
17:03:46 island (102): no banner. 17:04:39 (103) after 30 s: money still $301M, Month still 19, the month bar moves but no park.month sound; fps 7.26 (op=fps). Time seems stopped at Month 19. The screen asks nothing now. W starts 17:03:13.
17:04:39-17:09:20 STUCK (W): Month frozen at 19, money frozen at $301M, bar keeps cycling, no banner, no animal buttons, every zone action reads $0M, every buy refused (ui.refuse, red X: "Forest $19M", "High land $19M", the free Resort on my own square). 
Stubborn tries: Resort $0M (picked, refused on my square, 105); click advisor (nothing, 106); click THREAT (nothing, 107); click Town ("Town" tag, refuse, 108); drag = pans the map (112); Space/Enter/p/Tab (Tab focuses the Resort button, nothing else, 113); wheel = zoom (114); speaker = mute toggles (115); corners and the money box (nothing, 117); double-click advisor, h, m, Backspace (nothing, 118). The hand has no right button, so I could not try it. fps 60.2 (op=fps) at 17:09:20; 7.26 at 17:04:39 when zoomed out with the island busy.
17:09:20 stopped play: >5 min with nothing asked.

### Memory answers (written 17:10 before looking again)
1. Next land: another grass square beside mine (~$8.5M now) -- grass + 12 gallimimus + Tours gave the most guests and money for the price. Or the grey "High land" ($19M) to find out what it does.
2. Buttons beside a square: Locked (-$1M; closes it to guests, shows income), Tours (-$4M, builds a track; -$16M when it also builds a resort), Roam (-$1M, guests walk among animals; -$13M w/ resort), Hunt (-$1M, guests shoot animals?; -$13M w/ resort). Add-ons: Station +3 security $8M, Fence +2 $4M, Guest shelter +1 $3M; Field $2M (more food, two months); Resort $12M (40 beds); Runway $20M (home square only, 400 a month); Keep -/+ (free; sells animals above the number).
3. Land used most = first grass square: gallimimus about 20 (4 rows of icons), raptors 8 (keep 8), Security 5. Going all right: raptor arrow was red (being sold down), gallimimus steady (dash).
4. Numbers on land: "Security N" 0-10, good between 3 and 7; icon rows = head count, green up arrow growing, red down falling, dash steady; gold "+N" = I don't know (born this month?); floating +/-$ = what the square earned that month.
### Check against screen (17:10:05, 120)
- Q3 wrong on count: first grass square shows gallimimus icons 6 + 6 (with a dash) = about 12, not 20; raptors 6 + 2 = 8 (dash, steady); "+11" gold tag; Security 5; crop field inside the track. Going steady, not growing. The stego square beside it has ~15 stegosaurs (5+5+4+1, green up arrow) -- growing.
- Q2: buttons as I remembered (seen in 049, 067, 096); Keep was right.
- Q4: unchanged -- nothing on screen explains "+11"/"+42".

### Step 3 (17:13): read 07-island.md §1-6, §21 and owner-notes 'Zoo, then island'; section added to README.
