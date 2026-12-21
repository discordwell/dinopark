# Where the rounds go on the map's night

For: the owner, who will decide whether the count of rounds should change. This page measures and does not
recommend. Written by the coordinating session's hands lane, 2026-12-21.

## His words on the subject

From [`../../owner-notes.md`](../../owner-notes.md), quoted exactly:

- "Agreed with giving you the rifle early and keeping a low ammo count." ("The guard who saves you, 2026-12-19")
- "yes you can take a hit yourself. Larger threats are stunned and damaged but not killed." (the same section)
- "Wounding them and not killing is a strat, and not just because you’re short on ammo." ("Corrections to 06, and the
  animals' minds, 2026-12-19")
- "rifle: I think that you have to find a rifle at a weapon station. You get a pistol along with a map because there's a
  little guard post outside and in the cutscene you pick both of them up." ("The rooms hold, flares, the rifle,
  2026-12-19")
- "You can also click to show points of interest, like places where you can get ammo, but you have to guide yourself."
  ("The map, the air, and the coward's way out, 2026-12-19")
- On "A stegosaurus was shot for a raptor in the dark, wasting two of the last rounds.": "great emergent gameplay here :)"
  ("How agents play, the map key, running costs, 2026-12-20")

## Where the numbers come from

- **Six step-mode nights** played through the screen by agent playtesters (`tools/proof/hand.ts --step`), on the three
  test parks at the same seeds: [`night-step-21`](../../play/night-step-21/) to `-23` on build 4e3d67eb, and
  [`night-step-31`](../../play/night-step-31/) to `-33` on build 127fec71. Each night's record of the rules' state
  (`op=played`) gives the rounds in hand, the rounds left on the racks and every hurt at every tick. What each shot was
  fired at is the player's own account. A hit is a wound or a death in the record. Two of step-32's hits were on a large
  plant-eater that the rules do not wound, so the record cannot see them. The sound of a hit was heard ("a thud into flesh
  and a cry of pain"), so they count as hits here.
- **Thirty scripted nights**: the scripted first-timer through `tools/play` (the same nights as `node tools/play/batch.ts
  --policy=firstTimer --places=compact,sprawling,exposed --seeds=1-10 --way=map`), on the rules of 127fec71. The rules'
  state was read at every tick. The shots, hits, hurts and men lost read this way equal the batch's own counts on all 30
  nights. For a scripted shot, "at what" is the animal nearest the line of fire, and its state toward the player.
- Minutes count from the door, as the players' clock does. Every count below is from before ruling R207, unless the
  last section names it.

## What a player has

- **7 rounds in the pistol** at the guard post. The pistol holds 7.
- **The rifle** holds 12. It is found empty at the first rack the player takes, and that rack's rounds go into it.
- **10 to 12 stations a night**, each with a rack: 10 on compact, 12 on sprawling, 11 on exposed. On every night
  measured, four racks hold rounds and the rest are empty from the start. A full rack holds 2 to 5 rounds. In the 30
  scripted nights there were 91 racks of 4, 14 of 5, 13 of 3 and 2 of 2. A rack gives what the rifle has room for, and
  what it cannot take stays in the rack.
- So a night holds 7 rounds, plus 12 to 18 on its racks.
- On the same park and seed, the racks differ between the two builds. For example, compact seed 4 has racks of 4, 3, 4
  and 4 on 4e3d67eb, and 3, 3, 3 and 3 on 127fec71 and in the scripted nights.

## The table

"In hand" means the gun the player is holding. "Slung" means the other gun, carried on the back. Hurts are the player's
own hurts. No man died on any step-mode night.

| Night | Rounds had (7 + racks) | Fired | Hit / missed | At an animal coming at you / one not attacking / nothing | First minute with no round in hand | Minutes with no round in hand (with rounds slung) | Hurts with no round in hand / with rounds | Left at the end |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| step-21, compact, 4e3d67eb, 25 min | 7 + 8 (two racks) | 10 | 9 / 1 | 8 / 1 / 1 | 13.6 | 11.4 (11.4, the pistol's 5) | 2 / 0 | 5, slung |
| step-31, compact, 127fec71, stopped at 10.8 min | 7 + 3 (one rack) | 5 | 4 / 1 | 3 / 2 / 0 | 3.2 | 7.6 (7.6, the pistol's 5) | 0 / 0 | 5, slung |
| step-22, sprawling, 4e3d67eb, 25 min | 7 + 4 (one rack) | 11 | 8 / 3 | 9 / 1 / 1 | 12.6 | 12.4 (6.2, the pistol's 1) | 1 / 0 | 0 |
| step-32, sprawling, 127fec71, 25 min | 7 + 8 (two racks) | 15 | 11 / 4 | 12 / 3 / 0 | 4.3 | 16.4 (0) | 4 / 0 | 0 |
| step-23, exposed, 4e3d67eb, 25 min | 7 + 12 (three racks) | 15 | 15 / 0 | 14 / 1 / 0 | none (one tick at 4.5) | 0.0 | 0 / 1 | 4 |
| step-33, exposed, 127fec71, 25 min | 7 + 4 (one rack) | 8 | 6 / 2 | 6 / 1 / 1 | 12.7 | 12.1 (12.1, the pistol's 3) | 1 / 0 | 3, slung |
| Scripted, compact, 10 nights, 11.6 min each | 7 + 7.5 a night (19 racks) | 109 | 73 / 36 | 106 / 3 / 0 | 8 of 10 nights; median 8.2 (3.3 to 11.4) | 23.0 (7.6) | 9 / 8 (and 1 man lost, with none in hand) | 3.6 a night |
| Scripted, sprawling, 10 nights, 15.0 min each | 7 + 3.8 a night (9 racks; none on 6 nights) | 86 | 47 / 39 | 78 / 8 / 0 | 7 of 10; median 7.1 (4.4 to 12.0) | 35.0 (7.1) | 11 / 5 (and 3 men, with none in hand) | 2.2 |
| Scripted, exposed, 10 nights, 15.1 min each | 7 + 8.2 a night (19 racks) | 107 | 67 / 40 | 103 / 4 / 0 | 3 of 10; median 1.0 (0.7 to 10.3) | 10.6 (5.3) | 6 / 9 (and 1 man, with none in hand) | 4.5 |

For the scripted player, "coming at you" means the animal had turned on it, and "not attacking" means the animal was
warning it or ignoring it.

## Where the rounds went

- **Step-mode nights.** 64 rounds were fired: 52 at animals coming at the player, 9 at animals the player says were not
  attacking, and 3 at nothing. 53 hit and 11 missed. Each player names the rounds they would take back:
  - step-21: a far animal by a lit stall ("I'm not sure it was coming for me"), and a last round fired in panic just
    after lowering the map.
  - step-22: two creatures over a planter ("Wasted"), and a click held over into the next step that fired at nothing.
  - step-23: an animal standing at mid distance that "had not started its tell".
  - step-31: a raptor that "may have been backing off", and a raptor behind a barrier ("That was a waste").
  - step-32: a raptor "only warning me" behind a fence, and two rounds into a horned plant-eater in its own pen.
  - step-33: an animal eating behind a barrier ("It was not coming at me"), and "the red light on top of a fence post,
    in case it was a sensor".
- **Scripted nights.** 302 rounds were fired, 10.1 a night: 287 at animals that had turned on it, 15 at animals warning it
  or ignoring it. 62% hit. 271 of the 302 were at raptors and 31 at dilophosaurs.
- **What a night gives and spends.** On average a step-mode player had 13.5 rounds, fired 10.7 and had 2.8 left. A
  scripted player had 13.5, fired 10.1 and had 3.4 left, with 9.4 still on the racks.

## When they ran out

- **Five of the six step-mode players ran out of rounds in hand**, at minutes 3.2, 4.3, 12.6, 12.7 and 13.6. Each then
  went 7.6 to 16.4 minutes with no round in hand, until the night ended or the player stopped.
- In three of those five nights (step-21, -31 and -33), the slung pistol held 5, 5 and 3 rounds the whole time, and the
  player never reached them. In step-22 the pistol held 1 round for 6.2 minutes. A fire press on the empty rifle drew it
  by chance ("Nobody had told me I still carried it.").
- In step-23 the player pressed fire on the empty rifle at minute 4.5, and that press drew the pistol.
- **The racks the players walked to were often empty.** step-21 met two empty racks, step-22 met empty racks three times
  (twice the same rack), step-23 four of the six it tried, step-32 four, and step-33 one.
- **The scripted player ran out in hand** on 18 of 30 nights, at a median of minute 7.2. It spent 68.6 of 416.6 minutes
  (16%) with no round in hand. For 19.9 of those minutes, rounds sat in its slung pistol.

## Hurts against rounds

- **Step-mode nights:** 9 hurts. 8 came with no round in hand, and 3 of those with rounds in the slung pistol. 1 came with
  rounds in hand. The players spent 59.9 minutes with no round in hand and 74.9 with one: 0.13 hurts a minute without and
  0.01 with.
- **Scripted nights:** 48 hurts. 26 came with no round in hand (68.6 minutes, 0.38 a minute) and 22 with rounds (about
  348 minutes, 0.06 a minute). Of 5 men lost, all 5 fell while the player had no round in hand.

## What ruling R207 changes in these numbers

R207 keeps the pistol's rounds within reach: the hands draw the other gun when the one in hand is empty. On the same
30 scripted nights:

- Minutes with no round in hand: 68.6 before, 56.5 after.
- Minutes with no round in either gun: 48.6 before, 56.4 after. Rounds that sat in the slung pistol are now fired.
- Rounds fired: 302 and 311. Hits: 187 and 188.
- Your hurts: 48 and 51. Men lost: 5 and 4. Rounds left at the end: 3.4 and 3.1 a night.
- 30 of 30 nights end both times, and 9 of the 30 nights differ at all.
