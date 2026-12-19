# Judge: a builder of parks and cities (round 4, rounds 4 to 6)

Lens: I have made park and city builders, and I ask whether rounds 4 to 6 are a game. That means one decision a round
with two courses open and something different afterwards; an ageing zoo met as a push the player can answer; buying
against breeding left open on the simulation's own seeds; a ground that is one gesture a stranger finds; a second and
third ground that add a verb; something to watch while a day runs; one idea grown out of 04; and no stretch where the
player sits with nothing sensible to do. I ran each draft's `sim.mjs` once, one at a time. The numbers below come from
those runs unless named. For A I also piped a copy of its simulation into node with one print line added, to see each
seed's buy and breed scores. Nothing was written to disk.

## Ranking

C, A, B, E.

## The eight questions, one line each

- One decision a round (R4 / R5 / R6): A real / real / solved; B real / real / none; C thin / solved / real; E real / solved / none.
- The zoo getting old: A is a tax with no lever on the pen. B is a push with a lever (the stable). C is a push with a
  lever (the tower) and a yawn. E has no ageing, only a higher ask.
- Buy against breed: A is open but blind. B is small. C leans to buying and can be read from the card's daily arrow. E is solved.
- The ground as one gesture: all four. C and B stock the first ground or open the card by themselves. A's can be left
  empty by a closed card. In E a lone raptor never breeds.
- A second and third ground: in A each adds a verb. In C the second brings plant-eaters and taming. In B and E they add room.
- While a day runs: C has the most (bus, hunting party, saddles). In A and B a count and a price move. In E a "+1" rises over a nest.
- Grown out of 04: C. A is one ground with three uses. B is rules sized to the night. E is one idea that cuts the owner's words.
- Sitting idle: A at the morning restock and in round 6's wait; B in round 6; C at round 5's full board; E in round 5 by design and round 6.

## The drafts

**C, the drive, the hunt and the ride: first.** Its sentence is 04's sentence grown: "A ground is a pen dragged long",
with a front gate for guests and a back gate for keepers. The pen's front and back carry over whole. The lodge and the
stable snap to the front gate, where the guests are. The hatchery stands at the back gate, where the keepers are. 04's
Unspoilt reads the front gate. A player who learnt rounds 1 to 3 already knows where everything goes. The order is the
advisor's line from round 3 (raptors to scare, then a diplodocus that eats from a hand), so the game teaches in an order
it has already said aloud. Each round adds one gesture on the same object: drag the ground (4), drop a building on its
front gate (5), both again for plant-eaters (6). It is the only draft that keeps the tower. The tower is taught in round
2 at the owner's moment with his line, and it gives an ageing pen something to belong to. Each new thing gets one line
of 8 to 14 words at the moment it first matters. It has the most to watch: a bus on the track, a khaki party walking
back behind its guide at the day's end, and saddles appearing as animals tame. The crate of 12 eggs in round 4's letter
means a stranger's first ground is never empty. Round 6 has the best decision of any round 6: a gallimimus tame in a day
for 24 guests, or a diplodocus tame in three for 110. The cut falls on round 6's first day for the follower (median), so
the player is waiting on saddles when it comes. That is 04's "planning a new bit for their park".
Its faults are night numbers written into day rules. The lodge's raptor is "taken only from the heads over 22", but a
party's 120 guests need only 4 heads on the ground (sim.mjs line 259 against line 472). At 22 heads, three parties bring
360 guests a day and use nothing up. So the decision it names, parties against heads, is solved at three parties, and
the first-timer's printed hunt reads 360 every day. "One raptor ground a park" and the 9-to-11-cell hand are walls the
screen shows and never explains. The draft says the cap "builds the night's floor and ceiling into the drag." Breeding is
lopsided: the optimiser builds no hatchery on 20 seeds, and buying beats breeding on 14 of its 20. The careful player
misses round 5's first deadline on every seed.

**A, 06 with numbers: second.** It has the best economy of the four and the weakest frame. Its round 5 is the best
single round in any draft. The hunt takes one raptor a day for every five on the ground, with no floor. Every egg the
player buys makes the next 3 percent dearer, and rivals add 10 to 60 percent as rounds 5 and 6 open. The player watches
the hunt's sign fall each morning and the card's price climb with each egg, and a hatchery for $12M ends both. That
turns the owner's "You may find yourself wanting to start a breeding operation" into a push felt before anyone names
it. It is a real choice on A's own seeds. In my piped run, the rounds the follower meets on time differ between buying
and breeding on 6 seeds of 20: breeding comes out ahead on 4 and buying on 2. On the other seeds the gap is money, $0M
to $73M. But the player chooses without seeing why. The follower always builds the hatchery, because the advisor names
it. The optimiser builds on 19 seeds while breeding wins on 10. The draft says "For the follower the rise does not
decide it". Round 4's decision (how long a strip, and where) is real. Round 6's is "Decision: when.", and the answer is
always now. The ground is the simplest gesture of the four: a strip 4 cells wide dragged by its length from the path,
with six new words. A second and a third ground each add a verb: a hunt that drains, a ride that tames. The ageing is a
tax. Pens draw x0.75, x0.56 and x0.42, and "Nothing done to a pen stops it." The arrow and the rival's poster make it
read as fair, but the work of rounds 1 to 3 has no lever left. The ground has no back gate, so 04's front and back stop
at the pens. A deletes scenes; it was written before the owner kept the tower. Its length claim does not stand: its
clock gives rounds 1 to 3 6.2 minutes, and stranger I took about 72 (research: builder.md section 4). Its `--ablate`
table is the best evidence in the round: it takes back each change alone and shows what breaks.

**B, the night's park raised by the day: third.** Its sentence is about the night: every raptor on a ground "is one the
night's walk passes within earshot." The player never sees that reason, so the day reads as rules sized to a need. Round
4 is sound, and its drag is the most pleasant of the four. Free land glows where a ground fits, and a click without a
drag lays the smallest ground. Each egg is one click: it cracks on a ring, a raptor runs along the strip and the sign
climbs by 40. Its best idea is the stable on a plant-eater pen: "A stable stops one pen's fall." That turns an ageing
pen into an experience where it stands. It is the fairest answer to the zoo getting old in any draft, and it puts the
owner's arc (a zoo, then tame and ride) inside one pen. Round 5 spreads $45M across three new tiles plus the
tyrannosaur. The allocation is real, but it is three features in one letter. Breeding is "a choice, and a small one" in
its own words. By `node sim.mjs --breed`, the hatchery bred no raptor on 10 of the optimiser's 18 hatchery seeds and on
12 of the careful player's 20: it is a $10M building that sells a few eggs. "Round 6 brings nothing new." A second and
third ground add room only. The lenders lay a stocked ground for a player who missed, and "their crew takes down up to
two of the pens that draw least". The game plays itself and pulls down the player's work. Its printed first-timer spends
ten minutes on the Act's checklist before the ground, and the park counts 0 twice for a path outside a station's reach.

**E, the ground and nothing else: fourth.** Its instinct is right for a builder the owner called "a pile of stuff": add
one new thing, a ground, and no new meter or building. Its nest appears the first time a ground holds a pair, which
shows breeding with no word. But it leaves out two of the three things the owner says guests want: "There is no riding
of animals, no taming and no hunt." The brief fixes his words, so this cannot be the result. Its buy against breed is
solved. Breeding is free, so the right play is to buy only what the nest will not bring by the deadline, and the draft
states that rule itself. The winning move in round 5 is to end the day and wait. Round 6 is "Fill the largest parcel with
other pens, as in rounds 1 to 3." behind a greyed "+". That is stranger I's "Round 1 again with a T. rex" (research:
builder.md). Its own first-timer ends round 6 "stuck 1 short, $5M" and misses by one guest, 2549 of 2550. "Nothing
decays.": pens alone cannot reach the ask of 1,800, and the player sees a larger number with no zoo going stale. The
licence's cap of 30 is a rule the player must read, and its doubts say the grey button may read as a fault. Rank badges
on every letter keep a rank on screen.

## Winner: C

C is the one draft that reads as 04 grown. A ground is a pen with its front and back stretched. The stars, the turn and
the lane from rounds 1 to 3 still decide where it goes, and each new building stands at the gate on its own side. It
teaches each thing with one short line when it first matters, and nothing coined is shown first. It carries the tower,
which the result must. It gives the player the most to watch while a day runs. Its faults are the hunt's 22, the single
raptor ground and a weak breeding economy. A's strengths answer each of them, and they graft onto C without changing its
shape. To be a game, A's frame would need C's back gate, teaching lines, tower and round 6, which is most of C.

## What to take from the others into C

- From A: the hunt's take, one raptor a day for every five on the ground, with no floor. Then C's parties against heads
  becomes real: a party brings guests and a fee today and costs a head on the drive tomorrow. The egg's own bid: each egg
  bought makes the next dearer, and the card shows it climbing. The rivals' rise as each round opens. The hatchery as
  the end of the morning restock. Let that price hold the ceiling, and drop C's one-raptor-ground and keep-22 caps once
  the synthesis's simulation shows it holds. The hand that carries the station: a red ring and a station's ghost with
  its $8M when a track lies outside cover. The ablation table as the synthesis's proof.
- From B: a stable at a plant-eater pen's front as well as a ground's; a ridden pen stops fading. An ageing pen then
  has two answers, the tower and the saddle, and round 6 decides which animal and where. Its drag touches: free land
  glowing where a ground fits, a click that lays the smallest ground, and an egg that cracks on a ring while the sign
  climbs. A palette tile drawn as the ground itself (B's strip with a car, or E's raptors on grass). C's crate comes in
  the letter and lands on the first ground.
- From E: the nest that appears the first time a ground holds a pair, so the hatchery's need of a pair is a picture.
  Its habit of giving the length at the strangers' own pace: the synthesis shows the first half on a clock that gives
  rounds 1 to 3 the minutes strangers took.

## What must not survive

- From C: the lodge that takes only over 22, and any night number the player meets in the day as an unexplained wall.
  A careful builder who misses round 5 on every seed.
- From A: pens that age with nothing a player can do for a pen. Round 6's "when". A clock that gives rounds 1 to 3 6.2 minutes.
- From A, B and E: the deletion of scenes. The tower stays (fixed point 11).
- From B: the lenders' ground and the crew that takes down pens. A round 5 with three new tiles followed by a round 6
  with none. A hatchery whose bred count is 0 on most seeds.
- From E: leaving out the ride and the hunt. A round 6 of pens behind a greyed button. The licence card. Breeding that
  pays the player to end the day and wait. A rank on screen.

## 06 section 7, decision by decision

1. **Zoo first, experiences in rounds 4 to 6, one each: stands.** A and C added one new use a round (safari 4, hunt 5,
   ride 6) and both keep the follower in 04's band. B's three in round 5 then none in 6, and E's one in round 4 then
   none, each leave a round with nothing new.
2. **The ride and the hunt together: overturned.** With 06's order put back, A's careful player takes the ride, skips
   the hunt and meets round 5 on time on 0 of 20 seeds (A's `--ablate`). Two new verbs in one round compete, and one is dropped.
3. **Where the tower is taught: stands as 06 leans, at the owner's moment among the pens** (C's round 2). Round 5 now
   holds the hunt and the tyrannosaur. A tower learnt early is the pens' answer when they age in round 4. A, B and E
   deleted scenes before fixed point 11, and their votes here do not count.
4. **Tame animals harmless at night: stands, narrowed as C has it.** Plant-eaters tame and raptors never do, and a tame
   animal still stands in the way. Which animal to saddle is a day decision with a fair night price. B's objection, that
   ridden plant-eaters are the walk's large animals, is for the night's judges to weigh.
5. **The lodge's racks are the night's rounds, and the lodge may be the armoury: stands.** A lodge at the front gate is
   a station under s.7 and the cheap way to meet s.11. It is a cheat shaped like 04's, with its cost at night.
6. **Rivals as a letter, an egg price and a pen that draws less: stands.** The poster comes once. The price on the card
   is the rivals' voice. The pen's fall shows on its sign (A's arrow or C's yawn). No rank on screen, so E's badges go.
   First place is one line on round 5's met card as C has it (the IPO letter if round 5 is missed): a reward for a result.
7. **The night adds nothing, even on a thin park: stands.** Pens alone meet round 4 on no seed in any of the four
   simulations, so a thin park is one that missed rounds, and the bridge is its help. B's lenders are not the answer.
