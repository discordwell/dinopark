/**
 * Unit `park-screens`. The top bar's two numbers, cash and the round's score (thrill, then value): each
 * hidden until the player moves it, then shown with what moved it for a moment.
 */

export interface Figure {
  readonly value: number
  readonly shown: boolean
  /** What moved it since its note began, and the word for it. */
  readonly delta: number
  readonly cause: string
  /** Its note shows until this time (seconds of the screen's clock). */
  readonly until: number
}

/** `figure` after it reads `value` at `time`; `cause` is what the player last did, `hold` how long a note stays. */
export function track(figure: Figure | null, value: number, shownAtStart: boolean, startCause: string, time: number, cause: string, hold: number): Figure {
  if (!figure) return { value, shown: shownAtStart, delta: 0, cause: startCause, until: shownAtStart && startCause ? time + 6 : 0 }
  if (Math.abs(value - figure.value) < 0.005) return figure
  const fresh = time < figure.until && figure.cause === cause
  return { value, shown: true, delta: (fresh ? figure.delta : 0) + value - figure.value, cause, until: time + hold }
}

/** The note a figure shows now, or null: its change and what made it. */
export function noteOf(figure: Figure | null, time: number): { delta: number; cause: string } | null {
  if (!figure?.shown || time >= figure.until || (figure.delta === 0 && !figure.cause)) return null
  return { delta: figure.delta, cause: figure.cause }
}

/**
 * The notes the bar shows now: one for one purchase. A purchase moves cash and the score together; then
 * only the score says so, the cash just reads its new sum (fourth stranger: "-$6.0M building" twice, one
 * for cash and one for value, read as being charged twice).
 */
export function barNotes(cash: Figure | null, score: Figure | null, time: number): { cash: ReturnType<typeof noteOf>; score: ReturnType<typeof noteOf> } {
  const scoreNote = noteOf(score, time)
  const cashNote = noteOf(cash, time)
  const same = scoreNote !== null && cashNote !== null && scoreNote.cause === cashNote.cause
  return { cash: same ? null : cashNote, score: scoreNote }
}
