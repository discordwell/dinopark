/**
 * What lies in the inbox (R442): letters, offers, stamps, what the people who run a place would like. Two sorts. What stands is so in the park as long as it is given
 * here, each frame anew, and is gone when it is done or answered. What was posted is told once: it stays until he has opened it, however long that takes, and
 * two months after that. Nothing here opens by itself, slows the clock or runs out unseen.
 */
export interface Answer {
  /** Handed back by a press. */
  readonly what: string
  readonly says: string
  /** What cannot be undone asks once, by these words. */
  readonly sure?: string
  /** Why it cannot be pressed now, as attributes (builder/no.ts). */
  readonly no?: string
}
export interface Letter {
  /** One and the same letter for as long as this is the same. */
  readonly key: string
  readonly from: string
  readonly says: string
  /** At its right: what it brings, or how far it is. */
  readonly pays?: string
  /** Its picture, as html. */
  readonly picture?: string
  /** What is read of it besides once it is open, as html. */
  readonly whole?: string
  readonly answers?: readonly Answer[]
  /** A press on it leads to where it is done. */
  readonly goes?: true
}
/** A posted one, with what is to happen as it is opened first. */
export interface Post extends Letter {
  readonly opened?: () => void
}
export interface Lying extends Letter {
  readonly fresh: boolean
  readonly open: boolean
}

/** Months a posted letter lies there after it was read. */
export const KEPT_MONTHS = 2

export interface Inbox {
  /** What stands now, the first first; and the month it is. */
  stands(all: readonly Letter[], month: number): void
  post(p: Post): void
  /** Opened, or shut again. */
  press(key: string): void
  /** The window is open or not: what is seen in it is no longer new once it is shut again. */
  looks(on: boolean): void
  unread(): number
  /** The unread first, then the newest; in the order it had as the window was opened, for as long as he looks: a letter pressed stays under his hand, and what comes meanwhile lies on top. */
  list(): readonly Lying[]
  /** How many have come since this was asked last. */
  came(): number
}

export function createInbox(): Inbox {
  interface Row { letter: Post; readonly stands: boolean; readonly nth: number; fresh: boolean; readMonth: number | null }
  const rows = new Map<string, Row>()
  let nth = 0, now = 0, news = 0, open: string | null = null, first = true, looked: readonly string[] | null = null
  const sorted = (): Row[] => [...rows.values()].sort((a, b) => Number(b.fresh) - Number(a.fresh) || b.nth - a.nth)
  const seen = (r: Row): void => { if (r.fresh) { r.fresh = false; r.readMonth = now } }
  return {
    stands(all, month) {
      now = month
      const keys = new Set(all.map((l) => l.key))
      for (const [key, r] of rows) if (r.stands ? !keys.has(key) : r.readMonth !== null && now - r.readMonth > KEPT_MONTHS) rows.delete(key)
      for (const letter of all) {
        const r = rows.get(letter.key)
        if (r) r.letter = letter
        else {
          rows.set(letter.key, { letter, stands: true, nth: nth++, fresh: true, readMonth: null })
          // What stood there as the game was opened has not come just now.
          if (!first) news++
        }
      }
      if (open !== null && !rows.has(open)) open = null
      first = false
    },
    post(p) {
      rows.set(p.key, { letter: p, stands: false, nth: nth++, fresh: true, readMonth: null })
      news++
    },
    press(key) {
      const r = rows.get(key)
      if (!r) return
      open = open === key ? null : key
      if (open === null) return
      const { opened } = r.letter
      if (opened && r.readMonth === null) opened()
      seen(r)
      r.readMonth ??= now
    },
    looks(on) {
      if (on) { looked = sorted().map((r) => r.letter.key); return }
      looked = null
      open = null
      // A posted one that does something as it is opened stays new until it is.
      for (const r of rows.values()) if (!r.letter.opened) seen(r)
    },
    unread: () => [...rows.values()].filter((r) => r.fresh).length,
    list: () => (looked ? sorted().sort((a, b) => looked!.indexOf(a.letter.key) - looked!.indexOf(b.letter.key)) : sorted()).map((r) => ({ ...r.letter, fresh: r.fresh, open: r.letter.key === open })),
    came() { const n = news; news = 0; return n },
  }
}
