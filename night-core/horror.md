# Horror judge: whether each night frightens, and whether by the player's own hand

Lens: a survival-horror designer's. For each draft: where dread builds and what releases it; what the player is
short of, and whether the shortage forces a choice every few minutes; what a safe place costs; whether death teaches
and costs; whether the threat is seen, heard and understood before it kills; and the pacing. Yardsticks from
`round-2/research/horror.md`: a Relax of 30-45 s between peaks (Left 4 Dead), behaviour unlocked by progress
(Alien: Isolation), a stalker heard before he is seen (the RE2 remake), darkness that stops frightening if nothing
happens in it (Amnesia), senses the park blocks (Trespasser). The complaint to answer, from the verdicts digest:
"two strong scares that happen to me and not because of me", "I was never short of anything", "each death cost
nothing I could see". What did frighten the strangers was seen and heard: "The fear that worked was seen: the T. rex
over the map at my feet, eyes low in the dark."

I ran each `sim.mjs` once from its own folder, one at a time; every table matched the one its design prints.
Nothing at stake, below, is my count from each draft's three printed timelines: a minute with no line, or whose
line is a walk, a switch thrown with nothing near, or a horn that calls nothing. Minute 0 is never counted.

## Ranking

D, A, B, E, C.

**D, 7/10. Wake. The one draft where every fight is the player's doing.** "Everything in the dark park sleeps until
you wake it". Dread builds from eyes: a sleeping pack's eyes shine in the torch at 48 m, and near a job "pairs of
eyes rise one at a time, and you can count them". The player then picks how to start the fight, and D's own table
shows three ways with none best in every cost: hold through (8 s, 3.8 rounds, 1.00 member), shoot first from the
dark (13 s, 11.8 rounds, 0.69), flare and shoot (6 s, 9.9 rounds, 0 members, the flare) (measured, 16 plays each). The
big one walks to the last noise, is heard at 96 m, and stepping into the dark lane while it passes is a choice;
after a charge it rests 60 s, which gives the night its Relax. Release is a station: refuge, save, rack,
flare. The last act is the best in the round. The last job's siren: "Everything still asleep wakes and comes for the
way home", the big one waits at the shelter door, and "a way you walked once is not empty any more". That is
Resident Evil's house changing on the way back, caused by the player. Death teaches more here than anywhere: after
the members are spent, a down wakes you at the last save and "The park stays as you left it", so what you woke now
stands between you and where you fell; the second down loses the night. Shortage is real: the night holds 1.0 times
the rounds that drop every pack (guess), and both players reach the way out with 0 rounds, median, on compact and
sprawling (measured). Every fight in every run was caused by the player (measured, 100%). The faults: the packs are
compies. In the three printed nights the player fights compy packs 22 times and raptors twice (my count), and a compy
"takes no life" in the code, so most fights risk rounds only. D says it: "A night of pests may not frighten." The
longest stretch with no decision is 130-219 s, median, over D's own 120 s in every column (measured). Nothing is at
stake in about 5 of 37 printed minutes (compact 7; sprawling 3, 8, 9; exposed 8). A down restores the rounds and
flare held at the save while the kills since stay dead (`sim.mjs` line 282), so a death can pay. And a park asleep
until woken can feel safe once learned: only the big one moves on its own.

**A, 6.5/10. Short of rounds. The clearest shortage and the densest night, softened by a merciful director.** The
one count the strangers never ran low on becomes the night: "The player counts the eyes, then counts the brass." One
hit drops one raptor, so pairs of eyes are rounds owed, and the choice comes before the fight: a job with three pairs
of eyes and two rounds in the rifle is left (rule 6). The big one hunts after the second lamp and after the last,
unlocked by progress, and "Its call comes 30 s before it, and the nearest station lights on the map." That is the
best refuge-run in the round: a safe place with a clock on it. A station's worth is seen through its glass, its rack
is given once, and a member waits in each of the two farthest, so the best refuge is the dearest walk. A man is
taken in view; the last man loses the night, which begins at the door whole. Pacing is the best measured: a real
choice in 60-83% of minutes, longest quiet 64-89 s (measured), and nothing at stake in about 5 of 37 printed minutes
(compact 6, 8; sprawling 7, 9; exposed 12). On six-careful-60 the first-timer's 22.7-minute night has four minutes of
walking: 6, 7, 14, 20 (measured, `--show six-careful-60:first:1`). The first-timer clicks dry with something coming
in 18-20 nights of 20 (measured), and that click is the night's scream. The faults: the director makes the fights
happen to the player. After 40 s with nothing seen it puts a pack beside the way ahead, out of sight, and A admits
the sim has no sight lines to show the player never sees one appear. Worse: "With the rifle empty or nobody of the
detail with you, it is always a body." The moment of most fear, an empty rifle, becomes the safest walk of the night,
and the first-timer's careful night is fed four keepers' bodies of 2 rounds each (measured): a drip that keeps the
shortage from ever becoming a crisis. One-hit raptors at 12-22 shots a night lean toward a gallery. The first-timer
loses no night of 20 on any reference park (measured), so the last man's threat is never carried out on the parks
the owner will play.

**B, 5/10. The hunter. The purest dread engine, cast on the wrong animal, with nothing to kill.** One named animal
from the player's park hunts all night, and "every job you do tells it where you are": each hold is answered by its
roar, and the loudness is the time left. That is the RE2 remake's stalker turned into a choice the player makes at
every relay. On the reference parks it is never out of hearing for long (longest quiet 0-36 s, measured), and
nothing is at stake in about 2 of 29 printed minutes (sprawling 10, 13). B has the best single death in
the round: a man is thrown in view and the hunter "feeds on him 30 s", the window to run for a station, paid for with
a face on the row. Its temper shortens its rests after each stop, so it escalates by progress. But the whole night
rests on one animal, and on all three reference parks it is a triceratops; B's own words: "The tyrannosaur is the
better hunter." "Only the headline kills", so the owner's "fodder velociraptors that jump at you" are deleted, and a
prebuilt park has no raptor in it at all. The big dino the owner says "you really ought to avoid" becomes the one
thing you stand and shoot, and it cannot die: kills 0 on every row (measured), the strangers' "heard no animal die
from my fire" made a rule. Three hits stop it, up to four times a night; a monster turned the same way four times is
a drill. "A station's door ends it." A refuge that resets the hunter costs only the walk. In a keeper lane "a charge
from there almost always lands" from 8 m, a death in the dark after a 1 s tell, which is H's "by something I never
saw". Reference nights are 5.6-10.5 min. On the six-round parks the skilled player is short of nothing in 29-53% of
minutes, and the longest quiet reaches 107 s for the skilled player and 130 s for the first-timer (measured).

**E, 4.5/10. The park inside out. The best map of fear onto the park, with half of each night empty.** E has the
strongest horror geography of the five. Each pen is visited twice: quietly at its back in the dark ("You hear a den
breathing a cell off the gate"), and loudly at its front, where the floodlight wakes the den and three raptors cross
the light. "Rounds in the light. Men in the dark." is the cleanest two-currency rule in the round, and sight the same
both ways (36 m lit, 12 m dark) is round 2's Trespasser lesson. Fights are caused: floodlights wake dens and, from
the second on, call the headline, which is waited out in the dark beside the lamps. But E's timelines are the night
the strangers called "a good-looking walk between switches". A breaker has nothing at stake unless a den lies on the
way, and "The first floodlight wakes nothing." Nothing is at stake in about 23 of 39 printed minutes (compact 2-5,
7, 9, 10; sprawling 1-4, 6, 7, 10, 11, 13; exposed 1-4, 7, 9, 10). The longest quiet is 74-111 s on the reference
parks and 110-170 s on the six-round parks (measured), against R113's 90 s, and a real choice is open in 38-71% of
minutes. A dark that stays empty stops frightening. Where the dark does strike, "a den you did not hear takes a man",
with the first raptor in sight about 0.5 s before it lands (E's own figure): the unseen death again. The first-timer
comes near losing in 40-90% of nights (measured), so the end of the night bites; its first half does not.

**C, 4/10. The rifle. Readable stands, a skilled player never in danger, threats on counters.** C has the best warning
before a fight: "the box shows one red lamp for each pack in earshot", so the player weighs the rifle's count against
the lamps before touching the lever. The first pack, feeding at the edge of the lit door plaza, is the plainest first
lesson for the rifle in the round. The truce's hiss with three answers (back off, shoot first, push on) is the
owner's "shadowing you and hissing a warning" as he wrote it, and lit walks round finished jobs are safe ground the
player earns. But both threats that move on their own run on counters: the stalker "strikes every 16 to 24 cells
walked", and a lone raptor jumps "every N cells walked in the dark". That is today's headline, which strikes by
distance walked: fear that happens to the player. At a stand "they come one at a time" into the lamps, and the
timelines read as a drill: "the stand at job 1: 4 rounds, 3 down". The skilled player spends no man on five parks of
six and ends reference nights with 7 or 8 rounds (measured): for a good player the night is never short and never
dangerous. The band serves every park easier than it was built (raw margins -2.8 to -2.0, served 2.75 to 3.00,
measured). Nothing is at stake in about 7 of 34 printed minutes (compact 2; sprawling 8, 9, 13; exposed 7, 9, 10),
three of them horns that call nothing.

## The winner, and why

D. The strangers' horror complaint is about cause: scares that happen to them, guards who die whatever they do. D is
the only draft that makes cause the rule, and it builds the rule out of the fear that worked for them, eyes in the
dark and a big animal heard coming. Its death is the only one that teaches (the park keeps what you woke), and its
last job turns the walk home into the night's peak. Its faults sit in the band's casting (compies) and in the
refund on a down, which can be mended without touching the core. A's faults (a director that spawns the fights and
spares the empty rifle) and B's (one triceratops, nothing that dies) sit in their cores.

## What to combine from the others

- **Raptors for compies (the owner's words).** Every pack D places by a job or on a long walk is raptors, the owner's
  "fodder velociraptors". Compies stay as alarms: their shriek is noise that wakes. A raptor that lands takes a man.
- **A's count.** The brass row against pairs of eyes, one plain sum. D's eyes rising near a job are the eyes to count.
- **A's refuge-run.** When the big one heads for a noise, its call comes first and the nearest station lights on the
  map, so the safe place is a run against a clock.
- **E's back and front.** Jobs at a pen's back sit in the dark and are quiet to reach; jobs at its front sit in the
  light and are loud. The route is then the light-or-dark trade: rounds in the light, men in the dark.
- **E's dens, for D's empty stretches.** Packs asleep beside the way, heard breathing before they are seen, fill the
  130-219 s with no decision; they are placed when the night is made, so waking one is still the player's act.
- **B's body.** When the big one takes a man, it feeds on him for a time, and that is the window to run.
- **C's red lamps.** A box shows one lamp per pack that will answer it, for jobs whose eyes are out of sight.
- **C's first pack.** One pack feeding at the edge of the lit door plaza is the rifle's first lesson.

## What must not survive

- **A:** the rule that an empty rifle or a player alone draws only bodies. It makes the empty rifle safe.
- **A:** packs put on the way by quiet time, out of sight. They are fights the player did not cause, and nothing yet
  proves the player never sees one appear.
- **B:** one animal as the night's only killer. On the parks the owner will play it is a triceratops with no raptor
  beside it, and it cannot die, so the rifle never kills.
- **B:** a station door that ends the trail and sends the hunter home. A refuge must not reset the threat for free.
- **B and E:** deaths in the dark after a tell of 1 s or less (B's lane charge from 8 m, E's unheard den).
- **C:** the stalker and the jumping raptors on counters of cells walked, and called packs that come one at a time.
- **C:** a band set so the skilled player spends no man. A good player must be in danger too.
- **D:** compies as most of the packs, and the rounds given back on a down while the kills stay dead.
- **E:** switches with nothing at stake, and a first floodlight that wakes nothing.

## Does the night need a new core

Yes. Four rounds of mending moved the lost share (29-66% at A and B, 5-35% at E and F) and the fear marks (0-3 a
night at A and B, 5-6 at H), and the verdict did not move. What never moved is shortage, the rifle's purpose, the
cost of death and the cause of a fight, and each of those is a rule. The night as built lays 1.5 times the rounds
that drop every pack (racks of 27, 40 and 49 against 18, 24 and 30, inventory), reloads a save on death with rounds
and flare returned and "the killer goes home calm", rolls a member's survival at the cut, holds relays for 45 s, and
sends the headline by cells walked. No lead, light or collider changes any of that. Five designers, blind, made the
same core changes: the rifle in hand within a minute (all five), racks counted and given once, rounds at or below
need in three (A, D, E), a hit that always costs a man and is seen, saves gone or given a price, the 45 s hold
deleted, and in four of five the headline taken off the distance counter. The new core is small, though. D keeps or
reworks 17 of the inventory's 18 parts and deletes only the door's relay outright. The truce, the eyes, the packs,
the stations, the racks, the faces row, the board and the headline all stay on screen. The place mending the other
lanes are doing (the lead, the colliders, a threat seen coming) is needed under it and carries over whole. The rules
at the centre change; the night the strangers walked through stays.
