/**
 * The running zoo's words (R245 to R247), each a table of the values the core names. Few, and plain: what a guest
 * thinks is what a guest would say; what a pen or a path lacks names the thing and nothing else.
 */
import { BRIDGE, NEAR_MISS } from '../data/frontBack.ts'
import type { Need } from '../frontback/players.ts'
import type { EscapeResult } from '../control/result.ts'
import type { Fate } from '../control/state.ts'
import type { Restless } from '../running/escapes.ts'
import type { GaveUp } from '../running/state.ts'
import type { WhyKind } from './runView.ts'

const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

/** "Rook", "Rook and Tansy", "Rook, Tansy and 3 more". */
export const namesOf = (names: readonly string[]): string =>
  names.length <= 1 ? (names[0] ?? '') : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]}, ${names[1]} and ${names.length - 2} more`

/** The one thing that made today what it is, beside the sign of better or worse. */
export const WHY_LINE: Readonly<Record<WhyKind, (pen: string) => string>> = {
  new: (p) => `${p} is new`,
  fed: (p) => `${p} is fed`,
  clear: (p) => `${p}’s view is clear`,
  tower: (p) => `${p}’s new tower`,
  hungry: (p) => `${p} is hungry`,
  works: (p) => `Lanes in ${p}’s view`,
  gone: (p) => `${p} is gone`,
  far: (p) => `${p} is too far to walk to`,
  full: (p) => `No room to see ${p}`,
  shut: (p) => `${p}’s pen was shut`,
  hurt: (p) => `They talk about ${p} and the hurt`,
  calm: (p) => `${p} is in the papers`,
}

/** Why fewer come each month, once the island is named and the zoo stays on. */
export const LEAVING = 'They hear we are leaving'
/** The advisor in the closing year, when he has nothing to ask for. */
export const CLOSING_LINE = 'The animals and the money go with us. The pens stay.'

/** What a guest thinks. */
export const GUEST_SAYS = {
  came: (pen: string): string => `We came to see ${pen}.`,
  next: (pen: string): string => `${pen} next!`,
  lovely: (pen: string): string => `Look at ${pen}!`,
  hungry: (pen: string): string => `${pen} won’t come out. Hungry, I think.`,
  works: 'All I can see is the works.',
  same: (kind: string): string => `Another ${kind}?`,
  waiting: (pen: string): string => `Is there room to see ${pen} yet?`,
  far: (pen: string): string => `${pen} is too far. My feet hurt.`,
  full: (pen: string): string => `We never got near ${pen}.`,
  shut: (pen: string): string => (pen ? `${pen}’s pen is shut.` : 'The pen we came for is gone.'),
  scared: 'It’s out! Run!',
  home: (seen: number): string => (seen === 0 ? 'Home, then.' : seen === 1 ? 'Home now. Worth it.' : `Home now. We saw ${seen}!`),
} as const

/** What sent guests away, with how many. */
export const HELD_BY: Readonly<Record<GaveUp, (n: number) => string>> = {
  far: (n) => `${count(n, 'guest')} turned back today: too far to walk.`,
  full: (n) => `${count(n, 'guest')} gave up today: no room on the platform.`,
  shut: (n) => `${count(n, 'guest')} found it shut today.`,
}

/** What a pen's card says of its day. */
export const PEN_SAYS = {
  looked: (today: number, yesterday: number | null): string => (yesterday === null ? `${today} came to look today.` : `${today} came to look today, ${yesterday} yesterday.`),
  shut: 'Shut while its keepers settle it.',
  path: 'No path to its front.',
  bowl: 'Hungry: no keeper reaches its back gate.',
  eye: 'Guests can see lanes or yards from its front.',
  rising: (now: number, promise: number): string => `Word is getting round: ${now} a day now, ${promise} to come.`,
  same: (kind: string, share: number): string => `We have another ${kind}, so it draws ${Math.round(share * 100)}%.`,
  nothing: 'Nothing holds it back.',
} as const

/** What a path or the gate says. */
export const PATH_SAYS = {
  passed: (n: number, to: string): string => (to ? `${count(n, 'guest')} this way today, to ${to}.` : `${count(n, 'guest')} this way today.`),
  far: (n: number, pen: string): string => `${count(n, 'guest')} turned back here today: ${pen} is too far.`,
  gate: (today: number, inside: number): string => `${count(today, 'guest')} in today, ${inside} here now.`,
  closed: 'Closed for the night.',
} as const

/** The advisor's needs that spoke of the day's button, on a clock that runs. The rest are fbWords.ts's. */
export const RUN_NEED: Readonly<Partial<Record<Need['kind'], string>>> = {
  save: 'Save up: the gate pays as they come in.',
  open: 'That should do. Now let them come.',
  'no-room': 'No room left here. Move a pen, or buy land.',
}

/** The advisor, with a pen in hand where few could walk to it: the share who would turn back. */
export const LONG_WALK = (turnBack: number): string => (turnBack > 0.85 ? 'Hardly anyone would walk that far.' : `A long walk: 1 in ${Math.max(2, Math.round(1 / turnBack))} would turn back before it.`)

/** The advisor when the ask is not in reach and no click he knows would bring it: the draw, and the one pen that loses most. */
export const SHORT_DRAW = (draws: number, ask: number, why: string): string => `We draw ${draws} a day of the ${ask} they ask.${why ? ` ${why}.` : ''}`
/** After it, the animal that would make it up (running/advice.ts). */
export const WOULD_BRING = (kind: string, gain: number): string => `A ${kind} would bring ${gain} more`

/** "Fig", "Fig and Juno". */
const both = (names: readonly string[]): string => names.join(' and ')

/** The advisor as the siren goes. */
export const IS_OUT = (names: readonly string[]): string => `${both(names)} ${names.length > 1 ? 'are' : 'is'} out!`
/**
 * The advisor as the chair turns back: what became of each animal, who was hurt and what it cost (three strangers looked
 * for a stun's price in the day's sum). `newcomer`: the name of the animal that has a lost one's pen now.
 */
export const BACK_HOME = (r: EscapeResult, newcomer: (pen: number) => string): string => {
  const of = (fates: readonly Fate[]): string[] => r.animals.filter((a) => fates.includes(a.fate)).map((a) => a.name)
  const are = (names: readonly string[]): string => (names.length > 1 ? 'are' : 'is')
  const home = of(['home', 'carried']), shot = of(['shot'])
  const hurt = r.hurt + r.menHurt
  return [
    ...(home.length ? [`${both(home)} ${are(home)} home${hurt ? '.' : ', and nobody was hurt.'}`] : []),
    ...(shot.length ? [`${both(shot)} ${are(shot)} home, with a bullet in it.`] : []),
    ...r.animals.filter((a) => a.fate === 'dead' || a.fate === 'gone').map((a) => `${a.name} ${a.fate === 'dead' ? 'is dead' : 'got away'}. ${newcomer(a.pen)} has the pen now.`),
    ...(r.hurt ? [`${count(r.hurt, 'guest was', 'guests were')} hurt.`] : []),
    ...(r.menHurt ? [`${count(r.menHurt, 'of ours was', 'of ours were')} hurt.`] : []),
    `That cost $${r.billM.toFixed(1)}M.`,
  ].join(' ')
}

/**
 * The THREAT needle, said when it is clicked: which animal is likeliest to be out next, and what makes it so. The needle is
 * how near that is (R259, R268: four players could not say what it promised).
 */
export const THREAT_SAYS: Readonly<Record<Restless | 'none' | 'rest', (pen: string) => string>> = {
  hungry: (p) => `Likeliest to get out next: ${p}. A hungry one tries the fence.`,
  hunter: (p) => `Likeliest to get out next: ${p}. What hunts tries the fence.`,
  calm: (p) => `Likeliest to get out next: ${p}, and not very. All fed, nothing hunting.`,
  rest: (p) => `Nothing will try the fence for a while. ${p} would be the first.`,
  none: () => 'Nothing to get out yet.',
}
/** The same, in the needle's own few words, on hover. */
export const THREAT_IS = 'How near the next animal is to getting out. Click it.'

/** The strip while no party asks. */
export const RUN_STRIP = {
  today: 'today',
  between: 'More post in the morning.',
} as const

/** A stamp's few words under it, on the note that comes with it. */
export const STAMP_UNDER: Readonly<Record<'met' | 'late' | 'bridge' | 'missed', (day: number, needs: number) => string>> = {
  met: () => 'More post in the morning.',
  late: (_day, needs) => `Tomorrow ${needs} will do, for $${NEAR_MISS.feeM}M.`,
  bridge: (day) => `$${BRIDGE.loanM}M lent, and till day ${day}. Less money next time.`,
  missed: () => 'More post in the morning.',
}

/** The clock's buttons, read aloud and on hover. */
export const CLOCK_WORDS = { pause: 'Pause (Space)', paused: 'Paused', speeds: ['Play (1)', 'Faster (2)', 'Fastest (3)'], day: (n: number): string => `Day ${n}`, monthOf: (n: number): string => `Month ${n}` } as const

/** The day's money, under the cash. */
export const TODAY_MONEY = (inM: number, outM: number): string => `Today +$${inM.toFixed(1)}M${outM >= 0.05 ? ` −$${outM.toFixed(1)}M` : ''}`

/** The advisor, once each: what the clock changes for a player, when they first meet it. */
export const RUN_FIRST = {
  gate: 'The gate is open. They come for what we build.',
  night: 'Closing time. The gate opens again at dawn.',
  click: 'Click a guest, a pen or a path to hear what they think.',
} as const

/** The first screen's Continue card for a run saved on this clock. */
export const WHERE_RUN = {
  zoo: (day: number, animals: number): string => `The zoo, day ${day}, with ${count(animals, 'animal')}.`,
  island: 'The island.',
} as const
