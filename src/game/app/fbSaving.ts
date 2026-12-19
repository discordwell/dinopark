/**
 * The builder's run in localStorage: the list of what the player did (fbFlow's FbRun), replayed on a
 * reload. Stamped with the core's rules (FB_RULES_STAMP: its tables and its rules' edition), so a run made under other numbers is refused rather
 * than replayed into another park. Every access can throw (a private window, site data off, a full
 * quota): the game then plays on without saving, `works` turns false and `onFail` is called once.
 * The night's save is app/saving.ts; the cut clears this one.
 */
import { FB_RULES_STAMP, sameRules } from '../../core/frontback/stamp.ts'
import type { FbRun } from '../../core/view/fbFlow.ts'

const KEY = 'dinopark.builder'
/**
 * The island day's zoo (app/islandDay.ts), kept apart from the six rounds' run: a run of one is not a run of the other
 * (07 step 10 decides what a six-round save opens on once the island replaces rounds 4 to 6).
 */
export const ZOO_KEY = 'dinopark.zoo'
/** 2 since round thirteen: a bridge is a card put away like a verdict, one more step in the run. */
const FORMAT = 2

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
    if (file.format !== FORMAT || !sameRules(typeof file.rules === 'string' ? file.rules : undefined) || typeof file.savedAt !== 'number') return { ok: false }
    if (typeof file.run?.seed !== 'number' || !Array.isArray(file.run.steps)) return { ok: false }
    return { ok: true, run: file.run as FbRun, savedAt: file.savedAt }
  } catch {
    return { ok: false }
  }
}

export const encodeFbRun = (run: FbRun, savedAt: number): string => JSON.stringify({ format: FORMAT, rules: FB_RULES_STAMP, savedAt, run })

export function openFbSaving(onFail: () => void, key = KEY): FbSaving {
  let store: Storage | null = null
  try {
    store = window.localStorage
  } catch {
    store = null
  }
  let works = store !== null
  const clear = (): void => {
    try {
      store?.removeItem(key)
    } catch {
      // The next write fails too and says so.
    }
  }
  let found: FbFound | null = null
  try {
    const text = store?.getItem(key) ?? null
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
        store.setItem(key, encodeFbRun(run, Date.now()))
      } catch {
        works = false
        onFail()
      }
    },
    clear,
  }
}
