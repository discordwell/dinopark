# The night's look (R242 to R244)

> Since 2026-12-22 (R264) this is a part of `&night=one` and has no switch of its own: [`../round-13/night-face.md`](../round-13/night-face.md). Where this page says `&look=horror`, read that.

For: the owner, who chooses the look; and whoever draws or moves an animal of the night next. Written 2026-12-22. The rulings
are in [`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md); they are the session's and reversible.

## In short

- The owner, of the live build: "The night... it's too goofy and not horror enough."
- Two directions of the same eight moments were made whole, one by the design model and one by the session, neither seeing
  the other. The look kept is the better of the two moment by moment.
- It is behind `&look=horror`: `?park=compact&attack=door&way=map&look=horror` from the door, `attack=1` from the control
  room. The plain page and every other address draw and sound as they did.
- Only what is seen and heard changes. The rules, the timing, the growl before an attack and where every animal stands are
  the same night.
- **To turn it off:** leave the word out of the address. **To make it the night's own look:** `horrorAsked` in
  `src/game/horror/asked.ts` returns true.

## What was funny

Seen in the filmed run and two playtests' pictures:

| What he saw | Why it is funny |
|---|---|
| The raptor in the control room, eight frames in one pose | It stands on a mark, centred, and roars at a camera: a scarlet crest like a party hat, two yellow eyebrows, a round red mouth, yellow arms held out, a cream shirt front |
| The same one coming down the tunnel | The same pose on wheels, in a tunnel lit evenly in mint and yellow |
| The tyrannosaur's kill | Orange with tiger stripes, a full set of teeth on show with its mouth shut, white eyes at the lens; its prey hangs like a rubber chicken between two bright mascots |
| An animal hit | It turns into a flat cream paper cut-out with a red straw in it |
| Two raptors in the dark | Two owls side by side, square on, white-eyed, yellow-browed |
| The frilled one | A red umbrella with horns |
| You, hurt | A bright red coral reef round the frame, with white shines on the drops |
| All of it | The day's paint at full strength in the dark, and nothing darker than anything else |

## The two directions

**The first, the design model's, "After closing".** The mascot is still grinning when the raptor leans in beside it, jaw
shut, one eye turned toward you. Its head barely moves as the weight shifts onto its feet. Under the lamp the smaller
animal's legs stop running in midair and the tyrannosaur turns to look at you. Cold light skims wet brows and spines, while
the lamp brings back a little of the day's paint on a flank and a sagging banner. A shot twists the shoulder away and leaves
a short dark streak in the hide.

**The second, the session's.** What frightens is an animal you cannot see the whole of, that is in no hurry, and that is
looking at you. The dark is the ground of every frame, and light falls in one place at a time: a wet back, a held head, the
end of a tail going out of it. The animals are low and level, their heads stay still in the world while the body comes up
under them, and their feet stay where they fall. Colour is spent on one lamp and on one mark a kind is known by. A round
shoves the body and leaves a dark wet place on it.

Both stand whole on the branch `home/night-look-dirs` (commit 962b2cc29 and the camera's places after it): `&look=horror&hand=a`
and `&hand=b`.

| Moment | Kept | Why |
|---|---|---|
| The raptor in the control room | the second's place and body, the first's skull and light | An animal lying along the desk that has turned its head is worse than a face at a lens |
| The door shut on it | the first | The cold tunnel, its far end the lightest place in it, so what comes is black |
| The tyrannosaur's kill | the first | Its skull. The second's head was too small and its neck a dragon's |
| Two raptors at 20 m | the first's fog, the second's bodies | You count two shapes and are not sure of either |
| One at 5 m | the second's body and pose, the first's skull | Its head is lower than its back and one eye is on you |
| An animal hit | the second's body | It goes down on its side of the shot and is running again |
| One seen by its back, going past your cover | the second | The way it puts its feet down, its tail carried level behind it |
| The empty zone | the first | The amber on the wet paving, and the banners that are only cloth |

## What it is made of

All in `src/game/horror/`, taken last, over everything that poses an animal today: `actors.ts` hands each animal to it once
it is whole. New clips and behaviours of an animal need nothing here; the body follows the day's rig.

| Part | File |
|---|---|
| The seam with the screen | `look.ts`, called from `fpScreen.ts`, `actors.ts`, `night.ts`, `print.ts` |
| The hunters: bodies cut low, and how they are held and walk | `body.ts`, `species.ts`, `pose.ts` |
| Skulls, and the large one | `skull.ts`, `bull.ts` |
| Every hide, wet, with the day's paint seen where a lamp is on it | `wetSkin.ts`, `hide.ts` |
| What a round does | `pose.ts` (the shove), `hide.ts` (the wound), `blood.ts` (a few drops, and the trail a hurt one leaves) |
| Eyes: a pixel or two, only while your light is on them and that eye is on you | `eyes.ts` |
| Fog, lamps, wet ground and the picture's colours | `storm.ts` |
| Rain; the banners as wet cloth | `rain.ts`, `bunting.ts` |
| How much the night says | `src/game/sound/hush.ts` |

**How a hunter is held** (`HOLDS` in `pose.ts`): at ease its back is level and its head at its shoulders. As it takes an
interest it goes down, not up, and stops breathing. It studies you with one eye and changes the eye. Both come round to you
only as it springs, which is when the mouth opens; until its last instant on the ground it is shut. A raptor is drawn a sixth
larger than by day (`grow` in `species.ts`): held this low, one of the day's size looked up at you. The rules know it by its
day size. A player's painted animal keeps its paint as its mark, dimmed.

**Sound.** The pack does not chatter or chuckle; near you it breathes, farther off it says nothing. What lives in the grass
stops sooner and is slower to start again. The bed under everything goes almost out while a hunter is awake to you. The rain
is heard. Once in several minutes, with nothing hunting near, a dead lamp's speaker close by plays the first notes of the
park's chime under water. The growl before an attack is as loud and as long as it was.

## Seen in play

The steps of three whole playtests (`docs/play/night-step-51` on compact, `-52` on sprawling, `-53` on exposed) were played
again under the look, about 1,600 pictures. The rules have changed a little since, so the nights part from the first ones:
one was hurt where it had not been, and all three ran out of steps in the field, not at the gate. The end was proved apart: the
scripted player played each park's night in the rules, and the built page under the look then played its last 20 to 25
seconds, through the town gate to the card, with no error. What the replays showed was mended here: the hurt frame's bright red, the
red streak from the muzzle, a rescuer lit like a bonfire, two eyes drawn on a head turned from you, a frill like a collar.
The compact night's first 150 steps were played once more after the raptor had its heavier legs, its size and its shut
mouth.

Two faults found by looking, each with a test in `horror.test.ts` that fails without its mend:

- a raptor's face was turned round over its own back, in the opening's kill (which a raptor makes on sprawling and exposed)
  and whenever you stood off to its side;
- a dead one lay a hand and more in the air, beside its own shadow.

## What it costs

Counted by `tools/look/horror-moments.ts --looks today,kept --cost`, the same frame each way:

| Moment | Draws today | Draws kept | Triangles today | Triangles kept |
|---|---|---|---|---|
| Control room | 83 | 66 | 31,007 | 27,150 |
| Door | 58 | 59 | 29,315 | 34,300 |
| Kill | 86 | 85 | 29,605 | 32,013 |
| Two at 20 m | 86 | 83 | 24,900 | 26,264 |
| One at 5 m | 54 | 54 | 19,188 | 19,925 |
| Hit | 80 | 81 | 22,767 | 23,592 |
| Past your cover | 53 | 53 | 18,732 | 19,469 |
| Empty | 70 | 75 | 19,713 | 20,031 |

No light, fog or environment is added to the scene, so no material is made again as you play. An animal out in the fog is
neither posed nor drawn. On the rented machine, which draws in software and had other work, the kept frame took less time than
today's in seven of the eight and half as long again in the doorway. Nobody has yet read frames a second off a real graphics card.

**Sound**, the same half minute rendered offline (since then `tools/sound/night-mix.ts`): with a hunter awake near you the bed falls by
19 dB in place of 7, and the growl comes at the same -13.5 LUFS.

## Not settled

- Nobody has judged it but the two who made it. The measure is 10's: nobody calls an animal funny at night, and players
  name what they heard or half saw before what jumped.
- It hides more. Past 25 m an animal is not drawn, where today a dark shape shows to 110 m. A player sneaking has eyes at
  34 m, the sounds, and what crosses a lamp. If that is too little to plan a crossing by, `far` in `storm.ts` is the number.
- The faces, the rounds, the sight mark and the captions are still over it: `home/no-screen` takes them off.
- The large plant-eaters and the compies keep their day shapes in the wet hide.
