# Dinopark mechanics, seat D: the smallest whole game

This design starts from the smallest game that keeps every line of the owner's notes and fits in two hours. It adds a system only when an owner line, a frame pillar, or the simulation could not do without it. It breaks no rule of the frame.

Every number carries a tag. **[D]** means derived from other numbers by arithmetic. **[M]** means measured by the simulation in `sim/`, 500 seeded islands per builder unless the text says otherwise. **[J]** means my judgment. Every tunable number lives in `sim/rules.js`, and `sim/results.md` holds the full tables.

**Headline [M]** (final rules, 500 islands per builder):

| Builder | Reaches IPO: first try / after bridge / after restart | Valuation at first check, median (p10–p90) | Clean breach (no death) | Finishes breach | Breach minutes |
|---|---|---|---|---|---|
| Random | 0% / 1% / 1% | $45M (0–371) | 46% of its 4 public parks | 89% | 41.9 |
| Greedy, never heard of the breach | 85% / 95% / 99% | $1,091M (791–1,406) | 28% | 76% | 42.6 |
| Twist-aware | 93% / 99% / 99% | $992M (862–1,173) | 68% | 96% | 35.3 |
| Careful first-timer (extra) | 14% / 45% / 58% | $638M (417–885) | 35% | 79% | 41.0 |

The twist-aware builder found no dominant build. Only 14% of its public parks are 90% safe, its commonest archetype covers 31% of them, and its best recipe, copied onto 60 fresh islands, is public and 90% safe on 23% of them [M]. Three rule changes and a round of tuning got it there (section 9.6).

## 0. What the smallest game contains

One island of 20 × 14 tiles at 100 m [J]. Five species: compies and raptors are fodder; triceratops, diplodocus and T. rex are large. Three fence tiers. Ten things to place: the frame's eight double-meaning objects (pen, route, viewing point, fence tier, station, tunnel, bunker, strongpoint) plus the visitor center and lab. Three personal-risk acts. Three operations days with one stun-or-lethal choice per incident. One breach level with one stalker, fodder packs, wandering large animals, two weapons, six detail members, breakages and a door. Section 10 lists what was cut.

**Every owner line, and where it lives.** Build then escape in first person: rules 1, 46. Tradeoffs against twist-knowers, and "the most dangerous park you can survive": rules 31–33, 47–50, section 9.6. Contained, expensive breaches from a console: rules 34–45. Personal risk that "says risky but isn't" and scales phase 2: rules 22–24, 37, 48, 52. The coward's bolt hole: rules 21, 44, 47. Detail goes first, biggest dinosaur claws into the bunker, run to a strongpoint: rules 46–47, 59. The squad as lives, scattered by cowboy moves, culled, never dying offscreen: rules 47–48, 59–60. Contain vs escape if you did well: rules 33, 63. The park as the level, each exhibit an experience, breakages before the door, linear or sprawling: rules 50–51, section 9.4. Stations within 500 m, optimized then regretted as ammunition: rules 16–17, 61. Unspoiled and prepared play: section 9.6. Seed, Series A, try again: rules 5–8, 45. Coaster-like DVE with proximity bonus and a some-but-not-too-much safety rating: rules 12–16, 25–28. Fodder raptors and big dinosaurs to avoid: rules 52–54. Cages into keeper tunnels because nobody's home: rule 62. Mild breaches as a small stun-or-lethal RTS, subverted by the cut: rules 34–43, section 9.3. A couple of hours and trimmed complexity: sections 9.7 and 10. Prebuilt late-game exhibits are out of scope, but `parts[]` and `rounds[]` leave room (section 7).

## 1. The design in one page

**A minute of building.**
1. You drag a triceratops pen onto open ground west of the lab. It snaps to 2 × 3 tiles and its outline turns green, because it stands on its home terrain (thrill ×1.1 [J]).
2. You drop a viewing point against the wire fence. The viewing point's fear gauge reads 4.0, inside the 4–6 band that guests pay full price for [J]. The exhibit's thrill reads 32 [D].
3. You try an electric fence. Fear falls to 2.8, under the band, and thrill falls to 21 [D]. You go back to wire.
4. Wire is weaker than the animal, so the daily escape chance is 15% [D]. You dig a keeper tunnel from the lab, which halves it to 8% [D].
5. The route grows to the new viewing point. Two of its tiles glow red: they are more than 500 m from a security station. You pay $5M for a station or pull the viewing point back.

**The whole builder act.**
- *Seed, 10 minutes.* Place the visitor center on the coast and the lab inland, build a first pen (no T. rex) beside the lab, and walk into it in first person. Nothing there can hurt you. Its thrill sets Series A: $40M plus $2M a point, $95–117M on the example island [D].
- *Series A, 40 minutes.* Add pens up to six and fence them, place viewing points (the route follows), buy the stations regulation demands, dig tunnels, and place the bunker and strongpoint. Three acts the game labels dangerous add a risk point each and cannot hurt you yet. Thrill, safety, capacity and projected valuation update live.

**An operations day.**
1. Over three days at 40%, 70% and 100% attendance [J], each pen rolls its escape chance, and at least one animal gets out each day.
2. The console shows the animal and the response jeep leaving the bunker; you choose stun or lethal. Guests are hurt for every second it is loose.
3. After day three the underwriters time a drill from the bunker to your top animal, and the valuation is struck. $850M takes the park public [J, tuned with the sim]; a miss earns a bridge round.

**A minute of the breach.**
1. The IPO bell rings and the bunker wall caves in. The T. rex kills four of your six detail members in the cut [D].
2. You hold a rifle with 12 rounds and a dart gun with 6 darts. Six breakages stand between you and the strongpoint door. Your two surviving members ran to stations, because you took risks.
3. You cross the lab, drop into a keeper tunnel, and come up inside the triceratops's empty pen to fix its breakage.
4. At the next viewing point a raptor pack jumps you. One gets through, and Ana steps in front of it.

**The whole run.**
- *Minutes.* Seed 10, Series A 40, operations 18, breach 35–42 [M, scripted-player medians], ending 5: 108–115 minutes [D].
- *The park is the level.* Your fences decide what is loose. Your stations decide where the ammunition is. Your risk decides where your lives wait.

## 2. Rules

Every number in this section is [J], tuned with the sim, unless tagged.

**The run**
1. A run has five acts: Seed, Series A, Operations, Breach, Ending.
2. The island is a 20 × 14 grid of 100 m tiles of water, open ground, forest or rock.
3. Money is in millions of dollars, and you cannot spend money you do not have.

**Seed**
4. You place the visitor center on a coast tile and the lab on any land tile, for $4M each.
5. The seed fund is $20M.
6. You build a pen beside the lab for any species but the T. rex; it is the seed exhibit.
7. You then walk into the seed pen in first person; nothing can hurt you, and it records no risk.
8. Series A pays $40M plus $2M per point of the seed exhibit's thrill.

**Series A: the DVE**
9. A park holds at most six pens, each with one species.
10. A pen uses its species' footprint or the larger "big" footprint.
11. A pen is "home" when at least half its tiles are its species' home terrain.
12. Each pen has one fence tier, priced per tile of edge.
13. A viewing point stands 0, 1 or 2 empty tiles from a pen; that distance is its gap.
14. Each pen needs a viewing point of its own, and every viewing point sees every pen within a gap of 2.
15. The guest route links every viewing point to the visitor center at $0.5M a tile, $1M on rock.
16. Regulation requires a security station within 500 m (5 tiles, straight line [D]) of the visitor center and every route tile.
17. A station costs $5M and $0.03M a day.
18. A keeper tunnel runs from the lab to one pen at $0.4M a tile.
19. The command bunker costs $3M and goes on any free tile.
20. The strongpoint costs $3M and stands within 500 m of the visitor center and 300 m or more from every pen.
21. A bunker 600 m or more from every pen is a bolt hole.
22. Inspecting a pen on foot records one risk point and fixes its hidden flaw, if any, for $0.5M.
23. Posting a detail member at a pen records one risk point and makes that pen's response instant.
24. Standing on a pen's viewing platform at the opening records one risk point and multiplies its thrill by 1.2.

**Ratings**
25. A view's fear is danger × gap fear factor × fence fear factor.
26. A view's thrill is (appeal + 2 × danger) × gap thrill factor × fence view factor × fear band; from rock the view factor is 1.
27. The fear band pays full thrill for fear 4 to 6 and 20% less per point outside, never below 20%.
28. A home pen gives ×1.1 thrill and a big pen ×0.9.
29. An exhibit's thrill is its best view plus half its second; the park's thrill is the sum.
30. The safety rating is 10 minus the mean fear of the counted views.
31. Guests per day are the smaller of 300 per route tile and 60 per thrill point, at $75 each.
32. The valuation is 365 × daily profit × the danger of the top animal on display × the hurt factor (1 − 1% per guest hurt, floor 0.5).
33. The IPO gate is $850M; $1,100M earns the contain choice.

**Operations**
34. Operations runs three days at 40%, 70% and 100% attendance.
35. Each day each pen escapes on its escape chance; if none does, the likeliest pen does.
36. The escape chance comes from fence strength minus danger (table E), halved for home, halved for a tunnel, ×0.7 for big, ×3 for a hidden flaw, capped at 95%.
37. Each pen has a 30% chance of a hidden flaw, which only an inspection or an escape reveals.
38. Response time is 10 seconds plus 10 per tile from the bunker, or zero with a posted member.
39. Guests hurt = attendance × danger × (response + stop seconds) ÷ 60, and each costs $0.2M.
40. Stun stops an animal in 20 seconds (30 at danger 6 or more) and lethal in 5.
41. A stunned animal closes its exhibit for half a day unless its pen has a tunnel.
42. A shot animal is replaced at full price if you can pay; otherwise its pen stands empty.
43. A standing order (stun, lethal, or smart: shoot animals worth $5M or less when stun would take over 45 seconds) can answer for you.
44. After day three the underwriters' drill adds the guests a full-attendance response from the bunker to your top animal would hurt, ignoring posts.
45. A miss earns a bridge round: $15M, one rebuild, two days at 70% and 100%; a second miss restarts Series A from its save.

**The breach**
46. On the IPO, the most dangerous animal (dearer on a tie) breaks into the bunker; it is the bunker-breaker.
47. The detail is six; the cut kills one per 3 points of the breaker's danger, rounded up, one fewer with a bolt hole, and never all six.
48. Each risk point sends one survivor to wait at a station, the farthest from the bunker first, dealt in turn.
49. Only walls hold when the power dies, and no wall holds a T. rex.
50. Each exhibit has a breakage, inside the pen if its animals are loose and at its first viewing point if they are held; the door opens when all are fixed.
51. If the fight-free tour is under 25 minutes, up to four breakages are added at viewing points within 3 tiles of loose animals, farthest first.
52. Each loose fodder pen puts three packs within 3 tiles outside it; every 2 risk points add a pack on the route of your most dangerous fodder, or compies.
53. A pack attacks when you come within a tile; in forest its lethal chance is ×1.5.
54. A loose large animal keeps within 2 tiles of its pen, charges 60% of the time when you step onto that ground, and then rests 3 minutes.
55. While you fix a breakage, a fodder pack hits 35% of the time if any fodder is loose.
56. The bunker-breaker finds you after every 13 − danger ÷ 2 minutes of walking (8 for a T. rex [D]), but never underground or at a station; it waits where you come out, and its growl sounds one walking minute before each strike.
57. You carry 12 rounds and 6 darts; rounds drive off fodder and darts drop anything, at the costs in table F.
58. A fight without the ammunition it needs uses the unarmed lethal chance; darts on fodder add half again.
59. A member with you takes any lethal hit; one who stops a large animal dies, and one who stops fodder dies half the time.
60. With no member beside you a lethal hit kills you; you reload at your last save, and the third death ends the run.
61. Entering a station saves, collects the members waiting there, and offers its one refill.
62. A keeper tunnel joins the lab to the pen tile nearest it, takes 12 seconds a tile, opens only when that pen's animals are loose, and nothing attacks underground.
63. At the door, a $1,100M park chooses escape, which ends the run, or contain: refill and face the breaker twice at its pen, where a death turns it into an escape.
64. A tile takes 20 seconds on route or paving, 30 on open ground or in a pen, 40 in forest or on rock; a fight takes 40, a fix 45, a station 20, a death 60.

## 3. The numbers

**A. Economy**

| Item | Value | Tag |
|---|---|---|
| Seed fund; Series A | $20M; $40M + $2M × seed thrill ($95–117M on island 9) | J; D |
| Bridge round | $15M, two days at 70% and 100% | J |
| Guests a day | min(300 × route tiles, 60 × thrill), $75 each | J |
| Upkeep a day | species $0.004–0.016M, station $0.03M, route tile $0.001M | J |
| A guest hurt | −1% valuation (floor 0.5) and $0.2M cash | J |
| IPO gate; contain line | $850M; $1,100M | J, tuned with M |
| Daily profit × hurt factor needed at the gate, T. rex on top | $0.233M | D |
| The same, raptor on top | $0.388M (+67%) | D |

**B. Thrill and fear**

| Factor | Values | Tag |
|---|---|---|
| Gap 0 / 1 / 2, thrill | 1.5 / 1.0 / 0.6 | J |
| Gap 0 / 1 / 2, fear | 1.0 / 0.7 / 0.4 | J |
| Wire / electric / wall, view | 1.0 / 0.85 / 0.6, or 1.0 from rock | J |
| Wire / electric / wall, fear | 1.0 / 0.7 / 0.4 | J |
| Fear band | ×1 at fear 4–6, −0.2 per point outside, floor 0.2 | J |
| Home / big / platform / second view | ×1.1 / ×0.9 / ×1.2 / ×0.5 | J |

**C. Safety rating.** 10 minus the mean fear of the counted views. Public parks average 6.5 for the greedy and twist-aware builders and 7.1 for the careful one [M]. The rating is shown, not paid: the fear band does the paying, so "some but not too much" danger is a sweet spot, not a slider.

**D. Valuation, worked [D]**, for the thrill-seeker's park (section 4). 7,200 guests × $75 = $0.540M a day, less $0.140M upkeep, is $0.400M. 365 × 0.400 × 10 = $1,460M. 13.8 guests hurt [M] leave a factor of 0.862, so $1,258M.

**E. Operations**

| Item | Value | Tag |
|---|---|---|
| Escape a day at margin ≥ 3 / 0 to 2 / −1 to −3 / ≤ −4 | 4% / 12% / 30% / 60% | J |
| Fence strength, wire / electric / wall | 3 / 7 / 10 | J |
| Modifiers | home ×0.5, tunnel ×0.5, big ×0.7, flaw ×3 (30% of pens), cap 95% | J |
| Response; stop | 10 s + 10 s a tile, 0 if posted; stun 20 s (30 s at danger ≥ 6), lethal 5 s | J |
| Incidents; guests hurt per run | 2.7–3.2 (a bridge round has two days); 20.8 greedy, 22.0 aware, 24.9 careful | M |
| Drill on a T. rex 2 / 6 tiles from the bunker | 10 / 17 guests | D |

**F. Species** (all [J]; the strike interval is [D])

| Species | Danger | Appeal | Cost | Upkeep a day | Pen | Home | Role | Rounds | Darts | Lethal armed / unarmed | Strikes every |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Compsognathus | 2 | 2 | $2M | $0.004M | 1×2 | forest | fodder | 3 | 1 | 4% / 30% | 12 min |
| Velociraptor | 6 | 4 | $5M | $0.008M | 2×2 | forest | fodder | 4 | 2 | 16% / 60% | 10 min |
| Triceratops | 4 | 5 | $5M | $0.008M | 2×3 | open | large | – | 3 | 18% / 50% | 11 min |
| Diplodocus | 3 | 8 | $8M | $0.012M | 3×3 | open | large | – | 4 | 10% / 35% | 11.5 min |
| T. rex | 10 | 8 | $14M | $0.016M | 3×3 | rock | large | – | 5 | 35% / 80% | 8 min |

**G. Parts** (prices [J])

| Part | Cost | In the builder | In the breach |
|---|---|---|---|
| Visitor center | $4M | Guests land; the route starts | Usually near the door |
| Lab | $4M | Seed building, tunnel hub | The crossroads |
| Pen | species + $0.3M a tile | Holds a species; terrain and size set thrill and escapes | Arena with a breakage; empty, a shortcut |
| Fence tier | $0.1 / 0.3 / 0.6M an edge tile | Strength against view and fear | Walls hold (not a T. rex); the rest let animals loose |
| Guest route | $0.5M a tile, $1M on rock | 300 guests a tile; the order of views | Fast ground, the spine; risk packs wait on it |
| Viewing point | $1M | Proximity: thrill and fear | Breakage site for held animals; pads |
| Security station | $5M + $0.03M a day | Required within 500 m of public tiles | One refill, a save, waiting members |
| Keeper tunnel | $0.4M a tile | Halves escapes; stun closes nothing | 12 s a tile, safe; entrance inside the pen |
| Command bunker | $3M | Response 10 s a tile | The start; far away, one fewer culled |
| Strongpoint | $3M | The regulator's vault | The goal and the contain fight |

## 4. Three example parks

All three stand on island 9 and come from the sim's builders (`node sim/examples.js --seed 9`). Legend: `~` water, `.` open, `"` forest, `^` rock, `#` route, `*` viewing point, digits pens, `V` visitor center, `L` lab, `S` station, `B` bunker, `H` strongpoint.

**The careful first-timer** keeps every fence at or above its animal's danger, buys a spare station, stuns, and inspects every pen. Its park is linear [M].

```
   ABCDEFGHIJKLMNOPQRST
 1 ~......~~~..~444.~.~
 2 ~............44455.~
 3 ~~.......S...44455~~
 4 ~~........##**#*...~
 5 ~.........#2223333"~
 6 ~........L*2223333"~
 7 ~~........#2223333~~
 8 ~......11.#"S*^*"""~
 9 ~....."11"#""###."~~
10 ~.....""***###B"..~~
11 ~~....""""#...""...~
12 ~.....H~~"#V.....~.~
```

Pens (thrill, daily escape): 1 raptor, electric, tunnel (33.7, 3%); 2 triceratops, electric, big (20.9, 1%); 3 T. rex, wall, big (56.7, 8%); 4 diplodocus, wire, tunnel (27.7, 3%); 5 raptor, wall, tunnel (10.9, 2%).

Ratings [M]: thrill 149.9, safety 6.9, 7,200 guests (demand 9,000), 36 guests hurt (12 in the drill) because every response drives 40–80 seconds, valuation $942M mean and $973M played: public. Risk 5, all inspections.

**The thrill-seeker** is the greedy builder: no knowledge of the breach, maximum valuation. It posts a member at every pen, stands on two platforms, puts the bunker forward, and buys only the two stations regulation needs. Its park is a sprawling ring [M].

```
   ABCDEFGHIJKLMNOPQRST
 2 ~........333.......~
 3 ~~.222..*333......~~
 4 ~~.222..#333.......~
 5 ~..22211*........."~
 6 ~..22211#LB..^^^44"~
 7 ~~...*11#S...^^^44~~
 8 ~....#.**.S555^^"""~
 9 ~....#*##""555*"."~~
10 ~.....""#""555#"..~~
11 ~~....""*######"...~
12 ~......~~"*V....H~.~
```

Pens: 1 triceratops, wire, tunnel, platform (38.6, 8%); 2 diplodocus, wall, big, tunnel (7.0, 1%); 3 T. rex, wall, tunnel, platform, inspected (45.4, 6%); 4 raptor, electric (11.8, 6%); 5 diplodocus, wire (21.1, 12%).

Ratings [M]: thrill 123.9, safety 7.1, 7,200 guests, 13.8 guests hurt, 10 of them in the drill, because posts make responses instant, valuation $1,258M mean and $1,270M played, above the contain line. Risk 8. It has less thrill than the careful park and sells for $316M more: its posted members cost nothing until the breach.

**The twist-knower** is the twist-aware builder. Its first try here was a timid three-pen park (wire triceratops, walled T. rex, walled raptor, risk 1) that clears the gate 57% of the time [M]. It missed at $831M, missed again after the bridge at $821M, and restarted Series A. This is the restart:

```
   ABCDEFGHIJKLMNOPQRST
 2 ~.......111........~
 3 ~~...222111.......~~
 4 ~~...222111..333...~
 5 ~....222**##*333.."~
 6 ~.......#L.B#333"""~
 7 ~~......*..**^^^""~~
 8 ~......"SH"#4444"""~
 9 ~....."""""#4444."~~
10 ~....."""*"#4444..~~
11 ~~...."""###..""...~
12 ~......~~"*V.....~.~
```

Pens: 1 diplodocus, wire, tunnel (27.7, 3%); 2 diplodocus, wall (7.8, 2%); 3 T. rex, wall, tunnel (37.8, 6%); 4 diplodocus, wire, big, tunnel (22.7, 4%).

Ratings [M]: thrill 96.0, safety 7.2, 5,400 guests, 17.9 hurt, valuation $914M mean and $879M played: public by $29M. Risk 4, all posts. One dangerous animal, the rest slow herbivores that make no packs, and its one station and the strongpoint beside the lab.

## 5. The levels the generator makes

Each level is `generateBreachLevel(park, risk, "example-9")`. Lower-case letters are breakages, `p` a fodder pack, `x` a risk pack, `M` a station with members waiting. Minutes are the scripted player's mean over 400 plays [M]; par is the fight-free tour [D].

**The careful park, a linear level.**

```
   ABCDEFGHIJKLMNOPQRST
 1 ~......~~~..~444.~.~
 2 ~............4d455.~
 3 ~~.......M...44455~~
 4 ~~........##**#e...~
 5 ~.........#2223333"~
 6 ~........Lx2b23c33"~
 7 ~~....p...#2223333~~
 8 ~......a1.x"Mg^i"""~
 9 ~....."11"#p"###."~~
10 ~.....""h*f###B"..~~
11 ~~....""""#...""...~
12 ~.....H~~"#V.....~.~
```

The T. rex leaves pen 3 and strikes every 8 walking minutes. The cull takes 4; the 2 survivors wait at M8 and J3 because of the 5 inspections. Loose: pen 1's raptors, the triceratops, the diplodocus. The wall holds pen 5's raptors, so their breakage `e` sits at viewing point P4. Objectives: five exhibit breakages (`a`–`e`) and, because a line makes a short tour, four pads (`f`–`i`). Spawns: three raptor packs round pen 1, two risk packs, two wanderers. Tunnels into pens 1 and 4. The bunker O10 is mid-line and the door G12 at the west end, so the route runs north and east first (`g i c e d`) and then sweeps west down the line (`b f h a`). Par 24.9 minutes; 45.1 played, 32% clean, 74% finished [M].

**The thrill-seeker's park, a sprawling level.**

```
   ABCDEFGHIJKLMNOPQRST
 2 ~........333.......~
 3 ~~.222..*3c3......~~
 4 ~~.222..x333.......~
 5 ~..22211*......p.."~
 6 ~..2221a#LB..^^pd4"~
 7 ~~...b11#M...^^^44~~
 8 ~....#.**.M55p^^"""~
 9 ~....x*##""5e5*"."~~
10 ~.....""#""555#"..~~
11 ~~....""f###x##"...~
12 ~......~~"*V....H~.~
```

The T. rex comes from pen 3 next door; no bolt hole, so the cull takes 4. Risk 8 scatters both survivors to the only two stations, J7 and K8. Loose: the triceratops, the raptors, the pen 5 diplodocus. The walled diplodocus stays put, so its breakage `b` is at its viewing point F7. Objectives: `a` H6, `b` F7, `c` K3 inside the T. rex pen, `d` Q6 inside the raptor pen, `e` M9, and one pad, `f` I11. Spawns: three raptor packs round pen 4, four risk packs (I4, F7, F9, M11), two wanderers. Tunnels into pens 1 and 3. The route loops west (`a b f`), south (`e`), north (`c`) and east (`d`) to the door at Q12, and all the ammunition is in the middle. Par 27.1 minutes; 45.9 played, 21% clean, 80% finished [M].

**The twist-knower's park.**

```
   ABCDEFGHIJKLMNOPQRST
 3 ~~...2221a1.......~~
 4 ~~...222111..333...~
 5 ~....222b*##*3c3.."~
 6 ~.......#L.B#333"""~
 7 ~~......g..xh^^^""~~
 8 ~......"MH"#4444"""~
 9 ~....."""""#4d44."~~
10 ~....."""f"x4444..~~
11 ~~...."""###..""...~
12 ~......~~"eV.....~.~
```

The T. rex comes from pen 3 and the cull takes 4. Both survivors wait at the one station, I8, three tiles from the bunker. Two diplodocus herds wander; the walled one is held, so its breakage `b` is at I5. No raptors are owned, so the two risk packs are compies. Four exhibit breakages and four pads; tunnels into pens 1, 3 and 4. Par 21.7 minutes; 29.2 played, 86% clean, 100% finished [M]. The easiest level belongs to the park worth $344M less than the thrill-seeker's.

## 6. Paper playtest: the first ten minutes in the thrill-seeker's park

I played the level in section 5 by hand. Clock times are [D] from rule 64; the dice are mine, with odds given where a roll matters.

**0:00, bunker K6.** The T. rex comes through the wall and four members die holding it. You are alone with 12 rounds and 6 darts; Ana waits at K8 and Paul at J7. The bunker sits inside the diplodocus's ground, so it never "enters" and does not charge, but J7, the lab and the whole west lie on the triceratops's ground. *Decision:* Paul first (40 seconds through the lab, onto the trike's ground alone: 60% × 18% = 11% chance of death [D], reloading at the bunker), straight to a breakage (the same odds at every encounter, with no lives), or Ana first (K7 then K8 never touch the trike's ground). *Choice:* Ana. The scripted player fetches the nearest member, Paul, and eats the 11%. A real decision in the first ten seconds, read off the map you built.

**1:10, station K8.** Ana joins; the game saves. *Decision:* spend K8's refill now or keep it. You are full, so keep it. Then fetch Paul: K7 → J7 enters the trike's ground with Ana beside you. The trike charges (60%); three darts drop it (6 → 3) and its 18% misses. At 2:40 it is down for three minutes, and Paul joins at J7 at 3:00.

**3:00, J7.** *Decision:* the T. rex pen breakage `c` (1:44 by the lab and the T. rex tunnel; its owner is out), the triceratops pen breakage `a` (0:44 by the other tunnel; its owner sleeps 2:40 more), or the diplodocus pen `e` overland. *Choice:* `a`, because the sleeping trike is a closing window. At 3:44 you climb out of the hatch at H6 inside the empty pen. The fix takes 45 seconds; no fodder wave comes (35%).

**4:29, pen 1.** Breakage `b` is two tiles west at F7, the walled diplodocus's viewing point, with a risk pack on it. *Decision:* rounds (4 per raptor pack, 16% lethal), darts (2 per pack but 24% lethal, and only 3 left), or leave it and come back west later. *Choice:* rounds. The pack jumps you at G7; one raptor gets through (16%), and Ana takes it and dies with it (50%). You fix `b` at 6:29, and a second pack comes over the fence while you work (35%): four more rounds.

**7:54, F7: 4 rounds, 3 darts, one member.** *Decision:* push south to `f` (F8 passes the F9 risk pack, which would take your last rounds), walk back to J7 for its one refill (1:40 through the empty triceratops pen, the shortcut, avoiding F9), or go to K8 (farther). *Choice:* J7 through the pen. This is the owner's regret beat: the thrill-seeker bought the two stations regulation demanded and put both in the middle, so every refill pulls you back to the hub and the raptors' east side has no ammunition at all.

**9:54, J7.** Refilled and saved. You have walked 5.4 minutes, so the T. rex is due in 2.6 more. *Decision:* tunnel into the T. rex pen now, fix `c`, and meet the rex with a full dart gun when you surface, or do `e` and `f` first and take the strike in the open. *Choice:* the tunnel. The next minute starts at J4, one tile from the I4 risk pack.

**Beats the playtest broke, and the rule changes they forced.**
1. *Scatter.* Members waited at the station nearest the riskiest exhibit, here beside the bunker: nothing to find. New rule 48 sends them farthest from the bunker first. I also tried keeping one member with the player; that made the twist-aware builder 73% safe and let a raptor-headlined recipe go public and 90% safe on 53% of fresh islands [M], a dominant build, so I reverted it. With both stations at the hub the pickup here stays short, but the map still makes its order a decision.
2. *Packs.* Raptor packs spawned inside the empty raptor pen, which contradicts the owner's "nobody's home". Packs now spawn outside their pen (rule 52).
3. *Padding.* A padding breakage went to a dead-end viewing point by the visitor center: a dull fetch. Pads now go only to viewing points within 3 tiles of loose animals (rule 51). Here it is `f` at I11, facing the loose diplodocus.
4. *The stalker.* The T. rex could strike inside a keeper tunnel, which breaks the frame's "safe route between pens". It now waits where you come out (rule 56).
5. *Silence.* The T. rex is absent from 0:00 to about 13:00 because it strikes on walking time. Fix: a growl sounds one walking minute before each strike. It changes no odds, so the sim's numbers stand, and it turns the wait into a decision: refill first, or meet it at a tunnel exit with full darts.

After fixes 1–4 the 60-island check read A 15% and D 23%. The 500-island run reads A 14% and D 23% [M].

## 7. Data shapes

```ts
type Tile = number;                       // y * 20 + x on the 20 x 14 island
type SpeciesId = 'compy' | 'raptor' | 'trike' | 'diplo' | 'rex';
type Terrain = 'water' | 'open' | 'forest' | 'rock';
type FenceTier = 'wire' | 'electric' | 'wall';

interface Species {
  id: SpeciesId; name: string;
  danger: number; appeal: number; cost: number; upkeepPerDay: number;
  footprints: [number, number][]; bigFootprints: [number, number][];
  home: Terrain; breachRole: 'fodder' | 'large'; seedAllowed: boolean;
  roundsToDriveOff: number | null; dartsToDrop: number;
  lethalChance: { armed: number; unarmed: number };
}

type Part =
  | { kind: 'visitorCenter' | 'lab' | 'bunker' | 'strongpoint' | 'station'; tile: Tile }
  | { kind: 'route'; tiles: Tile[] }
  | { kind: 'viewingPoint'; tile: Tile; pen: PenId }
  | { kind: 'pen'; id: PenId; species: SpeciesId; tiles: Tile[]; big: boolean; fence: FenceTier }
  | { kind: 'tunnel'; pen: PenId; lengthTiles: number };
type PenId = number;

interface RiskActs { inspected: PenId[]; posted: PenId[]; platform: PenId[] } // risk = total length

interface ParkState {
  version: 1;
  islandSeed: number; terrain: Terrain[];          // 280 tiles
  parts: Part[];                                   // later DVEs append parts
  risk: RiskActs;
  consoleOrder: 'ask' | 'stun' | 'lethal' | 'smart';
  rounds: { name: 'seed' | 'seriesA' | 'bridge'; amount: number }[];  // later rounds append
  money: { spent: number; cash: number };
  operations: {
    days: { attendance: number; incidents: { pen: PenId; responseSec: number; lethal: boolean; hurt: number }[] }[];
    drillHurt: number; valuation: number; public: boolean;
  } | null;
}

interface BreachLevel {
  seed: string; start: Tile; goal: Tile;
  breaker: { pen: PenId; species: SpeciesId; strikeEveryWalkSec: number };
  detail: { size: number; cull: number; boltHole: boolean; withYou: number };
  stations: { tile: Tile; waiting: number }[];      // each has one refill
  breakages: { tile: Tile; pen: PenId | null; where: 'pen' | 'view' | 'pad' }[];
  loose: PenId[]; held: PenId[];
  packs: { tile: Tile; species: SpeciesId; source: 'pen' | 'risk' }[];
  wanderers: { pen: PenId; species: SpeciesId; zone: Tile[] }[];
  tunnels: { pen: PenId; entrance: Tile; lengthTiles: number }[];
  stepSeconds: number[];                            // per tile; Infinity = blocked
  parMinutes: number; containOffered: boolean;
}
```

`generateBreachLevel(park, risk, seed)` reads only `ParkState`; its one random draw, pack placement, comes from `seed`. The headless players in `sim/park.js` (builder) and `sim/breach.js` (breach) are seeded and can be ported as the game's scripted player.

## 8. Risks

**1. The builder does not feel like a whole game.** The greedy search puts a T. rex on top in 95% of parks, and only 1.5 of 4 layout families come within 10% of each island's best valuation [M]. If players find one shape and one headliner, pillar 1 fails however good the breach is. *Measurement:* unspoiled testers build twice; count distinct layouts within 10% of each tester's best and the share who rebuild unprompted. *Trigger:* fewer than two families within 10% on half the islands [J]; then widen the gap factors and the capacity per route tile.

**2. Unspoiled players stall at the gate.** The careful first-timer goes public 14% of the time first try, 45% after the bridge, 58% after a restart; the greedy unspoiled player 85% first try [M]. *Measurement:* first-try IPO rate and minutes to the IPO among testers who have not heard of the breach. *Trigger:* under 60% reach the breach within 75 minutes [J]; then show each post's saving on the incident card, or lower the gate.

**3. The breach overruns the clock or the patience.** Median breach minutes are 41.7 greedy, 34.7 aware and 40.7 careful, with a greedy p90 of 52.8, against the frame's 30–40; a thrill-seeker finishes 76% of breaches but only 28% clean [M]. *Measurement:* tester breach minutes, deaths, and quits after the first death. *Trigger:* a median over 40 minutes or a finish rate under 75% [J]; then cut par from 25 to 20 minutes or the step times by a quarter.

A known soft spot: when every station stands near the bunker, scatter costs little (the twist-knower's restart park). Measure the mean walk to scattered members among twist-aware parks; the prepared, untested fix leaves scattered members at their posted pens when no station is 300 m or more from the bunker.

## 9. The seven open questions

### 9.1 The DVE builder

**Chosen.** You place pens (with a fence tier), viewing points, stations, tunnels, the bunker and the strongpoint freely on the grid, in any order after the seed. The route grows itself as the shortest path from the visitor center to each viewing point, and you can drag it longer: each tile carries 300 more guests but costs money and may need another station. That trade is the coaster in this builder. Red tiles demand stations; the bunker and strongpoint are required before opening. The constraints are rules 9–24.

**Why a few parts make many layouts.** Four pulls disagree, and the terrain moves all of them. The fear band gives each species its own sweet spot: a raptor at gap 0 behind wire (6.0) or electric (4.2), a triceratops only behind wire (4.0), a T. rex behind a wall at gap 0 (4.0), electric at gap 1 (4.9) or wire at gap 2 (4.0), and a diplodocus never, so it sells on appeal [D]. Home terrain halves escapes and adds thrill. Rock viewing points see over walls. Each route tile buys capacity and may cost a station. Measured: sprawl is the best family on 37% of islands, line 27%, ring 25%, cluster 11%, and greedy parks come out 72% sprawling, 16% linear, 11% compact [M].

**Rejected: a track-ride builder** laying coaster track past pens. It is the owner's own image, but it adds a second construction system with physics, the track means nothing in the breach that the route does not already mean, and it would push Series A past 45 minutes.

### 9.2 Ratings and valuation

**Chosen.** Thrill per view with a fear band (rules 25–29); guests = min(300 × route tiles, 60 × thrill) at $75; valuation = 365 × profit × top danger × hurt factor. Gates: Series A = $40M + $2M × seed thrill, IPO $850M, contain $1,100M. The gate sits near the greedy builder's p10 ($791M), so a valuation-chaser clears it 85% of the time and a timid park 14% [M].

**Rejected: a multiple that grows smoothly with thrill** (thrill ÷ 10, my first draft). The sim killed it: twist-knowers built parks without a T. rex that still cleared the gate and then walked a soft breach. With the top-danger multiple, dropping the T. rex costs 40% of the valuation [D]. The twist-aware builder keeps it in 85% of parks; its parks without one survive 84% of plays but are worth $946M against $1,008M [M].

### 9.3 Operations and small breaches

**Chosen.** Three days, at least one incident a day (3.1–3.2 a run for the greedy and twist-aware builders [M]). Each incident is one decision, stun or lethal, made while the response jeep drives across the top-down map. Stun keeps the animal but leaves it loose 15–25 seconds longer and closes the exhibit half a day unless tunneled; lethal hurts fewer guests and costs the animal. A standing order answers for you, which is how the headless player runs; the builders shoot 1.1–1.4 animals a run [M].

**The wrong expectation.** Every operations breach is handled by other people and counted in guests and dollars, so danger looks like a spreadsheet and the detail like a resource to post. Posting at every pen maximizes valuation (the greedy builder averages 7.9 risk points [M]), and each post is a life the breach will hide.

**Rejected: a real-time RTS** with jeeps and marksmen to steer, the owner's "little RTS" taken literally. It would be a third control scheme in a two-hour game and need unit AI the breach never reuses. Every decision that sets up the twist (posts, bunker distance, stun or lethal) survives in the one-decision console.

### 9.4 The park-to-level generator

**Chosen.** `generateBreachLevel(park, risk, seed)`: (1) the breaker is the top-danger animal; (2) walled pens below danger 10 are held, the rest loose; (3) every tile gets a step time; (4) tunnels open into loose pens; (5) one breakage per exhibit, in the pen or at a held pen's viewing point; (6) fodder packs, risk packs and wander zones; (7) cull and scatter; (8) pads at viewing points facing loose animals until par reaches 25 minutes; (9) unreachable breakages dropped; (10) par recorded. Only step 6 draws random numbers.

**Linear and sprawling.** On the careful linear park the tour from a mid-line bunker to an end door is short, so the generator adds four pads and the player walks the line out and back past every exhibit twice. On the thrill-seeker's sprawling ring the six breakages already pull the player round the loop, so one pad is enough. Across 500 greedy parks, linear levels take 41.1 minutes (29% clean), sprawling 43.4 (28%) and compact 39.9 (25%) [M]: the shape does not decide survival; the choices do.

**Rejected: the guest route as the level**, walking the exhibits in visiting order. It keeps the intended sequence but never enters a pen, losing "nobody's home" and the tunnels, and it turns a line into a corridor and a sprawl into dead ends.

### 9.5 The first-person half

**Chosen.** Walk, sprint and interact; rule 64's step times are the pace. A rifle drives off fodder and a dart gun drops anything. Packs jump you when you come close, large animals charge when you step onto their ground, and the bunker-breaker hunts on a walking timer but waits outside tunnels and stations. The members with you are invisible until a lethal hit, when one appears and stops it. The cull is ceil(danger ÷ 3), one fewer with a bolt hole; scattered members wait at stations, so finding them means walking your own station cover. Stations save; a death reloads; the third ends the run. In the thrill-seeker's level a run averages 1.6 lethal hits from the T. rex, 1.4 from packs, 0.7 from wanderers and 0.6 from fix waves [M].

**Rejected: a health bar and medkits, with members as AI companions.** It is familiar and gives constant combat, but the owner asked for a squad that appears and takes the hit, and companion AI is the most expensive system in a shooter.

### 9.6 Twist resistance

**The argument.** (1) The multiple is the top danger: a park without a T. rex needs 67% more daily profit [D]. (2) The top animal is the breaker, and the cull (4) and strike interval (8 minutes) scale with it [D]. (3) No wall holds a T. rex. (4) Walls hold the rest but push them out of the fear band: a walled raptor at gap 0 earns 41% of a wired one [D]. (5) Posts and platforms pay in operations and scatter lives in the breach. (6) A bolt hole saves one member but costs response time and drill guests, 17 against 10 [D]. (7) An efficient station cover leaves fewer refills. Across the twist-aware builder's public parks, valuation and survival correlate at −0.52 [M].

**Example builds**, each copied onto 60 fresh islands under every rule set [M]; cells read public % / clean survival where public / public and 90% safe %:

| Recipe | v0 | v1 | v2 | v3 (final) |
|---|---|---|---|---|
| twin T. rex, one walled, one hire | 77% / 91% / 60% | 83% / 83% / 45% | 83% / 54% / 0% | 83% / 54% / 0% |
| twin T. rex, one walled, four hires | 5% / 98% / 5% | 83% / 83% / 45% | 83% / 54% / 0% | 83% / 54% / 0% |
| twin T. rex, one walled | 52% / 88% / 30% | 52% / 88% / 30% | 52% / 61% / 0% | 50% / 62% / 0% |
| bolt hole, guard on the T. rex | 70% / 86% / 35% | 70% / 86% / 35% | 70% / 86% / 35% | 12% / 93% / 10% |

Each rule change closes its recipe: hires out (v1), no wall holds a T. rex (v2: twin-rex recipes fall to 0% public and safe), the drill (v3: the bolt hole falls from 35% to 10%).

**Rule history** [M, 500 islands each, final tuning]:

| Rules | Aware IPO, clean | Greedy clean | A | D | Dominant? |
|---|---|---|---|---|---|
| v0: hires, walls hold a T. rex, no drill | 93%, 83% | 40% | 44% | 50% | yes |
| v1: hires cut | 95%, 68% | 27% | 15% | 25% | no |
| v2: no wall holds a T. rex | 95%, 67% | 27% | 14% | 25% | no |
| v3: drill, gate $850M (final) | 93%, 68% | 28% | 14% | 23% | no |

With today's tuning only v0 fails. Under the tuning of the day v1 and v2 failed test D too (the walled twin T. rex on 53% of fresh islands, later the bolt hole); narrow recipes hide in a 500-island average, so the exploit table replays them directly.

**An unspoiled run is still winnable.** A player who chases the valuation meter goes public 85% of the time first try and 99% after a restart; a careful one 58% after one restart, and can restart again. Because deaths reload at stations, they finish 76% and 79% of breaches. Knowing the twist lifts clean survival from 28% to 68% for 9% of the median valuation [M]: an advantage, not a solution.

### 9.7 Pace and tone

| Beat | Minutes | Tone |
|---|---|---|
| Seed, ending in the safe walk into the pen | 10 [J] | Bright; the game calls the walk dangerous and is wrong |
| Series A, top-down | 40 [J] | Tycoon: meters, money, red tiles |
| Operations, console | 18 [J] | Control-room comedy; guests are numbers |
| The bell and the cut | 1 | The console goes dark, the wall comes in, the cull happens in front of you |
| Breach, first person | 35–42 [M] | Horror in your own park |
| Ending | 5 [J] | Escape, contain, or lost |

The run is 108–115 minutes [D]; a bridge round adds about 12 [J]. Endings: escape (reach the door; the park is lost), contain (offered to 55% of greedy, 20% of twist-aware and 10% of careful public parks, won 45%, 57% and 43% of the time [M]), or lost (the third death). Missing the IPO is not an ending; it restarts Series A.

**Rejected: a breach on a fixed clock**, arriving on day three whatever the valuation. It guarantees everyone reaches the breach, but the owner ties the breach to going public, and pillar 2 needs it to come only on success. The bridge round and restart protect the clock instead.

## 10. Cuts, merges, and what goes first

**Cut.**
- *Hired bodyguards.* The sim showed that buying lives solves the breach (section 9.6).
- *Systems.* Health bars and medkits, research, staff, guest AI, weather, animal welfare as a stat, companion AI, melee, crafting, and any third weapon.
- *Content.* Second DVEs and later funding rounds.

**Merged.**
- Save points into stations.
- Welfare into home terrain and pen size.
- The frame's "test" into the opening-day platform, and its "errands" into posts.
- Relays and objectives into one thing, breakages.
- The regulator's vault and helipad into the strongpoint.
- Every tunnel starts at the lab, so the tunnel network is one hub, not a graph.

**Cut first if the build runs late: the live console.**
- *What replaces it.* Incident cards: a still frame of the escaped animal, the response time, and two buttons, stun and lethal.
- *What survives.* The headless player and the sim already use standing orders, so nothing downstream changes.
- *What it costs.* The "little RTS" feel the owner named, but not the stun-or-lethal choice.
- *Cut second.* Padding breakages. Levels get shorter and the generator still works.

