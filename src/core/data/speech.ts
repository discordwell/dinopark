/**
 * lane/no-screen, 2026-12-22 (R239): what is said aloud in the night with no screen: the player's lines, the radio's, the
 * guards'. Each is a recording (`public/voice/<id>.mp3`, made by tools/voice/make.py with a local open voice model, Kokoro, Apache 2.0)
 * played by the engine through its place (src/game/sound/speech.ts, SPEECH_SOUND). The owner's words are kept as he wrote them and
 * marked; the rest are the coordinating session's and few.
 *
 * With `Written lines` on in the pause box (off by default) the same words stand on the screen while they are spoken.
 */
import { LOCKDOWN, RADIO } from './mapNight.ts'
import { SPOKEN_SECONDS } from './speechSeconds.ts'

/** Whose mouth a line comes from: yours; the rescuers' over your radio at the airfield; one of the detail (by roster place, ROSTER), from his radio or from where he stands. */
export type Speaker = 'you' | 'rescue' | 0 | 1 | 2 | 3 | 4 | 5

export interface SpokenLine {
  readonly by: Speaker
  readonly text: string
}

/** The roster's names, for the lines that say them (src/core/data/risk.ts ROSTER, the same order). */
const NAMES = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist'] as const
const each = <K extends string>(kind: K, text: (name: string, i: number) => string, by: (i: number) => Speaker): Record<string, SpokenLine> =>
  Object.fromEntries(NAMES.map((name, i) => [`${kind}.${i}`, { by: by(i), text: text(name, i) }]))

/** What each man shouts as he runs in, by roster place. */
const SHOUTS = ['Down! Get down!', 'Hey! Hey! Over here!', 'Get away from them!', 'Move! Move!', 'Here! Come here!', 'Run! Go on, run!'] as const
/** R413: each one's own, by roster place. */
const OWN = ['I know what hungry looks like.', 'There. It answered.', 'It is frightened too.', 'I was against it.', 'It only wanted to see the other side.', 'I am not afraid of it.'] as const

export const LINES: Readonly<Record<string, SpokenLine>> = {
  // The owner, 2026-12-19 22:45Z (docs/owner-notes.md, "The way out is the town"): his two lines, kept as he wrote them.
  'radio.storm': { by: 'rescue', text: RADIO.storm },
  'radio.aviary': { by: 'rescue', text: RADIO.aviary },
  // DRAFT, not the owner's words: the coordinating session's of 2026-12-20 (LOCKDOWN), as it stood on the screen.
  'you.lockdown': { by: 'you', text: LOCKDOWN.draftRooms },
  'you.locked': { by: 'you', text: LOCKDOWN.draftRoomsAtTheGate },
  // The coordinating session's branch's, 2026-12-22: what the screen said without words, said under the breath.
  'you.wreck': { by: 'you', text: 'No. No, no, no.' },
  'you.hurt': { by: 'you', text: 'One more like that and I am dead. A station. Somewhere with a light on.' },
  'you.one': { by: 'you', text: "That's one." },
  'you.two': { by: 'you', text: 'Two.' },
  'you.three': { by: 'you', text: 'Three.' },
  'you.four': { by: 'you', text: 'Four.' },
  // R266, likewise the session's: what you are there to do, said where it comes up (view/speech.ts, breach/firstTimes.ts).
  'you.out': { by: 'you', text: 'The airfield. The helicopters are at the airfield.' },
  'you.low': { by: 'you', text: "Get down. It hasn't seen me. Stay low." },
  'you.hatch': { by: 'you', text: 'There. The hatch. That is the way down.' },
  // R447 (2026-12-27): what is to be done at a hall's terminal, and what holds the gates: its sensor.
  'you.room': { by: 'you', text: 'The sensor. The wires are round the back. Tear them out.' },
  // R447: his hand bitten behind the high land's terminal, what bit it: the rain comes down the shaft till its louvres are shut.
  'you.wet': { by: 'you', text: 'It is wet back there. The rain gets in.' },
  'you.last': { by: 'you', text: "That's the last of them. The gate. Go to the gate." },
  // R339, DRAFT: on the night across the island, what holds an area's gate, found at it or heard from the airfield's radio; and the first sensor seen to.
  // 453 (2026-12-27, far-10: "THAT IS THE STRING SHOWING: A RULE READ OUT", and begun again from the start when he had bumped into something; "but clear"): it was one breath of thirteen seconds. He finds it out
  // now, a piece at a time (view/speech.ts `HELD_BY`): the pen writes the keepers' room on his map after the first, and each piece is a line of its own, so that what is broken off is taken up where it was.
  'you.shut': { by: 'you', text: 'Locked. As long as the sensors say something is loose.' },
  'you.roads': { by: 'you', text: 'The town, then. By the roads.' },
  'you.gates': { by: 'you', text: 'The sensors keep the gates shut. Something is loose.' },
  'you.below': { by: 'you', text: "They are in the keepers' rooms. Under the pens." },
  'you.pen': { by: 'you', text: 'I have to go in through a pen.' },
  'you.road': { by: 'you', text: "That's one. The gate. The road is behind it." },
  // R348, the coordinating session's words of 2026-12-24, kept as given: how a gun is held, by whichever of your men is left (`eye.<who>`), or by you.
  'you.eye': { by: 'you', text: 'Both hands. Up to your eye.' },
  ...each('eye', () => 'Both hands. Up to your eye.', (i) => i as Speaker),
  'you.dry': { by: 'you', text: "Empty. It's empty." },
  // 594 (the coordinating session's, 2026-12-27): over the first bandage he takes, what it is and what for.
  'you.roll': { by: 'you', text: 'A bandage. For the bleeding.' },
  // R334, DRAFT: after a guard has died for you in the control room, why.
  'you.moved': { by: 'you', text: 'It saw me move.' },
  // R334, DRAFT: the set on the desk, as the claw has taken the man who stood there: `call.<who is gone>.<who asks>`.
  ...Object.fromEntries(NAMES.flatMap((name, i) => NAMES.flatMap((_n, j) => (i === j ? [] : [[`call.${i}.${j}`, { by: j as Speaker, text: `${name}? What was that? ${name}?` }] as const])))),
  // The roll call, each man in his own voice: the radio's lines as the level words them (src/level/generate.ts rollCallLines).
  ...each('here', (name) => `${name}, with you.`, (i) => i as Speaker),
  // After a man is lost, you say who; and those left say they are.
  ...each('lost', (name) => `${name}. ${name}!`, () => 'you'),
  ...each('still', (name) => `${name}. Still here.`, (i) => i as Speaker),
  // R355: by the first lamp of the town, the same words again (their recordings are the roll call's, `recordingOf`), out loud and from where each stands; and,
  // after the silence of one who died for you, his name from you.
  ...each('there', (name) => `${name}, with you.`, (i) => i as Speaker),
  // R403: and under it, he standing among them, whoever he has heard on his radio in the night says that again (the recordings are `still`'s), to his face.
  ...each('near', (name) => `${name}. Still here.`, (i) => i as Speaker),
  ...each('gone', (name) => `${name}.`, () => 'you'),
  ...each('shout', (_name, i) => SHOUTS[i]!, (i) => i as Speaker),
  // R413, the coordinating session's words of 2026-12-27, kept as given: what each says of an animal he looks after by day (breach/ofTheirs.ts), the other half of what he says of it then.
  ...each('own', (_name, i) => OWN[i]!, (i) => i as Speaker),
  // By whichever of them is near: as the gun comes up at one of his, after it came down again without a shot, after it has fallen to him.
  ...each('mine', () => 'That one is mine.', (i) => i as Speaker),
  ...each('saw', () => 'I saw that.', (i) => i as Speaker),
  ...each('minute', () => 'Give me a minute.', (i) => i as Speaker),
  // And before the animal of one who has fallen: `was.<whose it was>.<who says it>`.
  ...Object.fromEntries(NAMES.flatMap((name, i) => NAMES.flatMap((_n, j) => (i === j ? [] : [[`was.${i}.${j}`, { by: j as Speaker, text: `That one was ${name}'s.` }] as const])))),
}

/** Whose recording a line is: its own, or one from the radio said again out loud. */
export const recordingOf = (line: string): string => line.replace(/^there\./, 'here.').replace(/^near\./, 'still.')
/** Whether it is said out loud by one who stands there, with no radio between. */
export const outLoud = (line: string): boolean => /^(there|near)\./.test(line)
/** Seconds a line's recording lasts. */
export const secondsOf = (line: string): number => SPOKEN_SECONDS[recordingOf(line)] ?? 1

/** What a listener would write down of a line (op=heard's words, and the written lines): who, and the words. */
export const SPEAKERS = { you: 'your own voice, low', rescue: 'a man on the radio', guard: "one of your guards, on your radio", shout: 'a guard, shouting', there: 'one of your guards, out loud, from where he stands' } as const

/** How the lines are placed and spaced in time (src/core/view/speech.ts), seconds. [guess] all. */
export const SPEECH = {
  /** The roll call after the guard post: the first man this long after control comes back, and between one man's end and the next's start. */
  rollAfter: 1.2,
  rollGap: 0.35,
  /** R266: where you make for, once the last of them has answered and the open channel has hissed; a thing first seen; the room first come into. */
  outAfter: 1.9,
  seenAfter: 0.25,
  /** R413: after an animal has called, whoever looks after it by day. */
  answeredAfter: 1.8,
  roomAfter: 0.9,
  /** The wires have bitten him. */
  bitAfter: 1.1,
  /** The wires let go of before they were out. */
  letGoAfter: 0.7,
  /** R348: how a gun is held, this long after nothing hunts you any more. */
  eyeAfter: 0.8,
  /** A man lost: his name this long after he is down, and the others after it. */
  lostAfter: 1.4,
  stillAfter: 1.1,
  movedAfter: 0.9,
  /** A man running in shouts this long after his shot. */
  shoutAfter: 0.35,
  /** The first hurt: your line this long after the blow, when the gasp of it is over. */
  hurtAfter: 2.2,
  /** Finding the wreck, a job pulled, the last one, a dry gun: after the moment. */
  wreckAfter: 0.5,
  jobAfter: 1.1,
  /** A sensor seen to: "That's one." this long after its slat has dropped on the little gate (TERMINAL.slat), so that what was heard is what is counted. */
  boltAfter: 0.7,
  dryAfter: 0.9,
  /** 453: what holds the gates, a piece at a time: the first this long after its moment; the pen on the map so long after that is said; and between one piece and the next, time to think of it. */
  heldAfter: 0.4,
  penAfter: 0.35,
  thinks: [1.3, 0.6, 0.6],
  /** The radio's line after its squelch opens. */
  radioAfter: 0.55,
} as const

/** A line as a listener would write it down, for the tools that read what is heard: who says it, and the words. */
export function lineHeard(id: string): string | null {
  const line = LINES[id]
  if (line === undefined) return null
  const who = line.by === 'you' ? SPEAKERS.you : line.by === 'rescue' ? SPEAKERS.rescue : id.startsWith('shout.') ? SPEAKERS.shout : outLoud(id) ? SPEAKERS.there : SPEAKERS.guard
  return `${who}: "${line.text}"`
}

/**
 * How each mouth is heard (src/game/sound/speech.ts), every number [guess] and set by measure, for no agent hears:
 * - `you`: close and dry, under your breath: no room on it, a little of the chest, nothing sharp.
 * - `radio`: a handset at your belt: the band a small speaker has, pushed until it breaks up a little (`drive`), a hiss that is there only
 *   while the man holds his key (`hiss`), the key's click as it opens and the squelch's tail as he lets it go (`tail`).
 * - `rescue`: the airfield's set, the same way but larger, from where it stands, with what he is sitting in under him (`rotor`, a beat a second).
 * - `shout`: a man in the open, from where he runs: no chest, all edge.
 * - `there`: a man in the open who stands and says it to you, not loud.
 */
export const SPEECH_SOUND = {
  you: { level: 0.62, lowHz: 90, highHz: 6200, chestHz: 190, chestDb: 4 },
  radio: { level: 0.3, lowHz: 480, highHz: 2700, drive: 4, hiss: 0.045, hissHz: 1900, click: 0.5, tail: 0.13 },
  rescue: { level: 0.6, lowHz: 380, highHz: 3000, drive: 6, hiss: 0.11, hissHz: 1500, click: 0.6, tail: 0.2, rotorHz: 10.5, rotor: 0.55 },
  shout: { level: 1.1, lowHz: 260, highHz: 5200, drive: 2.2 },
  /** R355: a man in the open and no radio between: his whole voice, the rain taking a little off the top. */
  there: { level: 0.95, lowHz: 120, highHz: 5400, chestHz: 210, chestDb: 2 },
  /** 423 (playtest far-8: "they say their names right in my ear while they stand forty metres off"): how such a voice falls away; whole at arm's length and a little more. */
  thereLaw: { nearMetres: 3.5, power: 1.15 },
  /** The same line is not said again within this long, nor one mouth's two lines at once: the later waits for nobody and is not said. */
  againSeconds: 20,
  /**
   * R265: nobody talks over an animal. While one has the air (it growls, it is coming, a hunter awake to you or looking for you is within `withinMetres`, or one on its round within `besideMetres`)
   * no line begins, and the clock of everything still to be said stands: a line waits for up to `waits` of its own, and once it has been quiet for
   * `afterSeconds` they go on from where they stood; one that has waited longer is never said. What you are saying is broken off (`breaksSeconds`)
   * and, where it matters (`again`), said from the start once it is over. A radio is not yours to stop: it goes down to `to` of itself until it is.
   * A man shouting as he runs in is part of what is happening and waits for nobody.
   */
  yields: { withinMetres: 14, besideMetres: 9, afterSeconds: 1.4, betweenSeconds: 0.35, breaksSeconds: 0.09, to: 0.06 },
  // `mine` (R413) is said at once or not at all: a moment later he might have fired.
  waits: { you: 9, rescue: 90, here: 40, lost: 14, still: 16, shout: 0, eye: 30, own: 8, mine: 0, saw: 8, minute: 14, was: 8 },
  /**
   * What makes a line that still waits untrue, a sound or another line by how it begins: he has mended, or the bite it warned of has come, on him or on the man who ran in
   * (far-3, 1022 to 1069 s: hurt, mended, hurt again, and told each time that one more was his death).
   */
  overtaken: {
    'you.hurt': ['shout.', 'lost.', 'player.mend', 'player.hurt'],
    // He has found the way in while it waited to be said.
    'you.gates': ['you.room'], 'you.below': ['you.hatch', 'you.room'], 'you.pen': ['you.hatch', 'you.room'],
  } as Readonly<Record<string, readonly string[]>>,
  again: { 'you.lockdown': 120, 'you.locked': 120, 'you.out': 40, 'you.room': 60, 'you.hatch': 12, 'you.last': 120, 'you.shut': 120, 'you.roads': 120, 'you.gates': 120, 'you.below': 120, 'you.pen': 120, 'you.road': 60, 'you.hurt': 60, 'you.wreck': 40, 'you.eye': 30 } as Readonly<Record<string, number>>,
} as const

/** How long a line waits for the animals before it is not said at all, seconds. */
export function waitsFor(line: string): number {
  const again = SPEECH_SOUND.again[line]
  if (again !== undefined) return again
  const [kind] = line.split('.') as [string]
  const W = SPEECH_SOUND.waits as Readonly<Record<string, number>>
  return W[LINES[line]?.by === 'rescue' ? 'rescue' : (kind in W ? kind : 'you')] ?? 0
}
