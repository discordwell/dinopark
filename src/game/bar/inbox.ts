/**
 * What lies in the inbox (R442): letters, offers, stamps, what the people who run a place would like. Two sorts. What stands is so in the park as long as it is given
 * here, each frame anew, and is gone when it is done or answered. What was posted is told once: it stays until he has opened it, however long that takes, and
 * two months after that. Nothing here opens by itself, slows the clock or runs out unseen. What was posted, and what he has read of the rest, is kept with the game.
 */
export interface Answer {
  /** Handed back by a press. */
  readonly what: string
  readonly says: string
  /** How many more guests a month it brings: behind the words, with the bar's own sign for guests. */
  readonly guests?: number
  /** What cannot be undone asks once, by these words. */
  readonly sure?: string
  /** Why it cannot be pressed now, as attributes (builder/no.ts). */
  readonly no?: string
}
/** A letter that is posted, plain words and names and no html, for it is kept in a file that may come from anywhere. */
export interface Plain {
  /** One and the same letter for as long as this is the same. */
  readonly key: string
  readonly from: string
  readonly says: string
  /** At its right: what it brings, or how far it is. */
  readonly pays?: string
  /** Whose seal it has (running/hud.ts sealOf). */
  readonly mark?: string
  /** What is read of it besides once it is open, a paragraph each; and a photograph that came with it, as a data address. */
  readonly text?: readonly { readonly head?: string; readonly says: string }[]
  readonly image?: string
  /** A press on it leads to where it is done. */
  readonly goes?: true
}
/** One that stands may be drawn by who gives it, and may be answered. */
export interface Letter extends Plain {
  /** It is agreed and asks for nothing more: it lies below all the others under a heading of its own, is never new and cannot be pressed. With a tick among them it was still taken for something to be done (42, 43, 54 of the strangers' pictures, 2026-12-29). */
  readonly agreed?: true
  /** Its picture, and more to read, as html. */
  readonly picture?: string
  readonly whole?: string
  readonly answers?: readonly Answer[]
  /** It is a cover and has nothing more to read: a press on it is this answer, and opens the letter of the key `then` once that is there (a34 of the fifteen jobs, 2026-12-29: the press unfolded the same sentence over a button "Open"). */
  readonly opens?: { readonly what: string; readonly then: string }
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
  /** `opened`: what is to happen as it is opened first, on this page. One that stands or lies there already by this key is the same letter in other words: no new one, and read if it was. */
  post(p: Plain, opened?: () => void): void
  /** Opened, or shut again. */
  press(key: string): void
  /** The window is open or not: what was before his eyes in it (`sees`) is no longer new once it is shut again. */
  looks(on: boolean): void
  /** These lie before his eyes now. */
  sees(keys: readonly string[]): void
  unread(): number
  /** The unread first, then the newest; in the order it had as the window was opened, for as long as he looks: a letter pressed stays under his hand, and what comes meanwhile lies on top. What is agreed is always the last. */
  list(): readonly Lying[]
  /** How many have come since this was asked last. */
  came(): number
}

/** Letters of a kept inbox past which its photographs are left out: the game itself needs the room. */
const ROOM = 300_000
interface Kept { readonly seen: readonly string[]; readonly posted: readonly (Plain & { /** Months it lies there yet; absent: it was not read. */ readonly left?: number })[] }

const isText = (v: unknown): v is string => typeof v === 'string'
const isPicture = (v: unknown): v is string => isText(v) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)
/** What was kept, whatever is in the file: a letter that is none is left out. Null where nothing was ever kept. */
export function openKept(text: string | null): Kept | null {
  if (text === null) return null
  try {
    const { seen, posted } = JSON.parse(text) as { seen?: unknown; posted?: unknown }
    return {
      seen: Array.isArray(seen) ? seen.filter(isText) : [],
      posted: (Array.isArray(posted) ? (posted as Partial<Kept['posted'][number]>[]) : []).flatMap((p) => !isText(p?.key) || !isText(p.from) || !isText(p.says) ? [] : [{
        key: p.key, from: p.from, says: p.says, ...(isText(p.pays) ? { pays: p.pays } : {}), ...(isText(p.mark) ? { mark: p.mark } : {}), ...(isPicture(p.image) ? { image: p.image } : {}), ...(p.goes === true ? { goes: true as const } : {}),
        ...(Array.isArray(p.text) ? { text: p.text.flatMap((t) => (isText(t?.says) ? [{ says: t.says, ...(isText(t.head) ? { head: t.head } : {}) }] : [])) } : {}), ...(typeof p.left === 'number' && Number.isFinite(p.left) ? { left: p.left } : {}),
      }]),
    }
  } catch {
    return { seen: [], posted: [] }
  }
}

/** `kept`: what `keep` was given last, on a page before this one. */
export function createInbox(kept: string | null = null, keep: (text: string) => void = () => {}): Inbox {
  interface Row { letter: Letter; readonly stands: boolean; readonly nth: number; fresh: boolean; readMonth: number | null; opened: (() => void) | undefined }
  const rows = new Map<string, Row>(), was = openKept(kept), seenThen = new Set(was?.seen)
  let nth = 0, now = 0, news = 0, open: string | null = null, first = true, looked: readonly string[] | null = null
  /** What has lain before his eyes since the window was opened. Three newcomers of 2027-01-02 pressed the letters while the morning held the window back, pressed again, and all of them counted as read. */
  const before = new Set<string>()
  const sorted = (): Row[] => [...rows.values()].sort((a, b) => Number(b.fresh) - Number(a.fresh) || b.nth - a.nth)
  const seen = (r: Row): void => { if (r.fresh) { r.fresh = false; r.readMonth = now } }
  const written = (images: boolean): string => JSON.stringify({
    seen: [...rows.values()].filter((r) => r.stands && !r.fresh).map((r) => r.letter.key),
    posted: [...rows.values()].filter((r) => !r.stands).map(({ letter: { key, from, says, pays, mark, text, image, goes }, readMonth }) => ({ key, from, says, pays, mark, text, ...(images ? { image } : {}), goes, ...(readMonth === null ? {} : { left: KEPT_MONTHS - (now - readMonth) }) })),
  } satisfies { [K in keyof Kept]: unknown })
  const keeps = (): void => { const all = written(true); keep(all.length > ROOM ? written(false) : all) }
  return {
    stands(all, month) {
      now = month
      // Those kept come back as the month is known.
      if (first) for (const { left, ...letter } of was?.posted ?? []) rows.set(letter.key, { letter, stands: false, nth: nth++, fresh: left === undefined, readMonth: left === undefined ? null : now - KEPT_MONTHS + left, opened: undefined })
      const keys = new Set(all.map((l) => l.key))
      for (const [key, r] of rows) if (r.stands ? !keys.has(key) : r.readMonth !== null && now - r.readMonth > KEPT_MONTHS) rows.delete(key)
      for (const letter of all) {
        const r = rows.get(letter.key)
        if (r) { r.letter = letter; if (letter.agreed) r.fresh = false } else {
          rows.set(letter.key, { letter, stands: true, nth: nth++, fresh: !letter.agreed && !(first && seenThen.has(letter.key)), readMonth: null, opened: undefined })
          // What stood there as the game was opened has not come just now, nor has what he has just agreed to.
          if (!first && !letter.agreed) news++
        }
      }
      if (open !== null && !rows.has(open)) open = null
      first = false
    },
    post(p, opened) {
      const was = rows.get(p.key)
      rows.set(p.key, was ? { ...was, letter: p, stands: false, readMonth: was.fresh ? null : was.readMonth ?? now } : { letter: p, stands: false, nth: nth++, fresh: true, readMonth: null, opened })
      if (!was) news++
      keeps()
    },
    press(key) {
      const r = rows.get(key)
      if (!r) return
      open = open === key ? null : key
      if (open === null) return
      r.opened?.()
      r.opened = undefined
      seen(r)
      r.readMonth ??= now
      keeps()
    },
    looks(on) {
      if (on) { looked = sorted().map((r) => r.letter.key); before.clear(); return }
      looked = null
      open = null
      // One that has more to it than its line stays new until it is opened.
      for (const r of rows.values()) if (before.has(r.letter.key) && (r.stands || (!r.letter.text?.length && !r.letter.image))) seen(r)
      keeps()
    },
    sees(these) { for (const key of these) before.add(key) },
    unread: () => [...rows.values()].filter((r) => r.fresh).length,
    list: () => (looked ? sorted().sort((a, b) => looked!.indexOf(a.letter.key) - looked!.indexOf(b.letter.key)) : sorted()).sort((a, b) => Number(a.letter.agreed === true) - Number(b.letter.agreed === true)).map((r) => ({ ...r.letter, fresh: r.fresh, open: r.letter.key === open })),
    came() { const n = news; news = 0; return n },
  }
}
