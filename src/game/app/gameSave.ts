/**
 * The one save of the whole game in this browser's storage (R313), by where the player is: his zoo with its closing year and its
 * last card, his island, or the night on it. Each place keeps all it needs and nothing of the place before, so there is never a
 * second save to disagree with it. What an island or a night is written as is theirs (core/areas/save.ts, core/save.ts): here they are
 * text, and nothing of either is loaded with the page.
 *
 * Every access can throw (a private window, site data off, a full quota): the game then plays on without saving, `works` turns
 * false and `onFail` is called once.
 */
import { RUN_RULES_STAMP, type RunLog } from '../../core/running/step.ts'

const KEY = 'dinopark.game'
/** Bump when what is kept changes its shape. */
const FORMAT = 1
/** Where the games before this one kept theirs. Nothing here reads, writes or removes them. */
const OLDER = ['dinopark.run', 'dinopark.builder', 'dinopark.running'] as const

/** Where the game was left. */
export type Stands =
  | { readonly at: 'zoo'; readonly log: RunLog }
  /** `encodeIsle`'s text. */
  | { readonly at: 'island'; readonly isle: string }
  /** The island at its cut, which the morning after goes on from, and `encodeSave`'s text of the night. */
  | { readonly at: 'night'; readonly isle: string; readonly night: string }

export type Found = { readonly ok: true; readonly stands: Stands; readonly savedAt: number } | { readonly ok: false }

export interface GameSave {
  /** What the page found as it opened; null when there was none. One that did not fit is already removed. */
  readonly found: Found | null
  /** An older game's save lies in this browser. */
  readonly older: boolean
  /** False when storage is blocked or has refused a write: the run then lives only in this page. */
  readonly works: boolean
  put(stands: Stands): void
  clear(): void
}

export const encodeGame = (stands: Stands, savedAt: number): string => JSON.stringify({ game: FORMAT, rules: stands.at === 'zoo' ? RUN_RULES_STAMP : undefined, savedAt, stands })

/** Never throws. An island's and a night's own rules are asked when they are opened. */
export function decodeGame(text: string): Found {
  try {
    const file = JSON.parse(text) as { game?: unknown; rules?: unknown; savedAt?: unknown; stands?: Partial<Record<'at' | 'isle' | 'night', unknown>> & { log?: Partial<RunLog> } }
    const { stands } = file
    if (file.game !== FORMAT || typeof file.savedAt !== 'number' || !stands) return { ok: false }
    const fits = stands.at === 'zoo' ? file.rules === RUN_RULES_STAMP && Array.isArray(stands.log?.entries) : typeof stands.isle === 'string' && (stands.at === 'island' || (stands.at === 'night' && typeof stands.night === 'string'))
    return fits ? { ok: true, stands: stands as Stands, savedAt: file.savedAt } : { ok: false }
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
  let found: Found | null = null
  let older = false
  let works = true
  try {
    store = window.localStorage
    const text = store.getItem(KEY)
    if (text !== null) found = decodeGame(text)
    if (found?.ok === false) store.removeItem(KEY)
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
  if (!works) onFail()
  return {
    found,
    older,
    get works() { return works },
    put: (stands) => attempt((s) => s.setItem(KEY, encodeGame(stands, Date.now()))),
    clear: () => attempt((s) => s.removeItem(KEY)),
  }
}
