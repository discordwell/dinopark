# The small break: what it was, and what it is

home/contain, from 2026-12-27, for R450 and R451 (the owner's words: `docs/owner-notes.md`). It takes the place of
[round-12/control-screen.md](../round-12/control-screen.md), of which the turn of the chair and the look of the glass stand. Section 1 is what
there was at 790cf8d9b. Section 2 is the fight as it is built. Section 3 is what sets it off and what it leaves behind, decided and not built yet.

## 1. What there was

**What sets it off.** A throw each half hour of the open day, likelier the higher THREAT stands, and never within four minutes of the last.
The kinds come in a fixed order (a quiet one, a hunter, a runner, a pair ...), whatever the player does. An electric fence stops the first
try and then one in two, by dice. Players kept their animals well, paid for the fence, and met the break all the same (day-5, day-7).

**What he has.** Keepers' cart, the two nearest stations or the lab, a helicopter; one switch STUN / LETHAL for all; EVACUATE for everybody.

**One break, played on the page** (a raptor in the compact test park; pictures `now-1` to `now-5` in the lane's `contain-shots`). The station
was sent four seconds in, with darts. "It ran. Wait till it stands." "Too far for a dart." Then the raptor was a dashed ring: lost from sight.
At twenty seconds: LETHAL and EVACUATE. The men left their truck and ran after it round a pen: "Too far." It died at about fifty seconds. Six
hurt, $8.6M. Two orders decided nothing that could be seen, and the other 45 seconds were spent watching.

**By scripts** (three test parks, six throws a kind). With nobody at the desk the first guest is caught after 15 to 35 seconds, and up to 19 are
caught in one break. A team is where it happens in 2 to 19 seconds, mostly about 8. A break lasts from half a minute to two and a half.

**How it looks.** The chair's turn is the best thing in it. The map is clear and is the player's own park. People and animals are small, the
labels lie on the fight, and a guest who is caught is a small mark that is soon passed over.

**What it costs.** Money for each one hurt, and fewer visitors for five days. Nobody dies, and nobody is told what he could have done. day-7:
"Did not know [...] what I could have done better", "never thought of LETHAL".

**What somebody who likes small tactics games says after a minute:** "I cannot see whom it is after, whether my men will be there in time, or why
they miss. So I press Evacuate each time and watch."

**D402, "26 still here" to the end.** All 26 obeyed at once. But only the area's own way in counts as out. In that area it is 512 to 756 m
away, well over two minutes on foot for the nearest of them, and the break was over in a quarter of a minute. In eight replays on that player's
own island not one guest got out. In a large area the button cannot work, and its number says that nothing happened.

## 2. The fight

**The one idea: three numbers, all in seconds, on the ground.** Red, by the animal, with a line to the one it is after: *when it has him.*
Amber, by each team: *when it can fire.* Blue, beside the red one: *when the darts take it*, with the darts that are in and those it takes; white,
where live rounds are loaded. Red smaller than blue: darts will not save him. Then the red number stands on a red plate twice as large, the whole
screen has a red edge, and its last five seconds tick. The numbers are worked out from the rules themselves (`src/core/control/forecast.ts`).
There are no dice: what is in reach and in line is hit, and an animal that is out is always on the map. With nobody at the desk the red number,
five seconds before each of 426 deaths, was 0.1 s off in the middle, and in four of five between 1.4 s under and 3.4 s over (`node tools/play/control.ts --numbers`).

**What he commands.** Mouse, or the key. No menu.
- **A click on the animal** sends the team that can fire at it soonest; another click the next. Before the click the road is drawn, with its seconds.
  A team can be chosen first [1 to 4, its card, itself], and sent to a place. One team from each station of that area, four at most; the
  lab's men before there is one; on the island, where none stands, men from the next area, over the road.
- **Darts or live rounds** [Space], for the chosen team, or for all. It takes a second and a half.
- **Gates.** One stands wherever a path runs between two solid things no more than 36 m apart and the way round is long: up to six, always the same
  ones, nobody builds them. A click shuts it in two seconds, a click opens it. It stops small animals and people; a tyrannosaur
  ten seconds, then it is broken. It shuts people in as well as out.
- **Clear** [C, then a click]: a ring of 40 m. Those in it walk to a house, if one is near, or out of it. The ring has its number, and it falls:
  15, 14, 4, 0. Nobody comes back in. The next can be called after six seconds. (Rings, and not parts laid down beforehand: a crowd had stood
  across two of them.) Of 38 rings about a crowd, all were empty or nearly so after 25 seconds, up to half a kilometre from the way in (D402).

Keepers are sent by nobody. They come to a quiet animal with feed, wait 34 m off while people stand round it, and lead it home once they do not.

**What each kind does** (`minds.ts`). *A hunter* goes for the nearest person it can reach, for one who runs before one who walks, and for one who hides
or stands still last; it stays over him ten seconds, and has had enough after four. With everybody indoors or behind gates it goes home.
*A quiet one* walks to where people are, and they come up to look. Three and more about it wear out its patience; an engine within 48 m, a shot or
a dart frighten it at once. Then it stands two seconds with the line shown along which it will bolt, and bolts, through whoever is there.
*A runner* makes for the way out, stands and looks back more and more, and hurts nobody. *A tyrannosaur* goes for the most people, and now and then
for men who fire at it: one of them is hurt, and they are never killed, for they have names.

| | darts | a team alone needs | live rounds | a team alone needs |
|---|---|---|---|---|
| gallimimus | 1 | 7 s | 1 | the moment it is in reach |
| raptor, dilophosaurus | 2 | 11 s | 1 | the moment it is in reach |
| stegosaurus, triceratops | 3 | 15 s | 3 | 5 s |
| diplodocus; tyrannosaurus | 4; 5 | 19 s; 23 s | 4; 5 | 8 s; 10 s |

Darts reach 40 m, rounds 60; in the rain a fifth less. Each dart slows it. A second team halves the firing. A live round sends everybody within
60 m running. Guests who see a hunter run, into a house if one is near.

**Measured** (`node tools/play/control.ts --parks=late,young,grown`, 24 scripted zoos). Deaths a break, and how often an animal is lost:

| kind (breaks for each hand) | nobody | a first-timer | by the numbers | and gates, and clearing |
|---|---|---|---|---|
| a quiet one (100) | 1.13, 0% | 1.03, 37% | 1.06, 0% | 0, 0% |
| a hunter (80) | 3.94, 0% | 0.37, 36% | 0.17, 40% | 0.06, 30% |
| a hunter in the rain (100) | 3.41, 0% | 0.66, 41% | 0.45, 33% | 0.10, 15% |
| a pair (68) | 7.71, 0% | 1.15, 87% | 0.53, 78% | 0.28, 49% |
| a tyrannosaur (32) | 3.38, 0% | 0.22, 22% | 0.12, 10% | 0.22, 4% |
| a runner (100) | 0, 100% | 0, 16% | 0, 16% | 0, 8% |
| two far apart (100) | 3.96, 28% | 1.11, 69% | 0.96, 39% | 0.14, 19% |

The first-timer sends the nearest team straight at it with darts and learns from the first death. Half of all breaks with somebody at the desk
are over in 20 to 60 seconds; at three minutes whatever is still out goes home. These hands read every number at once, which no person does.

**How it looks and sounds.** The turn of the chair and the glass are as they were. What moves is drawn 1.4 times as large, with one label an
animal. A dart is seen to fly, and rings where it lands; a live round is a line that is there and gone. When somebody dies everything but
that place is dark for a second, there is one low tone, and he lies there, grey, to the end. Live rounds are the loudest thing in the room.

**The first time** a pointer is drawn from the middle of the screen to the animal, or to CLEAR and then to the quiet one, over and over until he has done
it; and the nearest team says one sentence. The great one begins on the same screen as before, with every pen of the area open.

**Where things are.** `src/core/data/control.ts` every number, in seconds and metres. `src/core/control/`: `state`, `escape` (start, orders, a tick),
`minds`, `crew`, `crowd`, `gates` and `gateWork`, `forecast`, `cases`, `commanders`, `result`. `src/game/control/`: `controlScreen` (the
hand), `picture`, `bar`, `map`, `hear`, `look`, `turn`.

**Not known.** Whether a person's hand keeps up in real time: it was played in step mode only. What a frame costs on a graphics card.

## 3. What sets it off, whose fault it was, and the Maneater

Decided (the coordinating session looked at it on 2026-12-27), and built after the fight.

**Unrest.** Each animal's climbs each month by its temper (kind, breeding, Maneater), three times as fast if it is hungry, twice as fast if it is cramped or a
ride runs past it. Fed, and with room, it sinks. The fence says how high it can climb: wire 1, electric 2, moat 3. At the top the animal goes,
at some moment of that month. THREAT is the one nearest its top, and says who, why, and what would settle it.

| months until it goes | wire | electric |
|---|---|---|
| raptor, hungry | 1 | 2 to 3 |
| raptor, fed and with room | 5 to 6 | 11 |
| triceratops, hungry | 3 to 4 | 7 |
| triceratops, fed and with room | never | never |

The first break is owed to everybody, in the zoo, and it is a quiet animal. On the island whoever has met none by the third month meets a quiet one or a
runner, so that nobody comes to the great one without knowing the screen. Never two within a month, but for a pair that shares a cause.

**Whose fault a death was,** for each one, from the rules:
- **Hard.** In the last fifteen seconds one of his teams had the animal in reach of a live round for long enough to drop it, and did not: darts, no order, or
  an order to hold back, all the same.
- **Moderate.** Nobody was there: too few, too far, or sent too late. Whoever holds his men back out of reach until everybody has scattered pays this.
- **Little.** He was dead sooner than a station six squares off could have dropped it (16 s after the siren for a raptor). It is measured against
  that station and not against his own, so that building none is no excuse.

One line a death, afterwards: "Station 2 had Hazel in reach for nine seconds, with darts." / "Hazel killed one. Our men were 90 metres away." / "Hazel
killed one before anybody could have been there." No line praises him.

**The weight on visitors** is one thing with a name ("Hazel killed two"), a size, and a bar that runs down. A new one adds to what is left; 60% at most.

| | first death | each further one | gone after |
|---|---|---|---|
| little | 3% fewer | 2% | 2 months |
| moderate | 10% | 5% | 4 months |
| hard | 30% | 10% | 8 months |

**Maneater.** From its first death the animal carries `Maneater`, from the second person on `Maneater x 2`, within one break too, on its card, on its
sign and on this screen; danger very high; its unrest climbs twice as fast. If it kills in two separate breaks it is put down, however the second
ended, and the adviser says "We had to put Hazel down." and nothing else. While one lives a kind of visitor comes that comes for nothing else: 5% more people,
who pay three times, whom the weight does not keep away. They stand at its rail, they shout, and they are the last to leave when that place
is cleared. So one moderate death is earned back in the second month, and after that it pays, as long as the fence holds.

**The pen of one that is dead or gone stands empty,** in the zoo too. **After the great one** whoever was out that night begins half way up.
