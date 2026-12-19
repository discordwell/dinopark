/**
 * The island in a save (core round fourteen, step 4): an island at any month as text, and the text opened again to
 * the same island. The state is plain JSON, so the text is the state with a stamp, as the day's save is (save.ts,
 * src/game/app/fbSaving.ts): the format of this file, and the island's rules (every table in data/island.ts and
 * ISLAND_RULES_EDITION). A save with another stamp is refused whole, never half-opened. Pure: the shell passes the clock.
 * A save made in rounds 4 to 6 is the day's own and is left as it is (07's build order, step 10 says what becomes of it).
 */
import * as TABLES from '../data/island.ts'
import { ISLAND_MAP } from '../data/island.ts'
import { stampOf } from '../frontback/stamp.ts'
import type { Island } from './state.ts'

/** Bump when Island's shape changes, so a save of the old shape is refused instead of opened. */
export const ISLAND_SAVE_FORMAT = 1

/** This build's island rules. */
export const ISLAND_RULES_STAMP = stampOf(TABLES)

export type IslandSaveRefusal = 'unreadable' | 'otherFormat' | 'otherRules' | 'broken'

export type OpenedIsland =
  | { readonly ok: true; readonly island: Island; readonly savedAt: number }
  | { readonly ok: false; readonly refusal: IslandSaveRefusal }

/** The island as text, at any month, with the time it was saved (ms, the shell's clock). */
export const encodeIsland = (island: Island, savedAt: number): string =>
  JSON.stringify({ format: ISLAND_SAVE_FORMAT, rules: ISLAND_RULES_STAMP, savedAt, island })

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Opens a saved island; never throws. Refused: not a save, another format, other rules, or not an island. */
export function decodeIsland(text: string): OpenedIsland {
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    return { ok: false, refusal: 'unreadable' }
  }
  if (!isObject(file)) return { ok: false, refusal: 'unreadable' }
  if (file.format !== ISLAND_SAVE_FORMAT) return { ok: false, refusal: 'otherFormat' }
  if (file.rules !== ISLAND_RULES_STAMP) return { ok: false, refusal: 'otherRules' }
  const island = file.island
  // The same format and rules wrote the rest; these are what every rule reads first.
  const whole = typeof file.savedAt === 'number' && isObject(island) && Array.isArray(island.zones) && island.zones.length === ISLAND_MAP.w * ISLAND_MAP.h &&
    typeof island.month === 'number' && typeof island.cashM === 'number' && Array.isArray(island.history) && Array.isArray(island.crates)
  return whole ? { ok: true, island: island as unknown as Island, savedAt: file.savedAt as number } : { ok: false, refusal: 'broken' }
}
