# Design round 7: each zone a level, the response screen, the break (2026-12-20)

On 2026-12-19 the owner laid out how the island's night is played, in seven passages. There is no arrow: the player
holds a map with a circle. The checkpoint gives the pistol and the map, and the rifle is found at a weapon station.
The airstrip's ride out is wrecked and the radio lies about why. The way out is the gate to town, opened by one
lockdown sensor in each zone. Each zone's sensor is in its underground room, reached through a pen an animal holds, by
a hatch with a wheel; the front door is locked. The tranquilizer darts are all in the rooms. Jeeps are noticed, mounts
come from treats in the stables, and the island worsens by the order the zones are taken in. By day, small breakouts
are played on a second screen behind the chair's move; the big break ends the day with his two strings. 08 wrote his
side's start. This round designed each zone as a level, the response screen and the break, and produced
[`../09-zones-and-screens.md`](../09-zones-and-screens.md).

- `research/`: `night.md` (today's night as built and as cold players played it), `day.md` (today's siren card, the
  builders' zone-months by security rating, the day's minutes), `known.md` (what games and the real world know about
  hiding with no meter, held pens, sound and second screens; written by a research agent, not the owner) and `places/`
  (the six test places as data: the compact, sprawling and exposed parks, and the thin, rich and fenced islands at the
  cut).
- `drafts/A` to `E`: five designs written blind to each other from the brief, 08 and the research, each with
  `design.md` and a simulation, `node sim.mjs`. Each started somewhere else: A from 08 as written, putting a number on
  each of its decisions; B from the pen (a zone is one fenced pen read from outside the wire and crossed in a minute);
  C from the whole island as a route (three keys from any three rooms, the order chosen against the worsening); D from
  the day (the response screen teaches three things the animals do, and the night takes away the view, the men and
  the air); E from subtraction (every zone the same small level, a lit mast over a room, at most three rooms).
- `judges/`: five judges, one lens each, their reports unchanged. The owner's judge comes to each zone cold and reads
  only his words; the night judge designs first-person horror and asks whether a zone is worth playing ten times; the
  day judge designs management games and judges the response screen and the break; the engineer ran every
  simulation, read its code and changed one number in each; the strangers' advocate walks each zone and breakout as
  the recorded cold players would.
- `synthesis/sim.mjs`: 09's rules played on the six places by a skilled hand and a first-timer, 24 seeds, at one, two,
  four and six zones and at each island's own count, plus small breakouts on all six places. It runs in 1 to 11
  seconds and prints one table against what the round must show, a night's timeline and a breakout's.

| Judge | Ranking |
|---|---|
| Owner's judge | B, D, A, E, C |
| Night | E, C, B, D, A |
| Day | D, C, A, E, B |
| Engineer | E, D, A, C, B |
| Strangers | D, C, E, B, A |

No draft won outright. B, E and D were each ranked first; D was first or second for four judges and fourth for the
night judge. Rank sums: D 10, E 13, C 15, B 18, A 19. The synthesis takes D as its base. The judges agreed on what a
zone is: a pen read from its fence, two or more ways in, a wheel that takes seconds, a room that is safe and mends, a
hatch's window that shows a watched exit, and R182's turn and call before every bite. They agreed the response screen
must be a game in its own right, one to three minutes and a few orders, and that a helicopter no better than a team
on a clear day teaches nothing.

They agreed on what to graft into the base. From E: the island that worsens by the player's doing, which the engineer
and the owner's judge named the soonest better night, and one steady lamp over every room. From C: the gate shown by
cause in every breakout, the odds read from the security rating's bill, the restart in the last room reached, the
mount that throws its rider unhurt, and flyers that circle over a player in the open and draw ground animals. From B:
the keeper's gate that clacks in its pen, and the break that adds one more pen every few seconds. From A: trees that
hide an animal from the helicopter.

They agreed on what must not survive: D's racks, which let a first-timer fire 11 to 25 rounds (owner's judge, night
judge, engineer); D's dial that shows the true odds, and its all-clear at the first blow (day judge, owner's judge);
"Shoot" on any button by day (C); a front door that opens from inside and a jeep at every room's door (B, D); flyers
that do nothing (E); C's amber beacon that goes dark when done, and its keys; any count that opens the gate before
every sensor is shut (C, E, A); a dart through a hatch held a hand's width open (B, C); D's wall plan and red lamp,
which stalled the strangers; and today's siren card as the core of the response screen (B).

They disagreed on nine things: whether sensors are capped; jeeps at rooms; whether three darts drop or slow a large
animal; the front door; the lamp over a room; flyers at night; what the dial shows; what to build first; and how many
orders a raptor pair takes. What the synthesis chose at each, and why:

- **Sensors.** A, C and E capped them; the owner's judge, none. Every sensor, from his words.
- **Jeeps at rooms.** The owner's judge and D: one in every yard; the night judge, engineer and strangers: none. None at
  rooms; one at the checkpoint, each weapon station and each resort, three in a safari's shed.
- **Three darts on a large animal.** The owner's, night and engineer's judges: they slow it; day and strangers: they
  drop it. Slowed for a minute; by day the keepers lead a slowed animal home, so the day does not unteach the night.
- **The front door.** The day judge and B: it opens from inside; the others: never. Never, with a rattle.
- **The lamp.** The night judge and strangers: C's amber mast, dark when done; the owner's judge: an arrow by another
  name. A steady white lamp over every room and every weapon station: the tall thing R182 needs, with no count of
  what is left.
- **Flyers at night.** E and the strangers: nothing; C and the night judge: they circle and draw. Circle and draw.
- **The dial.** D and the strangers: it shows odds; day, engineer and owner's judges: nothing. Nothing, as built.
- **Build first.** D: the response screen; C: masts over today's jobs; E: the worsening, named by the owner's judge
  and the engineer as the soonest better night. E's.
- **Orders.** D and A allowed four or five for a raptor pair; the day judge, three. Three.

After the round began, Addendum 31 (R186, R187) brought running costs: a station's budget may be cut to half or shut.
The synthesis added both to its sim. The night holds with every post shut. By day a cut is felt in how often
breakouts come, but breakout by breakout it is not shown: the zone's keepers dart in the station's place. 09 section
13 gives that to the owner.

## The reviews, and what was changed (2026-12-20)

Two reviewers read 09 and `result.md` at commit 22f6981d: one against his words, the brief and plain reading, the
other against the simulation's code and today's code. Their reports went to the coordinator. They found:

- The break shut the main gate three times, and offered his warning before the breaks his words put first.
- The idea sentence claimed things 09's own rules deny, and Lethal killing a large animal by day unteaches the night.
- Words were miscounted, not counted in a zone or at the break, and "Main gate" was a new word.
- A frame had a growl with no bite; the agent playtester's brief said more than 08 section 12 allows; one quotation had
  the wrong apostrophe and backed a rule it does not state; the plain escape's two options were missing.
- Rows marked shown were true by how the simulation was built (ways open, orders, the idle cap, the last third), an
  average over places (men lost), a guessed price (the bullet) or noise (the order).
- The build order lacked a night as large as the island and a freeze of the test islands, and its first check could
  pass with nothing built. A restart under a watched hatch had no end; the state on entry changed in view.
- Several citations resolved only on main.

What changed. Main's `owner-notes.md`, 03, 06, 08, `words.md` and `docs/play/night-local-8` and `-9` came into this
branch. 09 was rewritten in 393 lines: the alert shuts nothing and Evacuate shuts the main gates, once, named and
introduced by the builder; his warning waits for the third zone; Lethal stuns and wounds a large animal by day and
night, and a wounded animal retreats; every word is written and counted; the endings carry his continue or sell out;
the mast stands over weapon stations too; rooms take their buildings' names; safaris shut their animals into night
yards; a watch ends after about 3 minutes and a restart says what it resets; a zone's state is set only underground;
the build order adds the frozen islands, the day pieces with one zone layout, and a night as large as the island.
`synthesis/sim.mjs` now writes no made-up pens, puts jeeps at resorts, grows a zone's pairs once (its own and some
from zones done), reads the map at a drive's end, lets Lethal wound, shuts the main gates at Evacuate, adds the order
to never evacuate, and prints the real choices into a room, the bullet's price sensitivity, the order seed by seed
against a night that never worsens, and men and rounds per place at its own count. `result.md` went from 1,199 words
to about 520.

Not acted on: a zone with nothing built is still crossed (his "prebuilt level" may say otherwise; 09 section 13 gives
it to the owner). The guessed fight numbers were not tuned to hit the men-lost and rounds targets; the misses are
reported. Parts the idea does not need (mounts, flyers at night, the jeep's fix, keepers who act alone, the odds) stay,
each short, for the owner to cut. R183's longer measured night is reported and not modelled further.
