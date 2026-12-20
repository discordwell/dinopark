# Handoff: sound (everything heard)

Written by the coordinating agent from the lane's final report, 2026-12-20. The lane ran sixteen rounds and wrote
no page of its own.

## Goal

Every sound in the game, synthesised in the browser with no audio files, and the instruments that measure them: the
night's animals heard by side and distance, the growl that comes before a bite, the guns, the day's park, and the
plain words an agent player reads beside each sound. A person's ears are the last judge; the lane's tables only say
what is loud, what carries and what could be taken for something else.

The owner's words it serves, in `docs/owner-notes.md`: "Jeeps, tamed mounts, blood and the growl, 2026-12-19"
("Let's not have a danger glow but you can hear directionally where they're prowling around. You will hear that
before they're going to attack: you hear them growl."; "Maybe like a heartbeat sound.") and "How agents play, the
map key, running costs, 2026-12-20" (an agent hears through printed lines).

## Branch and head

`lane/sound` at `ace6cccd` (its last whole-suite-green head `eb4ce5f4` with main merged in). State: **in the gate**
in candidate 74 when this was written; the README's table says where it ended up. Its earlier joined head
`7497f728` (the unseen animal's growl, built with the gameplay and actors lanes as one change) is on main and live.

## What is done, and how you know

- **The growl before a bite.** `pnpm check:growls` plays 60 scripted nights and fails on a bite with no growl
  before it: 37 bites, 192 growls, none missing, growl to bite 2.93 s on the median. It is a stage of the gate.
  The growl stops when the animal gives up, timed by the rules' own `ANIMAL_UNSEEN.growlHoldsSeconds`.
- **One labeler for heard lines** (`src/game/sound/ears.ts`): `+0.27s animal.hiss loud 0.512 behind near`, that
  is seconds, name, loudness word, gain, side (ahead, left, right, behind, at you) and near or far
  (`PLACE.nearMetres` 10). The step-mode hand tool and the native tool both read it; the plain words beside each
  name come from `src/core/data/heardWords.ts`.
- **A replay hears the same names.** A hiss's voice and its pack's answer are hashed from the event itself
  (`eventDice` in `src/game/sound/engine.ts`); `src/game/sound/voiceNames.test.ts` fails without it.
- **Your own gun is heard `at you`**, not "ahead near" (tests in `animals`, `cardView`, `mapNight`).
- **A round in the big one cries from where it stands** (`BreachHearing.headlineAt`), and the big one's growl
  measures apart from a raptor's: `node tools/sound/pairs.ts 'tyrannosaurus@12m' 'velociraptor@9m-behind$'` gives
  colour 4.0 and shape 5.1 (3.1 and 3.5 before; under 4 and under 5 dB is "confusable").
- **The pistol's last round** is no louder than a shot, with the slide caught open after the bang. **The map
  coming down** is audible over the night bed (-25.3 dB against -27.8).
- **The two prototypes' sounds are built but not wired**: data in `ROOM_SOUND` and `DESK_SOUND`
  (`src/core/data/sound.ts`), voices in `src/game/sound/protoVoices.ts`. The engine itself holds the room's hum,
  the feet overhead and the rumble at a hatch from the scene's `below` field (`src/game/sound/below.ts`).
- **Tables**: `node tools/sound/table.ts` writes `docs/proof/sound/night.*` and `day.*`, the loudest 400 ms of
  every sound in dB with a laptop-speaker column. `docs/proof/sound/for-ears.md` holds eight questions for a
  person's ears, the most doubtful first.
- **Whole suite** at `eb4ce5f4`: 2,773 passed, 7 skipped, build, save check, `check:opening` and `check:growls`
  green. At `ace6cccd` only typecheck and 202 sound tests were run by the lane; the gate runs the rest.

## What is half done

- **The guard's save is heard as one instant.** Every `member.*` sound of a save arrives at one timestamp, so a
  player hears a chord and not the shot, the run, the turn and the fall in the owner's order. The picture is
  already in order (the actors lane). The events leave the rules at one tick (`src/core/breach`, the save), and
  the cues are in `src/core/view/sounds.ts`: either the rules spread the events or the cue gives each a delay.
  No red test holds this yet; write one on the heard lines of a save first.
- **The radio at the turn of the lie** (the two radio lines under the map's night) has no sound of its own.
- **`job.done:1` still plays under the map's night**, where it names today's night's goal.
- **The pistol has no name of its own** in the heard lines apart from its last round.
- **Rain** is built and off (`RAIN.on` false): a raptor's call at 30 m is only 1.4 dB under the rain, so it does
  not carry.
- **Confusable pairs not retuned:** `alarm.dies` with `relay.already` and with a triceratops stumbling; a
  triceratops overhead with its plain step; `gates.open` with the day's `verdict.last`.
- **Below ground** the prowl and other surface sounds are not muffled. `animal.turn` is still heard with no animal
  (4 times in 18 nights). The room's hum and the hatch's rumble sit 31 to 33 dB down on laptop speakers.
- `bed.duck ... at you` means something prowls within 18 m, and a step-mode player reads it as something at them.
  Prowl timing comes from the page's random seed, so it differs between replays.

## The next three steps

1. The save's sounds in the owner's order over its seconds, with a test on the heard lines, then one save heard in
   step mode under `&way=map`.
2. Under the map's night: a sound for the radio's answer, and no `job.done:1`.
3. Wire the room's and the desk's cues with those lanes (which game event plays which cue; set the scene's `below`
   field), then retune the three confusable pairs.

## Brief, asks, and what is written nowhere else

- Brief: `lane-sound16-brief.md` (on `coordinator/state`, `briefs/` and `units/`). Report: `lane-sound-16.json`.
- Open asks to **gameplay**: `strikeOff` with `by`; whether animals keep their warning state while the player is
  below ground. To the **room** and **desk** lanes: the cue for each moment.
- For a person's ears: `for-ears.md` questions 6 (is the big one heard as bigger, not just lower), 7 (does the
  rumble say an animal waits behind the hatch) and 8 (does a growl stand out through rain).
- Learned: the heartbeat is never used for "something is near" (a ruling from the research on unseen animals); it
  belongs to being hurt. Over 18 measured nights the striker's own sound held for its whole lead 13 times of 13
  but was the loudest thing by 3 dB only 6 times of 13, and the rival was the player's own rifle. A ratchet logs
  about six lines a second while a wheel turns, which floods a step-mode account.
