# The glass tunnel (R351)

For: whoever builds on the rides, the pens or the night, and the owner. `home/tunnel`, 2026-12-24.

People name their rides after their animals and were stopped at the fence. A glass tunnel takes a coaster or a gondola through the pen. By day it is the
closest a ride gets to an animal. At night it stands there. **By day nothing hints at the night.**

**Play it by day:** `/?day=run&seed=5&played=careful&days=9&cash=500&tunnel=2`: a scripted builder's zoo with a coaster through his third pen (`tunnel=line2`: a gondola).
**By night:** the same with `&cut=glass`, before its gateway; `&cut=glass:9` nine metres in. `seed=16&tunnel=3` is a pair of raptors on its round, `seed=6&tunnel=8` a triceratops asleep.

## By day

- **Laying it.** One more piece in the coaster's hand and the gondola's: `G`, up to six squares, across one pen, one pool or a herd's pasture. It is shown before the click with what
  stands in its way, and it says why it cannot stand. One to a home. The finder may dive to it from over a walk (`src/core/frontback/tunnelWay.ts`).
- **Who comes.** Each kind does its own thing at the glass (`AT_GLASS` in `src/core/data/tunnel.ts`): a raptor leaps on it, a dilophosaur spits, a tyrannosaur tries its teeth, a triceratops
  leans, a stegosaur thumps, a long neck stoops, a gallimimus runs along, a flyer lands on it. One just fed, asleep or worn does something else. The card says which, before the click.
- **What it is worth.** More than any fence passed close, and it stirs them more. One that has had enough turns its back and is worth less each day until it has had peace; blinds (they
  come down with one click) give it that. Twenty-four scripted zoos, two builders: a coaster with glass draws about 254 guests a day for $38M and pays in 7.6 days, one without 232 for
  $30M in 6.6; a gondola 152 for $16M in 6.6, without 145 for $8.7M in 3.8. The better ride had glass in 16 of 48 coasters and 8 of 36 gondolas (`tools/play/tunnels.ts`).
- **Escapes.** Nothing ever gets out by the tunnel by day, and the card says so when asked. A stirred animal tries its fence sooner.

## By night

**It stands where he laid it**, at half the size the plan draws it, which is a person's: 6 m wide, 4.75 m high, a gateway in the fence at each end. His coaster's rails lie on its
floor, and its vault goes up where they come in over his head. A gondola's cable goes over it; on foot one goes through. The ground under it is level, nothing grows in it, and
the printed map shows it. No sign and no word says what it is for.

**It is the straight way** through a pen that is otherwise a way round, and he is seen in it. The pen's own animal is at home when it can be at all (`nightsOf` in `zones.ts`), and keeps
to its hatch's side of the glass. A sleeper stirs, sighs and is up some five seconds after he walks in. A pair on its round looks up. On his knees he can get through past a pair that has not
noticed him, and then it takes twice as long.

**What came up to it by day comes up to it again**, to the pane he is coming to (`src/core/breach/animals/atPanes.ts`). A plant-eater that only came to look looks, and walks along.
The others strike. A pane holds seven points (`GLASS_NIGHT` in `src/core/data/ownNight.ts`):

| | points | every |
|---|---|---|
| a raptor, each of the two | 1 | 1.35 s |
| a dilophosaur, each of the two | 0.8 | 1.7 s |
| a triceratops | 2 | 2.4 s |
| a stegosaur | 2 | 3 s |
| a tyrannosaur | 3 | 2.7 s |

It stars at the first blow and is cracked all over from 2.5. From 4 it goes on breaking by itself, a point every second and a half, and **is heard to**: the frame groans and the glass
ticks. Then it is gone. So one who runs has it hold behind him, one who walks hears it give as he passes, and one who stops has about five seconds.

**Then** the two of a pack come in by the gap, one after the other, and he is in a tube with them. A large one does not fit: it puts its head in, and there is room to pass it on the other side of the
rails. He can step out by a gap too, into the pen. A shot through a pane takes it out. A pane that goes brings whoever is about to look. Hunters from outside come in after him by the
gateways, but no large one does.

What a pane has taken is the night's state (`BreachState.glass`) and is kept in a save. The solids never change in play, because the walking net would have to be made anew: a pane that is gone
lets him by in `player.ts`, and an animal crosses there by a step of its own.

**A zoo without one** has the night it had, tick for tick: five nights compared with main, level, scenery, first frame and state after 150 s, with gondolas, coasters and gardens among them.

**What it costs to draw:** 2 to 5 draw calls and 1,600 to 4,000 triangles in frames of 38 to 77 calls.

## Known

- At night a cable goes over the glass and not through it: a cabin at a person's height would have to be got out of the way of.
- Of some 100 tunnels of scripted zoos, two coasters' and two gondolas' open at one end on ground nobody can stand on (a drop, the shelter's wall). One goes in and comes out by the other.
- On the printed map a pen with rails through it has no room left for its animal and its name.
- A young one stands in no pen by day, only in a nursery's yard, so none comes to the glass.
- Rails that run on a tunnel's floor are walked over. A train that comes through while he stands there goes by him as if he were not there: he would have to be back from the brake
  within a minute.
