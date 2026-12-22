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

export const LINES: Readonly<Record<string, SpokenLine>> = {
  // The owner, 2026-12-19 22:45Z (docs/owner-notes.md, "The way out is the town"): his two lines, kept as he wrote them.
  'radio.storm': { by: 'rescue', text: RADIO.storm },
  'radio.aviary': { by: 'rescue', text: RADIO.aviary },
  // DRAFT, not the owner's words: the coordinating session's of 2026-12-20 (LOCKDOWN), as it stood on the screen.
  'you.lockdown': { by: 'you', text: LOCKDOWN.draftLine },
  // The coordinating session's branch's, 2026-12-22: what the screen said without words, said under the breath.
  'you.wreck': { by: 'you', text: 'No. No, no, no.' },
  'you.hurt': { by: 'you', text: 'One more like that and I am dead. A station. Somewhere with a light on.' },
  'you.one': { by: 'you', text: "That's one." },
  'you.two': { by: 'you', text: 'Two.' },
  'you.three': { by: 'you', text: 'Three.' },
  'you.last': { by: 'you', text: "That's the last of them. The gate. Go to the gate." },
  'you.dry': { by: 'you', text: "Empty. It's empty." },
  // The roll call, each man in his own voice: the radio's lines as the level words them (src/level/generate.ts rollCallLines).
  ...each('here', (name) => `${name}, with you.`, (i) => i as Speaker),
  // After a man is lost, you say who; and those left say they are.
  ...each('lost', (name) => `${name}. ${name}!`, () => 'you'),
  ...each('still', (name) => `${name}. Still here.`, (i) => i as Speaker),
  ...each('shout', (_name, i) => SHOUTS[i]!, (i) => i as Speaker),
}

/** Seconds a line's recording lasts. */
export const secondsOf = (line: string): number => SPOKEN_SECONDS[line] ?? 1

/** What a listener would write down of a line (op=heard's words, and the written lines): who, and the words. */
export const SPEAKERS = { you: 'your own voice, low', rescue: 'a man on the radio', guard: "one of your guards, on your radio", shout: 'a guard, shouting' } as const

/** How the lines are placed and spaced in time (src/core/view/speech.ts), seconds. [guess] all. */
export const SPEECH = {
  /** The roll call after the guard post: the first man this long after control comes back, and between one man's end and the next's start. */
  rollAfter: 1.2,
  rollGap: 0.35,
  /** A man lost: his name this long after he is down, and the others after it. */
  lostAfter: 1.4,
  stillAfter: 1.1,
  /** A man running in shouts this long after his shot. */
  shoutAfter: 0.35,
  /** The first hurt: your line this long after the blow, when the gasp of it is over. */
  hurtAfter: 2.2,
  /** Finding the wreck, a job pulled, the last one, a dry gun: after the moment. */
  wreckAfter: 0.5,
  jobAfter: 1.1,
  dryAfter: 0.9,
  /** The radio's line after its squelch opens. */
  radioAfter: 0.55,
} as const

/** A line as a listener would write it down, for the tools that read what is heard: who says it, and the words. */
export function lineHeard(id: string): string | null {
  const line = LINES[id]
  if (line === undefined) return null
  const who = line.by === 'you' ? SPEAKERS.you : line.by === 'rescue' ? SPEAKERS.rescue : id.startsWith('shout.') ? SPEAKERS.shout : SPEAKERS.guard
  return `${who}: "${line.text}"`
}
