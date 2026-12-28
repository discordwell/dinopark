/**
 * How long one of the owner's own lines stands over the bar (core/data/advisor.ts OWNER_LINES). On the live page of 2026-12-28 hardly anybody saw the first of them: its time ran under the game's name, a press
 * that was meant for the name took it away, and what was left of it stood three and a half seconds, for 31 words. So its time runs only while it is seen, and a press counts only once it has stood for a moment.
 */
export const OWN_LINE = {
  /** Seconds it has to have stood before a press takes it away: the one before was meant for something else. */
  press: 1,
  /** Words read in a second, and the least it stands. */
  words: 3, least: 4,
} as const

/** Seconds it stands by itself. The first of all (`waits`) stands till he presses, however long that is. */
export const staysFor = (text: string, waits: boolean): number => (waits ? Infinity : Math.max(OWN_LINE.least, text.split(/\s+/).length / OWN_LINE.words))

export interface OwnLine {
  /** The line there is to say, or none; the same one again goes on as it was. */
  tell(line: { readonly text: string; readonly waits: boolean; readonly close: () => void } | null): void
  /** There is one, seen or not: nobody else speaks. */
  text(): string | null
  /** `seen`: nothing lies over it. */
  frame(seconds: number, seen: boolean): void
  /** He has pressed something. */
  press(): void
}
export function createOwnLine(): OwnLine {
  let now: { readonly text: string; readonly stays: number; readonly close: () => void; up: number } | null = null
  const goes = (): void => { const was = now; now = null; was?.close() }
  return {
    tell(line) { now = line && (now?.text === line.text ? { ...now, close: line.close } : { text: line.text, stays: staysFor(line.text, line.waits), close: line.close, up: 0 }) },
    text: () => now?.text ?? null,
    frame(seconds, seen) { if (now && seen && (now.up += seconds) >= now.stays) goes() },
    press() { if (now && now.up >= OWN_LINE.press) goes() },
  }
}
