/**
 * What is said by day of an animal that goes, is out, or was: who, why, how soon, and what came of it, in one voice at every place (2026-12-31: two players got their animals back, and neither could say why they had
 * been out, what it had cost, or how to have guards there sooner). The reason has one wording before and after, so that it is known again.
 */
import type { Cause } from '../data/breaks.ts'
import type { Came } from '../frontback/park.ts'

export const CAUSE_IS: Readonly<Record<Cause, string>> = {
  storm: 'storm', hungry: 'hungry', stirred: 'near a coaster', cabins: 'near a gondola', maneater: 'maneater', wire: 'only a wire fence', first: 'the first escape always comes',
}
/** Beside the counts, on the control screen, on its closing card and by day. */
export const COUNT_WORD = { dead: 'dead', men: (n: number): string => (n === 1 ? 'guard hurt' : 'guards hurt') } as const
export const asHead = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
const both = (names: readonly string[]): string => names.join(' and ')
/** As the Threat window has it of whoever goes at some moment now. */
export const ANY_TIME = 'any time now'
/** Whole seconds, as the control screen counts them (look.ts `saidIn`): the promise and what it shows are one number. */
export const wholeSeconds = (seconds: number): number => Math.ceil(seconds - 1e-9)
/** `seconds`: till the first of them can fire at it, by its number on the control screen; Infinity: no road leads there. */
export const GUARDS_IN = (seconds: number): string => (Number.isFinite(seconds) ? `guards in ${wholeSeconds(seconds)} s` : 'no road for guards')
/** Seconds alone; none where no road leads there. */
export const secondsSay = (seconds: number): string => (Number.isFinite(seconds) ? String(wholeSeconds(seconds)) : '–')
/** Of a station in the hand: in how many seconds guards are at a pen now and then; the most of it in words; and where it helps nobody. */
export const SOONER_SAYS = {
  nowThen: (now: number, then: number): string => `${secondsSay(now)} → ${secondsSay(then)} s`,
  at: (who: string, now: number, then: number): string => `Guards at ${who}: ${SOONER_SAYS.nowThen(now, then)}`,
  none: 'Guards nowhere sooner',
} as const
/** The same while nothing is out yet: "Guards in 52 s" was read as if they drove already (two of three who saw the window alone, 2026-12-31). */
export const GUARDS_NEED = (seconds: number): string => (Number.isFinite(seconds) ? `guards need ${wholeSeconds(seconds)} s` : GUARDS_IN(seconds))
/** One reason for all of them, or none is said. */
export const whyAll = (whys: readonly Cause[] | undefined): Cause | null => (whys?.length && whys.every((w) => w === whys[0]) ? whys[0]! : null)
const because = (why: Cause | null): string => (why ? `: ${CAUSE_IS[why]}` : '')
/** While it goes for its fence and is in its pen yet: in amber. "Hugo and Otto are breaking out!" had one look for a loose animal, and find fences for sale. */
export const BREAKS_OUT = (names: readonly string[], seconds: number | null, why: Cause | null): string => `${both(names)} ${names.length > 1 ? 'break' : 'breaks'} out ${seconds === null ? ANY_TIME : `in ${Math.max(1, wholeSeconds(seconds))} s`}${because(why)}.`
/** Once it is out: in red. `guards`: null while it is not worked out. They wait for his click: "Guards in 35 s. Click here." was read as if they drove already (a player of 2026-12-31). */
export const IS_OUT = (names: readonly string[], why: Cause | null = null, guards: number | null = null): string => `${both(names)} ${names.length > 1 ? 'are' : 'is'} out${because(why)}. ${CLICK}${guards === null ? '' : `: ${GUARDS_IN(guards)}`}.`
/** Where a press leads somewhere. */
export const CLICK = 'Click here'

/** $M under a million in thousands, as the control screen's bill has it. */
const sum = (m: number): string => (m < 0.005 ? '$0' : m < 0.995 ? `$${Math.round(m * 100) * 10}K` : `$${m.toFixed(1)}M`)
/** Nobody, or how many. */
export const HURT = ({ killed, hurt }: Pick<Came, 'killed' | 'hurt'>): string => (killed + hurt === 0 ? 'nobody hurt' : [...(killed ? [`${killed} ${COUNT_WORD.dead}`] : []), ...(hurt ? [`${hurt} ${COUNT_WORD.men(hurt)}`] : [])].join(', '))
/** An escape that is over, whole: on its animal's card and in the Threat window. `came`: absent of one from before it was kept. */
export const OUT_WAS = (names: readonly string[], when: string, came?: Came): string => `${both(names)} escaped in ${when}${because(came?.why ?? null)}.${came ? ` ${asHead(HURT(came))}, ${sum(came.billM)}.` : ''}`
