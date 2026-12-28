/**
 * The three games this browser keeps (R313, R337), each in one save, by where the player is in it: his zoo with its closing year and its
 * last card, his island, or the night on it. Each place keeps all it needs and nothing of the place before, so there is never a second save of a
 * game to disagree with it. What an island or a night is written as is theirs (core/keep/isleKeep.ts, nightKeep.ts): here they are text, and nothing
 * of either is loaded with the page. All of it outlives an update: how is core/keep/keep.ts's to say. Beside each lies its photograph and the
 * line that says where it stands, so that the title and the list of games open none of them to show them.
 *
 * Every access can throw (a private window, site data off, a full quota): the game then plays on without saving, `works` turns
 * false and `onFail` is called once.
 */
import type { ZooKept } from '../../core/keep/zooKeep.ts'
import type { RunLog } from '../../core/running/step.ts'

export type Slot = 1 | 2 | 3
export const SLOTS: readonly Slot[] = [1, 2, 3]
/** The first is where the one game was kept before there were three. */
const keyOf = (n: Slot): string => (n === 1 ? 'dinopark.game' : `dinopark.game.${n}`)
const picturesOf = (n: Slot): string => `dinopark.picture.${n}`
const keepsakeOf = (n: Slot): string => `dinopark.keepsake.${n}`
const wallOf = (n: Slot): string => `dinopark.wall.${n}`
/** The photograph of the last day of his own on the island (R388). */
const ownDayOf = (n: Slot): string => `dinopark.ownday.${n}`
/** The picture the town sends of the zoo he left (R420), from the gate's shutting till the morning it comes; then it hangs on the wall. */
const leftOf = (n: Slot): string => `dinopark.left.${n}`
/** The letters of his inbox, and what he has read of it (src/game/bar/inbox.ts says how, and what of it is good). */
const inboxOf = (n: Slot): string => `dinopark.inbox.${n}`
/** All that lies beside a game, and goes with it. */
const BESIDE = [picturesOf, keepsakeOf, ownDayOf, wallOf, leftOf, inboxOf]
/** The game played last. */
const LAST = 'dinopark.last'
/** What was found and could not be opened lies here, the last of it, for a version that can. */
const ASIDE = 'dinopark.game.aside'
/** 2: a zoo as it stands. 1 was a zoo's log alone, under the stamp of its rules. */
const FORMAT = 2
/** Where the games before this one kept theirs. Nothing here reads, writes or removes them. */
const OLDER = ['dinopark.run', 'dinopark.builder', 'dinopark.running'] as const

/** Where the game was left. */
export type Stands =
  | { readonly at: 'zoo'; readonly zoo: ZooKept }
  /** `encodeIsle`'s text. */
  | { readonly at: 'island'; readonly isle: string }
  /** The island at its cut, which the morning after goes on from, and `encodeNight`'s text of the night. */
  | { readonly at: 'night'; readonly isle: string; readonly night: string }
/** And what a file may hold besides: a zoo from before FORMAT 2, its log and the stamp of the rules it was made under. */
export type Left = Stands | { readonly at: 'zoo'; readonly log: RunLog; readonly rules: unknown }
/** What is said of a game without opening it: where it stands, and who came to it. Absent in one from before it was kept. */
export interface Says { readonly where: string; readonly guests?: string }
/** Two photographs, as data addresses: as he saw it last, and the whole of it. */
export interface Photo { readonly seen: string; readonly whole: string }
/** The photograph of the town's last day (R382), as a data address, and what is written under it. It goes with the game from the zoo to the island. */
export interface Keepsake { readonly url: string; readonly says: string; /** Where on the island he has stood it, metres of an area (D295; which areas there are the island knows); absent: it hangs where it was hung first. */ readonly at?: { readonly area: string; readonly x: number; readonly z: number }; /** That of a day of his own: it has been hung on his wall as well (D325), and is not hung there again if he takes it down. */ readonly walled?: true }
/** A picture he took of his island and hung on the nurse's wall (R400), as a data address; what he wrote under it, or nothing; and the island's day. */
export interface Hung { readonly url: string; readonly says: string; readonly day: number }

export type Found = { readonly ok: true; readonly stands: Left; readonly savedAt: number; readonly says?: Says } | { readonly ok: false }

/** One of the three. */
export interface Game {
  readonly n: Slot
  readonly stands: Left
  readonly savedAt: number
  readonly says: Says | undefined
  readonly photo: Photo | null
}
/** The one that is played: everything it writes is its own. */
export interface GameSave {
  readonly n: Slot
  readonly works: boolean
  put(stands: Stands, says?: Says): void
  picture(photo: Photo): void
  /** The photograph he took along, or null; and one taken now, or none any more. */
  readonly keepsake: Keepsake | null
  keeps(k: Keepsake | null): void
  /** And the one of the last day of his own, on the island. */
  readonly ownDay: Keepsake | null
  /** The pictures on his wall, in their order. */
  readonly wall: readonly Hung[]
  /** All that hang there now. False: there is no room for them, and the wall is as it was. */
  hangs(all: readonly Hung[]): boolean
  keepsOwnDay(k: Keepsake): void
  /** The town's picture while it has not come yet, or null. */
  readonly left: Keepsake | null
  keepsLeft(k: Keepsake | null): void
  /** His inbox as it was kept last, or null where none was. */
  readonly inbox: string | null
  keepsInbox(text: string | null): void
}
export interface Games {
  /** In their places; null where there is none. Read afresh at each call. */
  all(): readonly (Game | null)[]
  /** The one played last, or the newest there is. */
  last(): Game | null
  /** The place that is played in, whether or not there is a game in it yet. */
  readonly lastPlace: Slot
  /** An older game's save lies in this browser. */
  readonly older: boolean
  /** Something lay in the last one's place that is no game at all. */
  readonly spoilt: boolean
  /** False when storage is blocked or has refused a write: a game then lives only in this page. */
  readonly works: boolean
  play(n: Slot): GameSave
  /** Thrown away for good. */
  clear(n: Slot): void
  /** It cannot be opened: out of the way of a new game, and not lost. */
  putAside(n: Slot): void
  /** A game as the text of a file, and one put in a place from such a text; false where it is none. */
  file(n: Slot): string | null
  putIn(n: Slot, text: string): boolean
}

export const encodeGame = (stands: Stands, savedAt: number, says?: Says): string => JSON.stringify({ game: FORMAT, savedAt, ...(says ? { says } : {}), stands })

/** Never throws. What a zoo, an island or a night holds is asked when it is opened. */
export function decodeGame(text: string): Found {
  try {
    const { game, rules, savedAt, stands, says } = JSON.parse(text) as { game?: unknown; rules?: unknown; savedAt?: unknown; says?: Says; stands?: { at?: unknown; isle?: unknown; night?: unknown; zoo?: Partial<ZooKept>; log?: Partial<RunLog> } }
    if ((game !== FORMAT && game !== 1) || typeof savedAt !== 'number' || !stands) return { ok: false }
    const said = typeof says?.where === 'string' ? { says: { where: says.where, ...(typeof says.guests === 'string' ? { guests: says.guests } : {}) } } : {}
    if (stands.at === 'zoo' && game === 1) return Array.isArray(stands.log?.entries) ? { ok: true, stands: { at: 'zoo', log: stands.log as RunLog, rules }, savedAt } : { ok: false }
    const fits = stands.at === 'zoo' ? typeof stands.zoo?.run === 'object' : typeof stands.isle === 'string' && (stands.at === 'island' || (stands.at === 'night' && typeof stands.night === 'string'))
    return fits ? { ok: true, stands: stands as Stands, savedAt, ...said } : { ok: false }
  } catch {
    return { ok: false }
  }
}

const isPicture = (v: unknown): v is string => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)
const photoOf = (text: string | null): Photo | null => {
  try { const p = JSON.parse(text ?? 'null') as Photo | null; return p && isPicture(p.seen) && isPicture(p.whole) ? { seen: p.seen, whole: p.whole } : null } catch { return null }
}

const keepsakeIn = (text: string | null): Keepsake | null => {
  try { const k = JSON.parse(text ?? 'null') as Keepsake | null; return k && isPicture(k.url) && typeof k.says === 'string' ? { url: k.url, says: k.says, ...(isPlace(k.at) ? { at: { area: k.at.area, x: k.at.x, z: k.at.z } } : {}), ...(k.walled === true ? { walled: true as const } : {}) } : null } catch { return null }
}
const isPlace = (at: Keepsake['at']): at is NonNullable<Keepsake['at']> => typeof at === 'object' && at !== null && typeof at.area === 'string' && Number.isFinite(at.x) && Number.isFinite(at.z)

const wallIn = (text: string | null): Hung[] => {
  try { const all = JSON.parse(text ?? '[]') as unknown; return Array.isArray(all) ? (all as Hung[]).filter((h) => isPicture(h?.url) && typeof h.says === 'string' && typeof h.day === 'number').map((h) => ({ url: h.url, says: h.says, day: h.day })) : [] } catch { return [] }
}

/** The island of the game played last in this browser, for the test page: read, and nothing written. */
export function islandKept(): string | null {
  const last = openGames(() => {}).last()
  return last && last.stands.at !== 'zoo' ? last.stands.isle : null
}

export function openGames(onFail: () => void): Games {
  let store: Storage | null = null
  let works = true
  let older = false
  let spoilt = false
  try {
    store = window.localStorage
    older = OLDER.some((k) => store!.getItem(k) !== null)
  } catch {
    works = false
  }
  const read = (key: string): string | null => { try { return store?.getItem(key) ?? null } catch { return null } }
  const attempt = (write: (s: Storage) => void): void => {
    if (!store || !works) return
    try {
      write(store)
    } catch {
      works = false
      onFail()
    }
  }
  const game = (n: Slot): Game | null => {
    const text = read(keyOf(n)), found = text === null ? null : decodeGame(text)
    return found?.ok ? { n, stands: found.stands, savedAt: found.savedAt, says: found.says, photo: photoOf(read(picturesOf(n))) } : null
  }
  const all = (): readonly (Game | null)[] => SLOTS.map(game)
  /** Thrown away while its page was still up, which would write it down once more as it goes. */
  const cleared = new Set<Slot>()
  const putAside = (n: Slot): void => {
    const text = read(keyOf(n))
    if (text === null) return
    // One too large to be had twice is let go before the new game is kept from being saved.
    try { store!.removeItem(keyOf(n)); for (const of of BESIDE) store!.removeItem(of(n)); store!.setItem(ASIDE, text) } catch { /* it is gone, then */ }
  }
  // What is no save at all makes room at once.
  for (const n of SLOTS) if (read(keyOf(n)) !== null && game(n) === null) { spoilt = true; putAside(n) }
  if (!works) onFail()
  return {
    all, older, spoilt,
    get lastPlace() { return SLOTS.find((n) => String(n) === read(LAST)) ?? 1 },
    get works() { return works },
    last() {
      const there = all().filter((g) => g !== null), n = Number(read(LAST))
      return there.find((g) => g.n === n) ?? there.sort((a, b) => b.savedAt - a.savedAt)[0] ?? null
    },
    play(n) {
      cleared.delete(n)
      attempt((s) => s.setItem(LAST, String(n)))
      return {
        n,
        get works() { return works },
        put: (stands, says) => cleared.has(n) ? undefined : attempt((s) => s.setItem(keyOf(n), encodeGame(stands, Date.now(), says))),
        // A picture that finds no room is no reason to say that nothing is saved.
        picture: (photo) => { try { if (works && !cleared.has(n)) store?.setItem(picturesOf(n), JSON.stringify(photo)) } catch { /* the last one stays */ } },
        get keepsake() { return keepsakeIn(read(keepsakeOf(n))) },
        keeps: (k) => { try { if (k === null) store?.removeItem(keepsakeOf(n)); else if (works && !cleared.has(n)) store?.setItem(keepsakeOf(n), JSON.stringify(k)) } catch { /* it lives in this page alone, then */ } },
        get ownDay() { return keepsakeIn(read(ownDayOf(n))) },
        keepsOwnDay: (k) => { try { if (works && !cleared.has(n)) store?.setItem(ownDayOf(n), JSON.stringify(k)) } catch { /* it lives in this page alone, then */ } },
        get left() { return keepsakeIn(read(leftOf(n))) },
        keepsLeft: (k) => { try { if (k === null) store?.removeItem(leftOf(n)); else if (works && !cleared.has(n)) store?.setItem(leftOf(n), JSON.stringify(k)) } catch { /* it lives in this page alone, then */ } },
        get inbox() { return read(inboxOf(n)) },
        keepsInbox: (text) => { try { if (text === null) store?.removeItem(inboxOf(n)); else if (works && !cleared.has(n)) store?.setItem(inboxOf(n), text) } catch { /* it lives in this page alone, then */ } },
        get wall() { return wallIn(read(wallOf(n))) },
        hangs: (hung) => { if (!store || !works || cleared.has(n)) return true; try { if (hung.length) store.setItem(wallOf(n), JSON.stringify(hung)); else store.removeItem(wallOf(n)); return true } catch { return false } },
      }
    },
    clear: (n) => { cleared.add(n); attempt((s) => { s.removeItem(keyOf(n)); for (const of of BESIDE) s.removeItem(of(n)) }) },
    putAside,
    file(n) {
      const text = read(keyOf(n))
      return text === null ? null : JSON.stringify({ dinopark: 1, game: text, picture: photoOf(read(picturesOf(n))), keepsake: keepsakeIn(read(keepsakeOf(n))), ownDay: keepsakeIn(read(ownDayOf(n))), left: keepsakeIn(read(leftOf(n))), inbox: read(inboxOf(n)), wall: wallIn(read(wallOf(n))) })
    },
    putIn(n, text) {
      try {
        const file = JSON.parse(text) as { dinopark?: unknown; game?: unknown; picture?: unknown; keepsake?: unknown; ownDay?: unknown; left?: unknown; inbox?: unknown; wall?: unknown }
        if (file.dinopark !== 1 || typeof file.game !== 'string' || !decodeGame(file.game).ok) return false
        const picture = (of: unknown): Keepsake | null => keepsakeIn(JSON.stringify(of ?? null)), hung = wallIn(JSON.stringify(file.wall ?? null))
        const beside = [[picturesOf, photoOf(JSON.stringify(file.picture ?? null))], [keepsakeOf, picture(file.keepsake)], [ownDayOf, picture(file.ownDay)], [leftOf, picture(file.left)], [wallOf, hung.length ? hung : null]] as const
        attempt((s) => { s.setItem(keyOf(n), file.game as string); for (const [of, is] of beside) if (is) s.setItem(of(n), JSON.stringify(is)); else s.removeItem(of(n)); if (typeof file.inbox === 'string') s.setItem(inboxOf(n), file.inbox); else s.removeItem(inboxOf(n)) })
        return works
      } catch {
        return false
      }
    },
  }
}
