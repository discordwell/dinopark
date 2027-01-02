# Nothing dies unheard-of (sound, round six, step 2)

Strangers at full speed heard `animal.die` "several times with nothing seen dying and the player not firing"
(night-local-1, -2, on build 80d13720), `animal.feed` "which I did not read as animals" and `animal.tell` about a
second before a death (stranger K, notes/play/breach-k).

`node tools/sound/unseen.ts ref` plays the three reference parks with the night's two scripted players (skilled,
firstTimer: six nights, the rules at lane/gameplay 530a6048), takes the cues the view really starts
(breachView(...).sounds) and the scene's own animal sounds (a feeding pack as the engine hears it: the three
nearest within FEED.metres; a raptor's crouch, its tell), and counts each by whether its source stood in view as
it sounded or in the 3 s before (within FODDER.viewDegrees 35 of the look, nothing between, within the 48 m eyes
show, EYES.showMetres). "dB under near" is the engine's placement gain for where it was (hearCue). This count is
the stand-in for "the player could have seen it". The bots fire at what a person may not see (they read the
rules, not the screen), so unseen kills of theirs overstate a person's.

```
nights: compact, sprawling, exposed x skilled, firstTimer
sound                 heard  unseen  median m  unseen m  unseen within 12 dB  unseen dB under near (median)
animal.call           63     27      25        73        3                    -17.3
animal.charge         6      6       2         2         6                    0.0
animal.die:you        84     36      28        60        0                    -15.6
animal.feed           79     30      48        48        8                    -13.6
animal.hiss           4542   524     32        18        503                  -5.3
animal.roar           6      6       4         4         6                    0.0
animal.roar:strikeStart28     28      99        99        0                    -19.9
big.call              30     30      274       274       2                    -30.0
member.die            3      0       0         NaN       0                    NaN
member.hit            3      0       0         NaN       0                    NaN
member.shout          6      6       2         2         6                    0.0
pack.chitter          7      6       15        22        6                    -3.4
```

No raptor crouched in these six nights (no `animal.tell` row): the bots shot first or the man stepped in.

## Each death, and each animal sound: placed, or silent

| sound | raised by | decision | why |
|---|---|---|---|
| `animal.die`, by you | `actorDown {by: 'you'}` | placed where it fell | you fired at it; 48 of 84 seen, the unseen ones 60 m off (median) and 15.6 dB under near, so they sound far |
| `animal.die`, by a man | `actorDown {by: 'member'}` | placed where it fell, after his rifle there (`rifle.shot` at 0.8, the death 0.12 s after: VOICES.memberShot) | with actors (asks/sound.md 23:52Z): in the published rules a man who lives a raptor's hit takes it down 2 s later with no scene, where you may not be looking. A death that answers no shot is the stranger's "nothing seen dying". With his shot first, every death answers a shot, as yours do. None by a man in the bots' six nights (actors' downs.ts: 1 on two of six with --held 05) |
| `animal.die`, the opening's pair | opening.ts, the drawn bite | placed, at the bite | staged in front of the view; the "small red animal at the door" a stranger saw |
| `member.hit`, `member.die` | `hit` taken by a man | at you, unplaced | the man is at your side when he takes it (R108, R123); 3 of 3 seen |
| `player.die` | `hit` taken by you | at you | your own death |
| `animal.hiss` | the view, a pack warning | placed | 524 of 4542 unseen, at 18 m (median), beside or behind you: the warning is for exactly that, and its side and its dulling behind say where |
| `animal.call`, `pack.chitter`, `animal.charge`, a windup's `animal.roar` | attention hostile, packAlerted, leap, charge, windup | placed | something has turned on you; unseen ones are beside you (2 to 4 m) or far and quiet (73 m, -17 dB) |
| the strike's `animal.roar` | `strikeStart` (05 step 7 replaces it) | placed, far | the big one starting its strike 4 to 6 cells off: 99 m, -20 dB, all 28 unseen by design |
| `big.call` | `headlineCall` | placed by its own law | says how far (round four) |
| `animal.feed` | the scene: a pack feeding | placed; changed | heard no farther than 48 m (was 90 m: it played through the quiet stretches from packs nobody could see), and now and then the eater's own call, low, so it reads as an animal (FEED.voice) |
| `animal.tell` | the scene: a raptor crouched | placed | it is the leap's last second (05 rule 2's window is the rules', not sound's); placed so you know which way to turn |

What made the strangers' unexplained deaths on 80d13720 is gone from the rules: in this count every `animal.die`
was a kill of yours or the opening's staged bite.
