# Nothing between you and the night (R237, R238, R239)

> Since 2026-12-22 (R264) this is a part of `&night=one` and has no switch of its own: [`../round-13/night-face.md`](../round-13/night-face.md). Where this page says `&screen=none`, read that.

For: the owner, who asked for it, and the session that merges it. Written by the branch `home/no-screen`, 2026-12-22. The
rulings are R237 to R239 in [`../03-rulings-from-the-owner.md`](../03-rulings-from-the-owner.md). The words "no GUI", "count
bullets" and the revolver are the owner's; every other decision here is the session's and reversible.

**Play it:** `?park=compact&attack=door&way=map&screen=none` (also `sprawling`, `exposed`; `attack=1` starts at the cut). The
switch does nothing without `way=map`, and nothing of it is on the plain address.

## In short

- Everything drawn over the world in first person is gone. The one thing drawn over it is his: blood at the edges with the
  heartbeat. The last words the night prints are his line at the guard post about the map.
- Your left hand goes out to the one thing E works, and to nothing else. It is the whole of "you can use this".
- The pistol is a six-chamber .44 revolver. Nothing counts for you. You can swing the cylinder out and look, and load loose
  rounds one at a time for as long as you hold the key.
- The gun's own sights are the sight. A shot from the hip is a guess.
- What was written is spoken: the radio, your own voice, each guard in his own.
- **The night is about as hard as it was.** 72 of 72 scripted nights get out, with the minutes, blows and men lost close to before.
- **It was played from the guard post to the gate on two parks** on the real screen: compact from its pictures and list of sounds
  alone, exposed with a route tool on the long walks after the ninth minute. What stopped the player is fixed; what could not
  be known is listed below. **No person has played it, and no fresh player:** the agent that built it did.

## The keys

| Key | What it does |
| --- | --- |
| Right button, held | Raises the gun to the eye. Held steady, the thumb cocks it: the next shot does not drag the sights. |
| Left button | Pulls the trigger. |
| E (also F, Enter, Space) | Uses what the hand has gone out to; held, for a lever. |
| R, held | Cylinder out; after a look the fired cases fall and rounds go in one by one. Let go any time and it shuts with what is in it. With the rifle: the magazine is drawn and looked at. |
| Q or the wheel | Changes guns, once you have both. |
| M | The map, as before. Raising the gun or opening it puts the map down. |

In step mode: `aim=1` in every step the gun stays up, `click=1`, `k=e`, `k=r`, `k=q`, `k=m`.

Nothing on the screen says any of this but M. E, the mouse and M are found by trying; **R and the right button are not taught
anywhere** (see "What a player cannot know").

## What went, and what tells you instead

| Was on the screen | Now |
| --- | --- |
| The faces at the top | Each man says his name on your radio as you set out. When one dies for you, you say his name and those left say they are still there. |
| The rounds at the bottom | You count. R shows the chambers: live, fired, empty. |
| The mark in the middle | The sights. |
| E, HOLD, the ring that filled | The free hand goes out to it. A lever's bar comes down under your hand, sticks twice, gives, and your eye goes down with it. Let go and it springs back to the last catch. |
| "+3" at a locker | The locker stands open with its rounds in it, or open and bare. |
| The first-aid mark over a station | Hurt, you say "A station. Somewhere with a light on." The station's own cross is on its roof. |
| RADIO:, YOU:, "You are hurt" | Spoken. |
| The map's button and its picture | His printed line, until the map is first raised. |
| Red over the picture as you die | It goes dark. |
| The sound buttons | Only while the night is paused or over. |

`Written lines` in the pause box (off) prints what is spoken, for whoever cannot hear it.

## The revolver

| | Pistol before | Revolver |
| --- | --- | --- |
| Rounds | 7 | 6 |
| Soonest next shot | 0.3 s | 0.62 s, and 0.17 s of trigger before it falls |
| Heard by a sleeping pack | 48 m | 66 m. One shot still wakes one pack, the nearest |
| Reload | none | 7 s for six; stops when you let go |
| Hands change to the other gun | when it was empty | when the hammer falls on a fired chamber |

Twenty rounds lie in the world: two by the guard post, a box of six at the airfield and another by a sensor, three by another
sensor, three before the gate. You take them by hand. A station's locker still gives rifle rounds and the rifle.

The gun was drawn twice, by the design model and by the session; the design model's first pass came out as grey blocks half
off the frame, and the session's was taken. Both are in the frames.

## The voices

34 lines, 420 KB, made with Kokoro 82M (Apache 2.0), an open model run on the owner's machine: `tools/voice/make.py`, from the words in
`src/core/data/speech.ts`. Three readings of each were made and one chosen by its length, its pauses and the fall of its pitch.
**Nobody has listened to them.** No agent can hear. What was checked by machine: a speech recogniser reads every ordinary
word back correctly, through the radio's band and over the rain; the six men's names come out blurred, as names do to it. Your own
voice stands 3 to 7 dB over the rain, a radio 4 to 9, a guard's shout 9 to 12, the revolver 14. The owner's two radio
lines are word for word his.

## Balance

`tools/play/batch.ts`, `--way=map`, seeds 1 to 12, a mean of twelve nights each. Before: today's map night. After: `--screen=none`.

| | | Minutes | Fired / hit | Men lost (of 12 nights) | Blows (of 12 nights) | Minutes dry |
| --- | --- | --- | --- | --- | --- | --- |
| First-timer | compact | 11.9 → 12.4 | 137/82 → 130/78 | 5 → 4 | 20 → 23 | 0.8 → 0.0 |
| | sprawling | 18.5 → 17.1 | 118/63 → 151/86 | 2 → 2 | 22 → 16 | 2.6 → 0.2 |
| | exposed | 16.2 → 16.1 | 136/73 → 129/78 | 3 → 1 | 21 → 22 | 2.0 → 0.1 |
| Skilled | compact | 14.2 → 13.8 | 123/123 → 122/122 | 0 → 0 | 0 → 0 | |
| | sprawling | 19.4 → 18.5 | 92/92 → 113/113 | 0 → 0 | 1 → 0 | |
| | exposed | 17.3 → 17.0 | 105/104 → 110/109 | 0 → 0 | 0 → 0 | |

(Fired, hit, men and blows are totals over the twelve nights.) Every night gets out; nobody dies. The scripted player is dry
for less of the night than before: it finds the loose rounds more surely than a person will. To take rounds away: `LOOSE` in
`src/core/data/ownHands.ts`.

## Played on the real screen

Played in step mode ([`docs/play/HOW.md`](../../play/HOW.md)), so aiming cost no time: the shooting below is better than a person's will be. The
player was the agent that built it, which knew the rules and not the way.

| | compact | exposed |
| --- | --- | --- |
| Out by the gate after | 15.9 minutes | 17.7 minutes |
| Hurt / mended at a station or by a guard's coming | 2 / 2 | 2 / 2 |
| Shots / kills | 9 / 8 | 11 / 11 |
| Men lost | none | Dana |
| By eye | all of it | to minute 9; then the long walks by a route tool, and the fights, levers, loading and gate by eye |

On exposed the walker went round two ponds for four minutes, holding the map up for 3 or 4 seconds at a time; its circle closes in
only after about ten. That is the map's lane (R240, R241), not this one's.

**What told the player, with nothing written:** the hand at each lever; "Dana. Dana!" and then three men answering, which the card at
the end bore out; "A station. Somewhere with a light on." and a lit station that mended the hurt; the chambers, three live and three fired
after a fight of three shots; four rounds in a locker and then four in the magazine.

**What stopped it, and is fixed:**

1. A locker was read as holding three rounds and gave none. They are painted on its shut door, and two lockers in three
   are empty. Now an empty one stands open and bare. (Today's night draws them so too, under its "+3".)
2. Stood before a lever with the box filling half the picture, E did nothing: the hand went out only at 1.35 m. Now it goes out at
   1.9 m, and you lean in to the bar.
3. A locker walked half into could not be reached. Now its lid is, from any side.
4. Cartridge cases falling were louder than the rifle, and the hammer and a round going home were lost under the rain. Measured and set.

Seen besides, each on the built page: the hammer's click on a fired chamber and "Empty. It's empty."; the `Written lines` box; the opening from the
cut (`attack=1`), where the hand finds the tunnel door's wheel without a word; and a death, which goes black and wakes at the guard post.

## What a player cannot know

- **That the right button raises the gun, and that R opens it.** Neither is taught. A player who never finds them shoots
  from the hip all night and never reloads the revolver; the rifle and its lockers still carry them. A line at the guard post
  could teach both as his line teaches the map; the owner's rule leaves only his. His to choose.
- That a man who does not answer on the radio is dead. He is only not heard.
- Which side of the town's gate is out. (So before this branch too.)

## What it costs

**In frames a second: nothing that could be measured.** Standing still at the guard post, 4 to 6 more draw calls on 59 to 78, and 150 to 800
more triangles on 21,000 to 26,000. The two nights' step times, taken in turn on the same machine drawing in software, differ by less than they
vary (`tools/look/no-screen-cost.ts`). It was not timed on a real graphics card. The recordings are 420 KB, fetched when a night with this switch begins.

**To give it to every zone of every park:** it already runs on every map night, for it reads the level and not a park. What a new kind of
place needs is one entry in `src/core/breach/usable.ts` for each new thing a hand can work (where its handle is), and its grip in the hands' drawing
(`ownhands/rig.ts`): a hatch's wheel and a room's lever have only the general one now. The shelter's night (without `way=map`) has no
revolver and is not covered.

## To undo

Leave out `&screen=none`. Everything reads `BreachState.hands`, which only that switch sets (`withNoScreen`). Piece by piece: `REVOLVER`,
`AIM`, `LOOK_IN`, `LEVER_FIGHTS`, `LOOSE` in `src/core/data/ownHands.ts` each say their undo; `SPEECH_SOUND` in
`src/core/data/speech.ts` for the voices.

## Where it is

Rules `src/core/breach/{ownHands,usable,looseRounds}.ts`; what the frame says `src/core/view/{ownHands,speech}.ts`; the screen
`src/game/fp/{ownHands,bareHud,writtenLines}.ts`; the drawing `src/assets/looks/brochure/ownhands/`; the sounds
`src/game/sound/{ownHandsVoices,speech}.ts`. To look: `look-own-hands.html` (`tools/look/own-hands.ts`) and `tools/look/no-screen-states.ts`.
To measure the sound: `tools/sound/speech.ts`.
