/**
 * What the player has heard of the six keepers (R417), on the days he went to them: one sentence a day of each at each animal of his and none twice in a game. It is kept with the zoo and goes over to the
 * island, where it goes on. No number turns on it, nothing counts it for the player, and whoever never goes to them is told nothing of it.
 * Which sentence it is that somebody says is view/keeperTalk.ts's.
 */

/** Where an animal stands: the zoo, or an area of the island by its name. */
export type Where = string
export interface Heard {
  /** Whose it was, by his place in ROSTER. */
  readonly who: number
  /** Which of his sentences (view/talkWords.ts); with `USUAL` before it one that he may say again on another day, kept for this day alone. */
  readonly line: string
  /** The day, as the zoo or the island counts them; before the first day there for what was heard in the zoo. */
  readonly day: number
  /** The animal at which it was heard, or of which it spoke: its pen, whose ground that is, and the square it stood on then. */
  readonly pen?: number
  readonly on?: Where
  readonly at?: number
}
/** What is told by whoever plays: the day is the clock's to say. */
export type Told = Omit<Heard, 'day'>

/** The day of what was heard before the landing. */
export const BEFORE = -1
/** What is always true of an animal, and what he said as it was given to him, is said again on other days: it is kept so that on one day no two of his animals have the same of him. */
export const USUAL = '~'
export const isUsual = (line: string): boolean => line.startsWith(USUAL)

/** What he has said on a day, the first first. */
export const heardOn = (heard: readonly Heard[] | undefined, who: number, day: number): readonly Heard[] => heard?.filter((h) => h.who === who && h.day === day) ?? []
/** `before`: on a day before that one. */
export const hasHeard = (heard: readonly Heard[] | undefined, who: number, line: string, before = Infinity): boolean => heard?.some((h) => h.who === who && h.line === line && h.day < before) ?? false

/** With that one in it; null where he has said something at that animal today already, or that very thing before. */
export function hears(heard: readonly Heard[] | undefined, told: Told, day: number): readonly Heard[] | null {
  const { who, line, pen, on, at } = told, today = heardOn(heard, who, day)
  if (today.some((h) => h.line === line || (h.pen === pen && h.on === on)) || (!isUsual(line) && hasHeard(heard, who, line))) return null
  return [...(heard ?? []).filter((h) => h.day === day || !isUsual(h.line)), { who, line, day, ...(pen === undefined ? {} : { pen }), ...(on === undefined ? {} : { on }), ...(at === undefined ? {} : { at }) }]
}

/** As it goes over to the island: every animal stands somewhere else there. */
export const carriedOver = (heard: readonly Heard[]): readonly Heard[] => heard.filter((h) => !isUsual(h.line)).map(({ who, line }) => ({ who, line, day: BEFORE }))
