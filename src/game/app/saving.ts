/**
 * Unit `shell`. The night's save in localStorage (src/core/save.ts writes and reads the text); the
 * builder's run is app/fbSaving.ts. Every
 * access can throw: a private window, site data turned off, a full quota. The game then plays on
 * without saving; `works` turns false and `onFail` is called once.
 * A headless page never opens this, so a scripted run neither reads nor writes storage.
 */
import type { GameState } from '../../contract/game.ts'
import { decodeSave, encodeSave, worthKeeping, type DecodedSave, type LayAgain } from '../../core/save.ts'

const RUN_KEY = 'dinopark.run'
/** The island day's island (app/islandDay.ts, core's encodeIsland), beside the zoo's run (fbSaving's ZOO_KEY). */
export const ISLAND_KEY = 'dinopark.island'
/** The island day's night (app/islandDay.ts), apart from the six rounds' night. */
export const ISLAND_NIGHT_KEY = 'dinopark.islandNight'
const PROBE_KEY = 'dinopark.probe'

function storage(): Storage | null {
  try {
    const store = window.localStorage
    store.setItem(PROBE_KEY, '1')
    store.removeItem(PROBE_KEY)
    return store
  } catch {
    return null
  }
}

export interface Saving {
  /** The save found when the page opened; null when there was none. One that did not decode is already removed. */
  readonly found: DecodedSave | null
  /** False when storage is blocked or has refused a write: the run then lives only in this page. */
  readonly works: boolean
  /** Saves the run, or removes the save when the run is not worth keeping: not yet begun, or ended. */
  save(game: GameState): void
  clear(): void
}

/** `key`: where the night is kept; the island day keeps its island's night apart from the six rounds' (round twenty-three). `lay`: how a save of the one night is laid again, on a page that opens it. */
export function openSaving(onFail: () => void, key = RUN_KEY, lay?: LayAgain): Saving {
  const store = storage()
  let works = store !== null
  const read = (): DecodedSave | null => {
    const text = store?.getItem(key) ?? null
    if (text === null) return null
    const decoded = decodeSave(text, lay)
    // Since round twelve the park is built by the new rules (app/fbGame.ts) and only the night is
    // saved here: a run saved in the old builder is refused in plain words (continue.ts) and removed.
    const found: DecodedSave = decoded.ok && decoded.game.act !== 'breach' ? { ok: false, reason: 'otherRules' } : decoded
    if (!found.ok) store?.removeItem(key)
    return found
  }
  const clear = (): void => {
    try {
      store?.removeItem(key)
    } catch {
      // Nothing to lose: the next write fails too and says so.
    }
  }
  return {
    found: read(),
    get works() {
      return works
    },
    save(game) {
      if (!store || !works) return
      if (!worthKeeping(game)) return clear()
      try {
        store.setItem(key, encodeSave(game, Date.now()))
      } catch {
        works = false
        onFail()
      }
    },
    clear,
  }
}
