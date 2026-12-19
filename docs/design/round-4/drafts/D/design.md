# Draft D. Eggs and rivals: rounds 4 to 6

Written 2026-12-19 by seat D of design round 4, blind to the other seats. It replaces 04's rounds 4
to 6 and 06 section 3 rule 3 for the first half. The rules are in section 3; [`sim.mjs`](sim.mjs)
plays them on the scripted parks and prints the table in section 10. Every number is labelled:
*measured* (by what), *research* (which file), or *guess*. Most are guesses the sim tuned.

The owner's words this draft starts from:

> You may find yourself wanting to start a breeding operation as dinosaur eggs are expensive and
> you're not the only dinosuar park around!

## 1. The idea in one sentence

**Guests pay to be among many raptors, raptors come as eggs that three rival parks bid up every
day, and every raptor a guest sees from the track by day is in reach of the walk at night.**

The price of eggs is the engine. The asks need about 26 raptors on open ground by the cut (median,
*measured*: sim, follower parks). Buying them all pushes the price up, the rivals push it further,
and the hatchery that answers the price grows the pack whether the player watches it or not.

## 2. Why a zoo gets old, as the player meets it

Round 4's letter carries one line under the Ministry's: "Three other parks show the same pens."
From that round on a pen draws a quarter less each round (rule 1). The player sees it three ways.
Every pen's gate sign shows its guests a quarter lower when the round opens, with a small rival
poster beside the number. The hand's ghost over a new pen shows a smaller +N than the same pen
showed in round 3. The safari tile's ghost shows +40 for every raptor in it.
A park of pens alone meets none of rounds 4 to 6 (*measured*: sim, pensOnly, 0 of 20 each).

## 3. Rules

1. **A pen draws less each round** because the rivals show the same pens: 75, 56 and 42 percent of
   its round-3 draw in rounds 4, 5 and 6 (06's *guess*, a quarter less a round; 0.8 let pens alone
   meet round 4 in the sim). 04's novelty (1, .5, .25) stays.
2. **A ground is a strip dragged out.** It is 3 to 5 cells wide and at least 4 long. A track lays
   itself down its middle and joins the nearest path; the game lays the join (04 rule 2). Land costs
   $0.15M a cell and the join $0.2M a cell (*guess*). Five cells is the widest because every cell
   of a ground must lie within 2 cells of the track (rule 10). A ground grows by dragging its end.
3. **A ground holds heads.** A raptor needs 2 cells, a plant-eater 3 (*guess*). Each raptor head
   draws 40 guests a day, each plant-eater 25 (*guess*: a first raptor pen's 240 over the 6 it
   counts at the cut, research/data rounds.json). Heads over the room draw nothing. A ground is
   seen when its track joins the path, kept when a keeper yard reaches its gate (04 rule 4), and
   draws 70 percent if unkept (*guess*). Unspoilt is 04's, read from the track (not simulated).
4. **Eggs.** Animals for grounds come as eggs from the egg card. An egg hatches overnight, so it
   draws from the next day. A raptor egg opens at $1.8M, a plant-eater egg at $1.0M (*guess*).
   Each egg anyone buys raises its price 2 percent. Each night the price moves 15 percent of the way
   back to its opening price (*guess*). A sold head brings 60 percent of the price and lowers it one
   step (*guess*). Pens keep their fixed prices: a pen's animals come grown, as today.
5. **The hunt** (round 5). A lodge ($10M, upkeep $0.4M, *guess*) dropped on a raptor ground makes
   it the hunt: its heads draw 1.5 times. Each night the hunt takes 2 raptors while the ground holds
   more than 4, and pays $1.5M for each (*guess*). The hunt is the only thing that uses animals up.
6. **The hatchery** (round 5). A building ($18M, upkeep $0.4M, *guess*, tuned) on a raptor ground.
   While it is on and the ground holds 2 or more, it lays 2 eggs a night onto that ground. It does
   not stop at the room. A ground over its room is **crowded**: its sign shows the crowded icon, the
   extra heads draw nothing, and it breaks out three times as often (*guess*). The brakes are the
   player's: sell heads, switch the hatchery off, or let the hunt take them.
7. **The ride** (round 6). A stable ($8M, upkeep $0.4M, *guess*) dropped on a plant-eater ground.
   After 2 days kept, its herd is tame and draws 1.6 times (*guess*). Its sign shows a saddle that
   fills over the two days.
8. **Three rivals bid.** A is a safari park, B a hunting park, C a zoo. Each open rival buys raptor
   eggs every day: A 0 to 5, B 1 to 6, C 0 to 2 (*guess*; how many is the seed's). B closes after
   an accident in round 5's first two days, A in round 6's first three, and C falls behind as its
   pens age (rule 1). The egg card shows the four parks' posters by guests a day, the player's
   own fourth in round 4, and a paddle on each rival with the eggs it bought yesterday.
9. **The rounds' numbers** (*guess*, tuned by the sim; today's in brackets, research/builder.md):
   guests asked 1250, 1800, 2450 (1100, 1330, 1500); grants $60M, $35M, $35M (40, 45, 45: the same
   $130M, moved to round 4 where the first ground is stocked); last open column 23, 25, 29 (21, 23,
   29); days 3, 2, 3 as today.
10. **Seen by day is in reach by night.** Every cell of a ground is within 2 cells of its track. A
    cell is drawn at 24 m at night (research/data README), so every head on a ground stands 12 to
    48 m from the track, inside the band's 48 m. The track's far halt is one of the band's jobs, so
    the walk runs along the track (*guess*: my reading of 05's walk; see section 11).
11. **When no ground fits**, the advisor lights the pen that draws least and offers it for its land
    (04 rule 9: a pen sells for half its animal). At most two pens a ground.
12. **Fourth to first.** The rivals' fates are rule 8's. When the player's poster tops the card, the
    round's letter carries one line: "From fourth to first: the top dinosaur attraction in the
    world." No rank is kept anywhere else.

## 4. Round by round

| | Round 4, the licence | Round 5, the headline | Round 6, IPO |
|---|---|---|---|
| Letter | The Ministry: "Operate under the Dinosaur Parks Act." Note: "Three other parks show the same pens." | The Tourist Board: "Give guests a hunt." | The underwriters: "Fill the park for the float." |
| New | The Act (as today), the safari ground, the egg card | The lodge, the hatchery; the tyrannosaur as today | The ride; the Ice Age project as today |
| Gesture | Drag a strip from the safari tile; the release buys the eggs | Drag a second ground, drop the lodge on it; drop the hatchery on a ground | Drag a plant-eater ground, drop the stable on it; stake the Ice Age parts |
| The one decision | How many eggs today: the price climbs with each, eases overnight, and the rivals buy too | Breed or buy: $18M for 2 eggs a night, or eggs at the rivals' price | What the last land holds: a ride that tames, or more raptors; when to switch the hatchery off |
| Cost | Act $34M to $58M (3 to 6 stations, as today's parks build); ground $3M to $6M; 10 to 12 eggs at $1.9M to $2.8M (*measured*: sim, follower seeds 1, 5, 9, 14) | Lodge $10M; hatchery $18M; eggs at $2.3M to $3.3M (*measured*: sim, at round 5's open) | Stable $8M; plant-eater eggs at $1.0M; parts $0.5M each |
| The screen shows it mattered | Cars on the track; the ground's sign +N; the card's price and the rivals' paddles | The lodge's sign: 2 a day and the fee; the hatchery's board counting up; the crowded icon | The saddle filling; riders on the herd; a rival's poster stamped Closed; the line "From fourth to first" |

**The first-timer's first two minutes.**
- *Round 4.* The letter card (20 s). The advisor names the control room, then the stations, as
  today; the first-timer reads the s.7 sentence and places the control room. The two minutes are
  the Act's, stranger I's "a checklist". The safari tile lights when the Act stands, on day 2 for
  the first-timer, and the first ground is down at minutes 11 to 13 (*measured*: sim, first-timer
  seeds 1 to 6, with the guessed 4 minutes lost on the Act and 3 on the first ground).
- *Round 5.* The letter. The lodge tile lights and the hunt ground's ghost shows "×1.5" and "2 a
  day". The drag and the lodge take the two minutes. The hatchery tile lights next.
- *Round 6.* The letter. The stable tile lights; the drag of a plant-eater ground and the stable.
  The saddle sign starts filling. The Ice Age letter follows as today.

## 5. Eggs and breeding

**Why the price rises.** Rule 4 moves the price with every egg bought, the player's and the
rivals'. A round-4 ground of 9 eggs moves it 20 percent; B alone adds up to 12 percent a night. The
night eases it back 15 percent of the way. So buying in one day costs more than buying over three,
and the player sees why on the card: the rivals' paddles. The raptor egg goes from $1.8M at round
4's open to $2.3M to $3.3M at round 5's (*measured*: sim, optimiser parks) and to about $4.7M in
round 6 (*measured*: sim, first-timer seed 1). It falls when B closes.

**What a hatchery is.** A low incubator shed on a ground's edge with a board on its roof. The board
shows the heads on its ground. It lays 2 eggs a night onto the ground (rule 6). At $2.5M an egg it
pays for itself in about 4 days. It never stops: room on the ground is the player's watch.

**Buy on one seed, breed on another.** The sim plays a buyer (never builds a hatchery) and a breeder
(builds one at round 5's open and buys only when its eggs will not be in time) on the same 20
parks. Buying won 12, breeding 8; by a whole round, 6 each (*measured*: sim). The two logs show the
trade. On seed 2 the buyer ran out of land, sold three pens for it, and missed round 6 by 230 with
$32M unspent; the breeder's hatchery put back the hunt's 2 a night on the same land and met it. On
seed 4 the breeder waited for its hatchery and missed round 6 by 200 with $43M unspent; the buyer
paid $2.7M to $3.4M an egg and met it. Breed when land is short; buy when days are short. The egg
price at round 5's open did not predict the winner on these numbers (section 11).

**A pack that breeds unwatched.** A first-timer misses the crowded icon for two days (the sim's
habit). Their hatchery keeps laying. The extra raptors draw nothing, break out three times as often
by day, and are all on the ground at the cut: 34 in reach (29 to 47) against the follower's 28, and
16 first nights lost of 100 against 13 (*measured*: sim). The hatchery's board is the count nobody
watched.

## 6. What each built thing is at night

| Built by day | In the dark |
|---|---|
| A pen | As 04 and 05: its animal, out or held by its fence. The sim puts a pen's pack 72 m from the walk (*guess*), out of reach |
| A safari ground | Its pack on open ground, every head 12 to 48 m from the track. The track is the lit way. Its far halt is one of the band's jobs |
| A hunt ground and its lodge | The raptors the hunt left, 4 or more. The lodge is a station: a rack by 05's rule 12, its rounds following the raptors there are |
| A crowded ground | More raptors than room: 05's crowding, and more of them awake in reach |
| A hatchery | The count nobody watched. Its board shows how many the pack came to |
| A ride ground and stable | Tame plant-eaters. They do not attack (06 decision 4). The stable is a building and nothing more |
| A ground's fence | Electric, which holds plant-eaters. Raptors get out on a tie (research/builder.md section 3), so the pack is loose |
| The egg card, the rivals | Nothing |

The night adds no animal (06, kept). A careful park still makes its animals wait (04 section 8).

## 7. The floor

The asks need raptors on grounds. Pens at 42 percent of their old draw give round 6's 2450 guests
less than a third of it, so the rest comes from heads: at the cut the follower's parks hold 12
raptors on the safari and 14 on the hunt (median, *measured*: sim). Every scripted park meets the
floor of 22 in reach: follower, optimiser and careful 20 of 20 (*measured*: sim). Each says where
they live: safari ground, hunt ground, and the one raptor pen of round 3 (4 heads, out of reach).

**A player who does not.** A park of pens alone misses rounds 4, 5 and 6, gets the bridge's smaller
grants, and comes to the cut with the door's pair in reach: 2 raptors, a night with 2 kills, 1 lost
of 100 and 281 quiet seconds (*measured*: sim). The night adds nothing to it (06 decision 7, kept).
The rounds were the warning: three missed deadlines with the advisor lighting the safari tile.

## 8. Fourth to first

The egg card shows four posters by guests a day: A about 1500, B about 1400, C about 1300, the
player below them all in round 4 (the rivals' numbers are *guesses*). B's poster is stamped Closed
in round 5 and its paddle goes; A's in round 6. C's guests fall a quarter a round with its pens
(rule 1). The player passes them as their grounds fill. The letter that follows carries the one line
of rule 12. That is all of it, as the owner asked: "just a minor bit of flavor".

## 9. Kept, reworked, deleted

**Kept.** Rounds 1 to 3 as built. The stars, the hand, the advisor and its three owner's lines, word
for word, at their moments today. The Act (s.4, s.7, s.14 in round 4; s.9, s.11 with the
tyrannosaur). The tyrannosaur in round 5. The armoury as a certified station. The Ice Age project,
the Nth staked part as the cut, the near miss and the bridge. Novelty. The night as 05 amended.

**Reworked.**
- Rounds 4 to 6's asks, grants and parcels (rule 9).
- Round 4's letter gains the note line; round 5's letter is "Give guests a hunt."
- The palette gains the safari, lodge, hatchery and stable tiles; the buying of ground animals moves
  to the egg card.
- 04 rule 7: guests a day adds the grounds' heads (rule 3) and the pens' round share (rule 1).
- The advisor's order in rounds 4 to 6: the Act, a crowded ground, the round's new thing, filling
  grounds, then pens.
- `park.herd` (the mammoths' ground) becomes one kind of ground.

**Deleted.**
- Scenes: `scenesOf`, `sceneCount` and the bonus in rules.ts; hand.ts `SceneProgress`; players.ts
  `sceneClick`; cut.ts `CutScene` and `scenesIn`; the advisor's scene lines, `SCENE_NAME`; the
  tourism letter and `LETTER_NOTE.tourism`; `sceneBanners`; the banner art (scene.ts, 122 lines);
  their constants and tests. About 170 source lines (research/builder.md section 5).
- The headline's letter "A scene draws 25% more guests."
- 05's rule 12 raptors and guards placed by the band (06).

**New art** (for the art job): an egg and a crate of eggs on grass; the egg card with four posters,
paddles and a Closed stamp; three rival posters; the safari tile; a ground's track with a guest car
(`ground.drive` and `vehicle.car` may serve); the hunting lodge; the hatchery shed with its board;
the stable, a saddle and a guest riding; the crowded icon; the moon icon for eggs hatching tonight.

## 10. What the simulation shows

`node sim.mjs` from this folder, one process, under a second. It starts from each scripted park's
end of round 3 (research/parks), plays rules 1 to 11 through rounds 4 to 6 for five players on seeds
1 to 20, and reads each park's night off research/night/proxy.mjs. The players are habits over one
advisor order: follower; optimiser (frugal, builds a hatchery when 3 days of eggs cost more);
careful (keeps $4M, switches the hatchery off when crowded); pensOnly (never drags a ground); and
first-timer (the follower's order, 5 clicks a day, a $1M slip on 1 click in 10, grounds up to 30
percent off the size it meant, the crowded icon missed for 2 days). Minutes use round 2's draft E's
seconds (30 a click, 20 a card, 20 a day) plus minutes lost the first time a thing is met (4 on the
Act, 3 on the first ground, 2 each on the hatchery, crowding and the stake, 1 each on the lodge and
stable; *guess* from research/builder.md section 4). Buyer and breeder are the optimiser with the
hatchery never or always.

```
                                         target                     follower       optimiser      careful        pensOnly       firstTimer
1 raptors in reach at the cut            22 to 34                   28 [26-41]     28 [26-32]     29 [24-39]     2 [2-2]        34 [29-47]
  parks at or over the floor of 22       20 of 20                   20             20             20             0              20
  on safari / hunt grounds; in pens      where                      12/14; 4       12/14; 4       14/13; 0       0/0; 8         16/16; 4
2 round 4 met by its first deadline      fol 60-80, pens 0          65%            100%           35%            0%             55%
2 round 5 met by its first deadline      fol 60-80                  65%            90%            60%            0%             60%
2 round 6 met by its first deadline      fol 60-80                  75%            85%            60%            0%             55%
  rounds 4-6, all met first              opt 85-95                  68%            92%            52%            0%             57%
3 buy wins / breed wins, of 20 seeds     each 5+                    12 / 8
    of them by a whole round                                        6 / 6
  eggs bought, bred (median, follower)                              50, 6
4 first-timer minutes, rounds 4-6        today's 15 + 25 on scenes  30 [26-36]
  first half, rounds 1-6, no time lost   15 to 25 (04)              26 [20-33]
5 night: skilled first nights lost /100  5 or fewer                 0 [0-0]        0 [0-0]        0 [0-0]        0 [0-0]        0 [0-0]
  first-timer first nights lost /100     3 to 20                    13 [11-21]     13 [11-15]     13 [8-21]      1 [1-1]        16 [14-21]
  first-timer men lost, mean             1 or 2                     1.0            1.0            1.0            0.1            1.3
  kills, skilled / first-timer           6+ / 3+                    6 / 8          6 / 8          6 / 8          2 / 4          6 / 9
  longest quiet stretch, s               90                         178 [152-198]  178 [173-198]  175 [152-219]  281 [281-281]  171 [152-179]
  proxy targets met (median of judged)                              10/12          10/12          10/12          8/12           10/12
```

Against the six things the round must show:
1. **Met.** Every scripted park and every first-timer park is at or over 22 in reach and says where
   its raptors live. Some are over 34: follower 5 of 20 (36 to 41), the first-timer's overbred parks
   up to 47.
2. **Met for the follower** (65, 65, 75 percent) and pens alone (0 in round 4). The optimiser's
   92 percent over rounds 4 to 6 is inside 04's 85 to 95; its round 6 alone is 85.
3. **Met**: 12 and 8, and 6 and 6 by a whole round.
4. **Shown.** The first-timer takes 30 minutes on rounds 4 to 6 against today's 15 plus the 25
   stranger I lost on scenes. The first half without time lost is 26 minutes, one over 04's 25.
5. **Mostly met.** Skilled nights lost 0. First-timer nights lost 13 to 16 at the median, the worst
   park 21 in three columns. Men 1.0 to 1.3; kills met. The quiet stretch of 90 s is met by no park:
   152 to 219 s. research/night/need.md finds no row of its grid that meets it, so it is the band's
   to answer.
6. **Not simulated.** The storyboard in section 12 counts the words.

**What the simulation made me change.** The first draft (asks 1500, 2000, 2400; pens at 75, 60 and
50 percent; eggs at $2.0M rising 4 percent) met no round at all. In order:
- The drag stocks the ground in the same gesture; a first-timer with 5 clicks a day never filled it.
- Round 4's grant went from $40M to $60M and rounds 5 and 6 to $35M: the Act ate round 4's money
  and no ground could be stocked on day 1.
- Pens fell to 06's quarter a round: at 0.8 a park of pens alone met round 4 on 7 seeds of 20.
- The rivals became the price's main driver (each egg 2 percent, easing 15 percent a night): with
  the player's buying alone the price never mattered.
- Parcels widened to columns 23 and 25; a ground joins the path from any side; a ground grows by
  its end. Land-locked parks (follower 4 and 10, careful 1) held $100M and no room.
- Rule 11, selling the least-drawing pen for land: it brought those parks over the floor.
- The asks settled at 1250, 1800, 2450. Round 4 moved between 1120 and 1300 with the grant; at
  1700 and 2100 for rounds 5 and 6 the follower met round 6 on 19 seeds of 20 in an earlier run.
- The hatchery went from $20M laying 2, through $22M laying 3 (breeding won 14 of 20, by a round 7
  to 1), to $18M laying 2.
- The advisor's projection counts the hunt's nightly take; without it the follower fell short on the
  deadline day.

## 11. Decisions

**06 section 7, decision by decision.**
1. Rounds 1 to 3 stay a zoo, one experience a round after: **stands** (safari, hunt, ride).
2. The ride and the hunt together: **overturned.** The hunt arrives with the hatchery in round 5,
   because the hunt uses animals up and the hatchery is what puts them back; the ride takes round
   6's three days, which taming needs.
3. Scenes go: **stands.**
4. Tame animals are harmless at night: **stands.**
5. The lodge's racks are the night's rounds and the lodge may be the armoury: **half overturned.**
   The lodge is a station with a rack by rule 12. It cannot be certified, because heavy weapons on
   the sign of the guests' hunt are the nearest a day screen would come to telling the night, and
   the armoury already has a home in a certified station.
6. Rivals are a letter, an egg price and a pen that draws less; none is simulated: **overturned in
   part.** Three rivals buy eggs each day and close or fall behind by the seed, because a price that
   rises for no reason the player can see gives buy-or-breed one answer. First place is still one
   line in a letter.
7. The night adds nothing: **stands.**

**Mine, for the owner to overturn.**
1. The drag buys the eggs. One gesture makes and stocks a ground.
2. A ground is a strip at most 5 wide with the track down the middle, so day and night agree.
3. The $130M of grants moves toward round 4.
4. Pens keep fixed prices; eggs are for grounds only.
5. The hatchery does not stop at room. Watching it is the player's job.
6. The hunt takes 2 a night. Nothing else uses animals up.
7. B closes in round 5 and A in round 6, both after accidents; C falls behind.
8. The egg card orders the posters by guests, which shows a rank (06 kept none on screen).
9. The track's far halt is a job, so the night's walk runs along the track.
10. Eggs hatch overnight; a bought egg draws from the next day.

**Doubts.**
- The proxy reads the walk's length from today's parks. If the walk runs down every track (rule 10)
  it is longer, and the in-reach counts are the best case.
- The proxy does not model a lit track or the ground's shape beyond distance.
- The quiet stretch is unmet everywhere, as research/night/need.md says of every grid row.
- Some parks are over 34 in reach (follower 41, first-timer 47); past 40 need.md expects over 20
  lost. A cap on grounds' room would trim them and cost rounds.
- Buy against breed is near even, and the egg price at round 5 did not predict the winner: the
  choice may read to a player as a coin toss. Most margins are under $25M.
- Every scripted player cuts on round 6's first day by the Nth part, so round 6's ask is judged after
  the night on the day count; the first-timer cuts on days 1 to 3.
- The first half is 26 minutes without lost time, over 04's 25, and the seconds are a guess.
- No stranger has played any of it. Section 12 is a storyboard.
- Unspoilt on a ground, the breakouts' day bill and the rivals' guests are guesses the sim barely
  touches.

## 12. The drag, frame by frame

Round 4, after the Act stands. Words count every token the player can read, numbers included.

1. **The tile.** The palette gains a tile: grass, a track, a raptor's head and an egg. Under it
   "Raptor safari" and "$1.8M", the price of one egg today. The advisor's pointer bounces on it, as
   over the animal it names. *3 words.*
2. **The press.** A ghost strip 3 cells wide and 4 long hangs on the cursor, the track down its
   middle and a dashed join to the nearest path. In the ghost sit 6 egg icons and "+240". *1 word.*
3. **The drag.** The strip follows the drag along its length; sideways it widens to 5 and stops.
   Every 2 cells add an egg icon and 40 to the number. Beside the cursor the price counts land and
   eggs: "+360", "$20M". Cells over a pen or water show red, as a pen's ghost does. Eggs past the
   player's cash show grey. *2 words.*
4. **The release.** The fence and the track lay themselves and the join paves to the path. A crate
   of eggs sits in the grass. The sign rises with the name "The Raptor Safari", a moon and "9".
   *4 words.*
5. **The day's end.** The crate opens. Nine raptors run the grass and a car rolls down the track
   with guests in it. The sign shows "+360" and its stars. The tile's price reads "$2.3M". *2 words.*
6. **More eggs.** The sign's "+" opens the egg card: "Raptor egg", "$2.3M", "Buy", "Sell", the four
   posters and a paddle on each rival with yesterday's eggs, "3", "5", "0". *8 words.*

The drag itself is 12 words (frames 1 to 5); with the egg card, 20. Where a stranger can trip: not
seeing that the release buys eggs (the ghost carries the icons and the price); a ground too far from
a path (the dashed join turns red past 8 cells); eggs that do not hatch at once (the moon); no land
(the advisor lights the pen that draws least: "Sell for land?", 3 words). Every word is held against
`SPOILERS` and the roster: none of them contains 'shoot', 'rifle', 'attack' or 'ride out'.
