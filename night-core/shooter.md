# Judge: the first-person action designer

Lens: the shooter. What there is to shoot each minute and why a player would or would not; what a round costs
and buys; what a fight is (where the player stands, what the animals do, how it ends); whether skill with the
rifle changes the night; whether it stays horror with the rifle in hand; what the first shot is and when. The
strangers fired 24 shots in fourteen nights, saw none kill, and wrote "The rifle was for nothing." and "I could
not tell what the rifle was for." The owner's picture of the shooter: "Horror/shooter it could be a mix of like
fodder velociraptors that jump at you and big dinos that you really ought to avoid."

## How I measured

I ran each `sim.mjs` once as committed, from its own folder, one at a time; every table it printed matched its
design. To ask whether rifle skill alone changes the night, I ran each simulation again in memory (the file
read, one string swapped, imported from memory; nothing written): one player's aim, and reaction or rate of fire
where the draft models them, swapped for the other player's inside the fight code only. Routing, choices, the
band and its calibration were left alone. I also counted, the same way, the first shot of each night, what it
was at, and the fights a night. Numbers below are from those runs, 20 seeds a row, reference parks unless named.

| Draft | Rifle in hand | First shot (median) | At what | Fights a night | Skilled player given the first-timer's aim |
|---|---|---|---|---|---|
| A | at the door | 14 to 54 s | a lone raptor that stands in view | 6 to 10 | dry 6, 5, 2 of 20 to 17, 14, 15; men lost 0, 0, 1 to 2, 1, 2 |
| B | at the tunnel door | 64 to 336 s | the hunter's first charge | 2 to 5 | nights lost 1, 0, 0 of 20 to 7, 3, 4; men 0.3, 0.3, 0.1 to 1.8, 1.4, 1.3 |
| C | at the door | first-timer 20 to 36 s; skilled 74 to 489 s | a pack feeding in the plaza lamps; a stand | 3 to 6 | men 0, 0, 0 to 1, 1, 1; dry 5, 10, 0% to 35, 35, 20% |
| D | at the door, 20 to 32 s | 62 to 179 s | compies, in 5 of its 6 rows | 5 to 11 | lives 1, 1, 1 to 1, 2, 2; nothing lost either way |
| E | station 1, 24 to 72 s | 292 to 405 s; up to 722 s on six-round parks | a den at the second floodlight | 1 to 4 | men 1, 1, 1 to 1, 2, 1 |

## The drafts, best first

**A, Short of rounds: 7.** The only draft where the rifle is in every minute. The dead man's rifle lies at the
door with 6 rounds, it holds 12, and the park holds 11 to 16 in all. A lone raptor stands in view at 45 s, so
the first shot comes at 14 to 54 s at an animal that showed itself, which is what six strangers asked for. Then
come 6 to 10 fights a night: the eyes round each job, a pack on the walk after 40 s with nothing seen, the big
one twice. The loop is a count: pairs of eyes against the brass row, and one hit drops one raptor, so the sum is
plain. A round buys a raptor; a missing round costs a man in view. Everyone is short. The skilled player reaches
the shelter with 2 to 4 rounds and clicks dry in 1 to 6 nights of 20; the first-timer clicks dry in 18 to 20.
Skill counts: with novice aim the skilled player clicks dry in 14 to 17 nights of 20 and loses one or two more
men, and given skilled aim the first-timer's men lost fall from 2, 3, 3 to 1, 2, 1. It keeps the owner's split: raptors drop,
large animals are walked round, the big one is turned. Three faults. A fight has no clock: in the sim a rifle
with rounds always wins and only an empty one loses, so aim is paid in rounds and never in time. Shots are
silent: it deletes "the loudness of shots and sprints", so the count is the only reason to hold fire, and
shooting feeding eyes first from the dark makes the player the predator. And the director "never brings a pack
to an empty rifle or a player alone", so the click, the genre's worst moment, opens the safest walk of the night.

**C, The night from the rifle: 6.5.** The best fight of the five. A job is a stand: before the lever the box
shows one red lamp for each pack in earshot, then 30 s of warming lamps while the horn calls them, and they come
one at a time into the light. A raptor gives 4 aimed shots in the lamps and 3 in the dark, fewer when they come
together; one that lands takes a man in view, and the next gives a shot more. That is a fight with a clock, read
before it starts. There are reasons to hold fire beyond the count: a shot carries 72 m and wakes the nearest
feeding pack, which comes to where the shots were, and a shot turns a large animal on you. Between stands, lone
raptors jump out of the dark, the owner's fodder. The first shot is a choice, as stranger B asked ("so the first
shot is a choice and not a startle at a bush"): three raptors feed at the edge of the lit plaza and their fight
wakes nothing. Skill counts moderately: given skilled aim, the first-timer's lost evenings fall from 5, 20, 5% to
0, 5, 0%. The fault is scarcity for the expert. One band "set by the first-timer" leaves the skilled player 7 or
8 rounds and no man lost on the reference parks; he passes every feeding pack (100%), fires 8 to 16 rounds in 3
to 5 fights, and on six-optimiser-30 and six-careful-60 fires his first shot at 390 to 489 s. For him the rifle
is again a thing carried.

**B, The hunter: 5.** The best duel and the best horror, around the wrong target. Only the headline kills, and
the rifle "stops a charge. Nothing else." A charge is a real fight: the player stands in the light of the box he
just switched on, the animal lowers its head for 1 s and covers 30 to 36 m at 8 m/s, his shots come at his
reaction and rate, each hit buys 0.4 s, and three hits send it home. In the dark aim halves; in a keeper lane it
sees him at 8 m and almost always lands. Skill matters more here than in any draft: with the first-timer's hands
the skilled player loses 7, 3 and 4 nights of 20, and given skilled hands the first-timer's men lost fall from
about 2 to 0.8 to 1.4. But there is one target, met 2 to 5 times a night, and nothing to shoot between. Every row
of its table shows 0 kills. On all three reference parks the hunter is a triceratops sent home at a trot. That
inverts the owner's split: the one animal you shoot is the big one you ought to avoid, and no raptor jumps at
you. Stranger H "heard no animal die from my fire"; B writes that into the rules.

**D, Wake: 3.5.** The rifle is at the door and used in 5 to 11 fights a night, every one caused by the player's
own act. Its best shooter idea is the first shot at a sleeping pack, which drops one before the rest wake. But
the targets are pests. Compies take no member, and 47 to 76% of the rounds fired go into fights with nothing but
compies in them; the first shot of the night is at compies in 5 of its 6 rows. A round buys little: a member who
steps in kills what struck and the rest of its pack breaks off, so a pack costs at most one man whatever you
fire, and its own table prices shooting first at 11.8 rounds against 3.8 to save 0.31 of a member. So aim hardly
moves the night: given skilled aim, the first-timer still spends 2, 4, 3 lives against 2, 4, 4 (his lost nights
do fall from 0, 20, 20% to none). Nothing comes unless woken, so the owner's raptors never jump at you. Its own
doubt is the verdict: "A night of pests may not frighten."

**E, The park inside out: 3.** The strongest place for horror (dens breathing at the back gates, the headline
called to each lit front, the dark as the escape) and the least shooter. The rifle comes at 24 to 72 s, and then
nothing is shot for five to seven minutes; the median night has 1 to 3 fights with a shot, and in 1 to 4
first-timer nights of 20 on four parks no shot is fired at all. The fight it has is sound: stand in a floodlight
while three raptors cross 36 m of light 1.5 s apart, two hits each, or slip into the dark and be hunted. But in
the dark a raptor is in sight "about 0.5 s" before it reaches you, so a man pays whatever your aim. That is
where the first-timer's men go, and so skill barely moves the night: given skilled aim she spends 2, 2, 2 men
against 2, 3, 2. A rifle that comes late, fires a few times and cannot touch the dark is the strangers' night
again.

## Ranking

A, C, B, D, E.

## The winner and why

A. It is the one draft where the rifle is the question in every minute and for every player, the expert
included: count the eyes, count the brass, then shoot, pass or go round. The first shot comes inside the first
minute at a raptor that shows itself; there are 6 to 10 fights a night; a round is a raptor and a missing round
is a face crossed out; nobody finishes with spare rounds; and the swap shows aim changing how many men come home.
It follows the owner's fodder and big dinos. C has the better fight, but C's economy only bites the first-timer,
and the fight is the easier part to graft.

## What to take from the others

- **C:** the timed window per raptor (4 shots in light, 3 in the dark, fewer when they crowd), so a fight is lost
  to slow hands as well as an empty rifle. The red lamps on a box before the lever, so a stand is read before it
  starts. Loud shots: a shot wakes the nearest feeding pack, which comes to where the shots were. Lone raptors
  jumping from the dark. A shot turning a large animal on you. The first pack feeding at the plaza's edge as the
  first shot, taken by choice.
- **B:** the charge as a duel for A's big one (a 1 s tell, distance over speed, each hit buying 0.4 s), aim
  halved in the dark, and its roar answering a hold, so the one animal the rifle cannot kill is heard coming.
- **E:** stand or slip at a lit fight: slipping into the dark keeps the rounds and leaves a pack hunting you.
  Give the dark one shot, where E gives none.
- **D:** the free first shot at a sleeping pack in place of A's +0.1, and the last job's siren that wakes what
  is left for the walk home under the lamps the player lit, as the night's last fight.

## What must not survive

- **B:** a rifle that never kills and a night with one target. No row of a shooter's table may read 0 kills.
- **D:** rounds spent on animals that cannot cost a life, and a member whose step-in ends a whole pack's attack,
  which in its own table makes eight rounds worth a third of a man.
- **E:** a fight with no shot in it (the dark at 0.5 s), a first shot at minute five or later, nights with none.
- **A:** the untimed fight; silent shots; the empty rifle as the safe state. Keep the keepers' bodies with 2
  rounds; drop the rule that holds packs off an empty rifle, and let the band answer A's six-round first-timer
  losses with where brass lies.
- **C:** one band tuned only on the first-timer, which leaves the expert 7 or 8 rounds and nothing to fear.
- **All:** the built night's rifle behind a relay and a station (the strangers got it at 5 to 19 minutes, or
  never), and the detail's 65 and 85% rolls. Every draft already drops both.

## A new core, or mending

Partly. The built night already holds most of what a shooter needs: a rifle, racks, packs that answer a horn,
lamps, the detail as lives, a board of jobs, and one place where the rifle already matters, the relay stand
("shooters lost nobody in 17 of 20 stands, non-shooters in 9 of 39", inventory). The strangers fired so little
because the rifle came late, rounds were never short, the detail fought unseen, truce packs made shooting
pointless and a death cost nothing; each of those is a number or a ruling, and R121 to R129 already rule most.
Mending alone keeps the verb the strangers played, a long hold of E with a rifle beside it. All five blind drafts
put the rifle in hand within about a minute, delete the power chain that keeps stations dark and the 45 s hold,
and drop the 65 and 85% rolls; four delete saves. None of the built parts gives the count before each fight or a
fight with a clock. So the night needs a new core in its rules (A's eyes against brass, C's stand) and can keep
the built parts that carry it: the opening, the packs, the horn, the racks, the lamps, the faces row, the board.
