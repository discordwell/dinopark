/**
 * The assistant on the island (07 section 2: "One new thing at a time: a line due while another is up waits for it,
 * and a line leaves at the month's end or on a click"). Each line is said once, when it first comes due, and can be
 * ignored. A line up long enough to have been read (ISLAND_LOOK.lineSecondsPerWord) gives way to the next one due, so a
 * player who acts at once is not held behind the landing's long line for a month.
 */
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'

/** A line due: said by the assistant, or by the hunter the month he comes (07 section 8). */
export interface Line { readonly id: string; readonly text: string; readonly who?: 'hunter' }

export interface Lines {
  readonly said: readonly string[]
  readonly waiting: readonly Line[]
  readonly up: { readonly line: Line; readonly since: number } | null
  readonly time: number
}

export const noLines: Lines = { said: [], waiting: [], up: null, time: 0 }

const readFor = (l: Line): number => Math.max(ISLAND_LOOK.lineLeastSeconds, l.text.split(/\s+/).length * ISLAND_LOOK.lineSecondsPerWord)

/** The next waiting line up, when none is, or when the one up has been read and another waits. */
function settle(s: Lines): Lines {
  if (!s.waiting.length) return s
  if (s.up && s.time - s.up.since < readFor(s.up.line)) return s
  const [next, ...rest] = s.waiting
  return { ...s, waiting: rest, up: { line: next!, since: s.time } }
}

/** A line comes due: said once, ever; it waits while another is up. */
export function due(s: Lines, line: Line): Lines {
  if (s.said.includes(line.id)) return s
  return settle({ ...s, said: [...s.said, line.id], waiting: [...s.waiting, line] })
}

/** The line up is put away (a click on it, or the month's end); the next waiting one comes up. */
export function away(s: Lines): Lines {
  return settle({ ...s, up: null })
}

/** The month's end: the line up leaves once it has been up long enough to read (one come just before the end stays). */
export function monthEnd(s: Lines): Lines {
  return s.up && s.time - s.up.since >= readFor(s.up.line) ? away(s) : s
}

/**
 * A line no longer true is withdrawn: put away when up, dropped when still waiting (round five, frame 12: the crates'
 * line waited behind the landing's long line and came up at month two, after every crate was open).
 */
export function withdrawn(s: Lines, id: string): Lines {
  const waiting = s.waiting.filter((l) => l.id !== id)
  return s.up?.line.id === id ? away({ ...s, waiting }) : waiting.length === s.waiting.length ? s : { ...s, waiting }
}

export function linesAfter(s: Lines, seconds: number): Lines {
  return settle({ ...s, time: s.time + seconds })
}

/**
 * An island opened from a save: every line due so far counts as heard, none waits or is up (round four: a reload said
 * them all again, one after another, "Every zone gets a security rating" at month 16).
 */
export function heard(s: Lines): Lines {
  return { ...noLines, said: s.said, time: s.time }
}

/**
 * The rules' cut: nothing waits any more. Where the night takes the screen (`last` null) the line up stays as it was and
 * none is added, so nothing on the day's screen says a night follows (R185); on a page where nothing follows, `last` is
 * put up and stays (a click no longer puts it away: the screen's say handler is shut by the cut).
 */
export function atTheCut(s: Lines, last: Line | null): Lines {
  return { ...s, waiting: [], up: last ? { line: last, since: s.time } : s.up }
}
