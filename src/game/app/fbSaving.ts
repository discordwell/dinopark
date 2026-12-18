/**
 * The builder's run in localStorage: the list of what the player did (fbFlow's FbRun), replayed on a
 * reload. Stamped with the new core's tables, so a run made under other numbers is refused rather
 * than replayed into another park. Every access can throw (a private window, site data off, a full
 * quota): the game then plays on without saving, `works` turns false and `onFail` is called once.
 * The night's save is app/saving.ts; the cut clears this one.
 */
import * as FRONT_BACK from '../../core/data/frontBack.ts'
import { rulesStamp } from '../../core/save.ts'
import type { FbRun } from '../../core/view/fbFlow.ts'

const KEY = 'dinopark.builder'
const FORMAT = 1
const RULES = rulesStamp(FRONT_BACK)

export type FbFound = { readonly ok: true; readonly run: FbRun; readonly savedAt: number } | { readonly ok: false }

export interface FbSaving {
  /** The run found when the page opened; null when there was none. One that did not fit is already removed. */
  readonly found: FbFound | null
  readonly works: boolean
  save(run: FbRun): void
  clear(): void
}

/** Reads a saved builder run; never throws. */
export function decodeFbRun(text: string): FbFound {
  try {
    const file = JSON.parse(text) as { format?: unknown; rules?: unknown; savedAt?: unknown; run?: { seed?: unknown; steps?: unknown } }
    if (file.format !== FORMAT || file.rules !== RULES || typeof file.savedAt !== 'number') return { ok: false }
    if (typeof file.run?.seed !== 'number' || !Array.isArray(file.run.steps)) return { ok: false }
    return { ok: true, run: file.run as FbRun, savedAt: file.savedAt }
  } catch {
    return { ok: false }
  }
}

export const encodeFbRun = (run: FbRun, savedAt: number): string => JSON.stringify({ format: FORMAT, rules: RULES, savedAt, run })

export function openFbSaving(onFail: () => void): FbSaving {
  let store: Storage | null = null
  try {
    store = window.localStorage
  } catch {
    store = null
  }
  let works = store !== null
  const clear = (): void => {
    try {
      store?.removeItem(KEY)
    } catch {
      // The next write fails too and says so.
    }
  }
  let found: FbFound | null = null
  try {
    const text = store?.getItem(KEY) ?? null
    if (text !== null) {
      found = decodeFbRun(text)
      if (!found.ok) clear()
    }
  } catch {
    works = false
  }
  return {
    found,
    get works() {
      return works
    },
    save(run) {
      if (!store || !works) return
      // A run with nothing built is not worth keeping.
      if (!run.steps.some((s) => s.kind === 'act')) return clear()
      try {
        store.setItem(KEY, encodeFbRun(run, Date.now()))
      } catch {
        works = false
        onFail()
      }
    },
    clear,
  }
}
