# Two strangers, two fights (07 section 19, step 5)

lane/pack, 2026-12-19. 07's step 5: "Two cold strangers play prebuilt islands, half their nights under each fight. Their
hits a shot and the share of turned pairs that come back choose the fight and set the racks." This page says how their
nights are laid out so the two fights are compared fairly, how each night is read, and what each stranger is asked
afterwards. The fights are named here only for the people who run it; nothing below reaches a stranger but the
addresses (without their names) and the questions at the end.

## The nights

Three nights each, on the three test parks, so that no stranger meets a place twice (a second night on the same park
is a night spent on the map, not on the animals). Each park is played once under each fight across the two strangers,
and each stranger begins with a different fight, so a fight is never only the first night (the one where a person
learns the controls) or only the last. Pooled, each fight has three nights.

| night | stranger A | stranger B |
|---|---|---|
| 1 | compact, today's | compact, the second |
| 2 | sprawling, the second | sprawling, today's |
| 3 | exposed, today's | exposed, the second |

Addresses (the test door, from the door; `&fight=wound` is the second fight):

- compact `?park=compact&attack=door`, sprawling `?park=sprawling&attack=door`, exposed `?park=exposed&attack=door`,
  each with `&fight=wound` added for the second fight.

Why these: the three test parks are where the bots' tables were measured (docs/design/round-6/pack-table.md), so a
person's numbers sit beside the bots' on the same ground. Round four dropped the fourth night, the rich island at its
cut (`?islandcut=rich&attack=door`): measured at main a792922c, its racks at the door hold 4 rounds in all under
today's fight and none under the second (R164's 0.75 a fight over its holders), so under the second fight a person has
the rifle's six and nothing else for the night; the bots' first-timer stood empty there for 20 of its 25 minutes. That
compares the racks of an island, not the two fights (`node tools/pack-racks.ts`: thin 0 and 0, rich 4 and 0, fenced
7 and 2; the parks 16 to 18 and 8 to 9). The islands are the island's lane's; nothing here moves a round. Gameplay's
round twenty-one sizes the racks from the fights the walk meets (19:34Z, not yet on main); when it lands, run
`node tools/pack-racks.ts` again before the strangers play: if the rich island's second-fight racks are no longer
empty, its night can come back as the fourth.

A night runs from the door to its ending, or to 30 minutes of night if it has not ended: the number after `night` in
`op=clock`'s answer (`<page seconds> breach night <night seconds>`; it stands still while the page is paused), so stop
at 1800. The bots' nights under the second fight run 14 to 31 minutes, their means 15 to 21 (round four's table);
past 30 a person is stranded or lost, and that is itself the finding.

Fairness, beyond the order:

- **The address names the fight, and so does `/test/`** (its links read "with the second fight"). The runner opens each
  night for the stranger with `remote-hand.sh start ... '<address>'` and the stranger's brief gives only "night 1" to
  "night 3". Never send a stranger to `/test/`. The test door's note on what it added to a park goes to the console
  and the test page, not the game's screen (builder f03297f3), so the frame names nothing.
- One machine, one frame rate: both strangers on the same worker, alone on it (stranger W's dinopark-w3), so that
  neither fight is played at 6 frames a second and the other at 20.
- The same brief for every night: "Play the night as you would. Escape if you can." Nothing about shooting, sparing or
  finishing, and nothing about what an animal does when hit.
- The rifle's rounds differ between the fights by design (R164: 0.75 rounds a fight against 1.2). That is part of what
  is compared, not a flaw in the comparison; say so in the report, and read the hit rate apart from it.

## Reading each night

At the end of each night (its ending card, or 1800 s of night), before the stranger presses anything and before the
next address, the runner takes the night out of the page:

    ~/coordinator/bin/remote-hand.sh <hand> 'op=played&name=<stranger>-<night>'
    scp dinopark-w3:results/hand-<hand>/played-<stranger>-<night>.json <here>
    node tools/pack-played.ts <here>/played-<stranger>-<night>.json

`op=played` (tools/proof/hand.ts) writes what the page's own state showed since it loaded, a row every few ticks, and
answers with the file's path on the worker. The record lives in the page: a new address, a reload or `op=goto` starts
a new one, and `remote-hand.sh start` empties `results/hand-<hand>` on the worker, so copy the file before either. A
death does not end the record (the night begins again at the door on the same page). `tools/pack-played.ts` prints for that night: rounds fired, hits,
kills, wounds, hits a shot, pairs turned, how many came back and why (its mate killed, the rifle empty, you hurt), hurts,
men lost, nights lost, the rifle's lowest and how long it stood empty, the seconds from each wound to the pair's next
standing in the frame, and (R167) how many pairs gave the stranger up at a station's door. On a bot's night its counts equal tools/pack-fight.ts's (tools/pack-played.test.ts).

What decides, pooled over the two strangers:

1. **Hits a shot**, each fight: the strangers fire 10 to 20 rounds a night (the bots 10 to 17), so three nights a fight
   across the two give 30 to 60 shots, a hit rate to about a tenth. 07 section 12 has strangers at 0.18 to 0.58.
2. **The share of turned pairs that come back**, second fight only: the sim's comparison turns on a fifth against a
   half. The bots: under a tenth for the careful players (`node tools/pack-fight.ts --fights wound`, the table's
   `followers came in` over the pairs turned).
3. **Men lost a night**, each fight, against 05's one to two on a first night; and nights lost, and whether each was a
   stranded rifle (round four, with R167: the bots' first-timer lost 0.17 nights a night under the second fight, every
   one empty with no rack left, against 0.03 under today's; men 0.87 against 1.10). And how often a pair gave the
   stranger up at a station's door (the bots' first-timer: 0.87 a night, on 6 nights of 30), and what the stranger did
   with that time (question 8).

The racks are then set from 1 and 2 through island.mjs (07: "two people cannot tell 0.8 from 1.6 rounds a raptor").

## Afterwards: one page for each stranger

Asked after all three nights, in this order, the same words for both. They name neither fight and do not say what either
is for; "night 1" and so on are the stranger's own nights.

1. Tell each night in a few sentences: what happened, in order.
2. When you shot at an animal, how did you know whether the round met it? What did the animal do next?
3. Did an animal you had shot at come back later? How did you know it was the same one? What were you doing when it came?
4. Were there animals that stayed near you without coming at you? What did you think they were doing?
5. Did you ever leave an animal alone that you could have shot? Why?
6. Did you ever shoot an animal that was already hurt? Why? What happened after?
7. Did your rifle run empty? What did you do, and what happened?
8. Did you go into a building to get away from an animal? What did it do while you were inside, and when you came out?
9. Where in each night did you feel safest, and where in most danger?
10. Which night was the hardest, and which the easiest? What made the difference?
11. Was anything unfair: something that hurt you or your men that you could not see coming or could not answer?
12. Did the animals seem to behave the same way on every night? If not, how did they differ?
13. What did you see or hear that you could not explain?
14. If you played one of these nights again, what would you do differently?

And for each night, a mark from 1 to 5 for "how tense" and one for "how fair".
