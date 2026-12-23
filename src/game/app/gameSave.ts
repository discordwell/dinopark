/**
 * The one save of the whole game in this browser's storage (R313), by where the player is: his zoo with its closing year and its
 * last card, his island, or the night on it. Each place keeps all it needs and nothing of the place before, so there is never a
 * second save to disagree with it. What an island or a night is written as is theirs (core/keep/isleKeep.ts, core/save.ts): here they are
 * text, and nothing of either is loaded with the page. All of it outlives an update (R337): how is core/keep/keep.ts's to say.
 *
 * Every access can throw (a private window, site data off, a full quota): the game then plays on without saving, `works` turns
 * false and `onFail` is called once.
 */
import type { ZooKept } from '../../core/keep/zooKeep.ts'
import type { RunLog } from '../../core/running/step.ts'

const KEY = 'dinopark.game'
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
  /** The island at its cut, which the morning after goes on from, and `encodeSave`'s text of the night. */
  | { readonly at: 'night'; readonly isle: string; readonly night: string }
/** And what a file may hold besides: a zoo from before FORMAT 2, its log and the stamp of the rules it was made under. */
export type Left = Stands | { readonly at: 'zoo'; readonly log: RunLog; readonly rules: unknown }

export type Found = { readonly ok: true; readonly stands: Left; readonly savedAt: number } | { readonly ok: false }

export interface GameSave {
  /** What the page found as it opened; null when there was none. One that is no save at all is already put aside. */
  readonly found: Found | null
  /** An older game's save lies in this browser. */
  readonly older: boolean
  /** False when storage is blocked or has refused a write: the run then lives only in this page. */
  readonly works: boolean
  put(stands: Stands): void
  clear(): void
  /** What was found cannot be opened: out of the way of the new game, and not lost. */
  putAside(): void
}

export const encodeGame = (stands: Stands, savedAt: number): string => JSON.stringify({ game: FORMAT, savedAt, stands })

/** Never throws. What a zoo, an island or a night holds is asked when it is opened. */
export function decodeGame(text: string): Found {
  try {
    const { game, rules, savedAt, stands } = JSON.parse(text) as { game?: unknown; rules?: unknown; savedAt?: unknown; stands?: { at?: unknown; isle?: unknown; night?: unknown; zoo?: Partial<ZooKept>; log?: Partial<RunLog> } }
    if ((game !== FORMAT && game !== 1) || typeof savedAt !== 'number' || !stands) return { ok: false }
    if (stands.at === 'zoo' && game === 1) return Array.isArray(stands.log?.entries) ? { ok: true, stands: { at: 'zoo', log: stands.log as RunLog, rules }, savedAt } : { ok: false }
    const fits = stands.at === 'zoo' ? typeof stands.zoo?.run === 'object' : typeof stands.isle === 'string' && (stands.at === 'island' || (stands.at === 'night' && typeof stands.night === 'string'))
    return fits ? { ok: true, stands: stands as Stands, savedAt } : { ok: false }
  } catch {
    return { ok: false }
  }
}

/** The island of the game saved in this browser, for the test page: read, and nothing written. */
export function islandKept(): string | null {
  try {
    const text = window.localStorage.getItem(KEY)
    const found = text === null ? null : decodeGame(text)
    return found?.ok && found.stands.at !== 'zoo' ? found.stands.isle : null
  } catch {
    return null
  }
}

export function openGameSave(onFail: () => void): GameSave {
  let store: Storage | null = null
  let text: string | null = null
  let older = false
  let works = true
  try {
    store = window.localStorage
    text = store.getItem(KEY)
    older = OLDER.some((k) => store!.getItem(k) !== null)
  } catch {
    works = false
  }
  const attempt = (write: (s: Storage) => void): void => {
    if (!store || !works) return
    try {
      write(store)
    } catch {
      works = false
      onFail()
    }
  }
  const found = text === null ? null : decodeGame(text)
  const putAside = (): void => {
    if (text === null || !store) return
    // One too large to be had twice is let go before the new game is kept from being saved.
    try { store.removeItem(KEY); store.setItem(ASIDE, text) } catch { /* it is gone, then */ }
  }
  if (found?.ok === false) putAside()
  if (!works) onFail()
  return {
    found,
    older,
    get works() { return works },
    put: (stands) => attempt((s) => s.setItem(KEY, encodeGame(stands, Date.now()))),
    clear: () => attempt((s) => s.removeItem(KEY)),
    putAside,
  }
}
