/**
 * What the player has heard of the six keepers (R417), on the days he went to them: one sentence a day at most of each, and none twice in a game. It is kept with the
 * zoo and goes over to the island, where it goes on. No number turns on it, nothing counts it for the player, and whoever never goes to them is told nothing of it.
 * Which sentence it is that somebody says is view/talkWords.ts's.
 */

/** Where an animal stands: the zoo, or an area of the island by its name. */
export type Where = string
export interface Heard {
  /** Whose it was, by his place in ROSTER. */
  readonly who: number
  /** Which of his sentences (view/talkWords.ts). */
  readonly line: string
  /** The day, as the zoo or the island counts them; before the first day there for what was heard in the zoo. */
  readonly day: number
  /** The animal it spoke of: its pen, whose ground that is, and the square it stood on then. */
  readonly pen?: number
  readonly on?: Where
  readonly at?: number
}
/** What is told by whoever plays: the day is the clock's to say. */
export type Told = Omit<Heard, 'day'>

/** The day of what was heard before the landing. */
export const BEFORE = -1

export const heardOn = (heard: readonly Heard[] | undefined, who: number, day: number): Heard | undefined => heard?.findLast((h) => h.who === who && h.day === day)
export const hasHeard = (heard: readonly Heard[] | undefined, who: number, line: string): boolean => heard?.some((h) => h.who === who && h.line === line) ?? false

/** With that one in it; null where he has spoken today already, or has said that before. */
export function hears(heard: readonly Heard[] | undefined, told: Told, day: number): readonly Heard[] | null {
  if (heardOn(heard, told.who, day) || hasHeard(heard, told.who, told.line)) return null
  const { who, line, pen, on, at } = told
  return [...(heard ?? []), { who, line, day, ...(pen === undefined ? {} : { pen }), ...(on === undefined ? {} : { on }), ...(at === undefined ? {} : { at }) }]
}

/** As it goes over to the island: every animal stands somewhere else there. */
export const carriedOver = (heard: readonly Heard[]): readonly Heard[] => heard.map(({ who, line }) => ({ who, line, day: BEFORE }))
