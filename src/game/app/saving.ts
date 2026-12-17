/**
 * Unit `shell`. The run's save in localStorage (src/core/save.ts writes and reads the text). Every
 * access can throw: a private window, site data turned off, a full quota. The game then plays on
 * without saving; `works` turns false and `onFail` is called once.
 * A headless page never opens this, so a scripted run neither reads nor writes storage.
 */
import type { GameState } from '../../contract/game.ts'
import { decodeSave, encodeSave, type DecodedSave } from '../../core/save.ts'

const RUN_KEY = 'dinopark.run'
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
  /** Saves the run, or removes the save once the run has ended. */
  save(game: GameState): void
  clear(): void
}

export function openSaving(onFail: () => void): Saving {
  const store = storage()
  let works = store !== null
  const read = (): DecodedSave | null => {
    const text = store?.getItem(RUN_KEY) ?? null
    if (text === null) return null
    const found = decodeSave(text)
    if (!found.ok) store?.removeItem(RUN_KEY)
    return found
  }
  const clear = (): void => {
    try {
      store?.removeItem(RUN_KEY)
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
      if (game.act === 'ending') return clear()
      try {
        store.setItem(RUN_KEY, encodeSave(game, Date.now()))
      } catch {
        works = false
        onFail()
      }
    },
    clear,
  }
}
