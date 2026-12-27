/**
 * What a person needs to play (R338), the same in both halves and in every one of his games: kept in this browser apart from them. Nothing here
 * changes what the game asks of a player. This holds the values and tells whoever uses one that it has changed; the page they are changed on is
 * settingsPage.ts, fetched when it is opened. A headless page neither reads nor writes any of it.
 */
import type { KeyId } from './keys.ts'

const KEY = 'dinopark.settings'

/** What is heard, each by its own loudness: people's voices, the animals, music, and everything else. */
export type Heard = 'voices' | 'animals' | 'music' | 'rest'
export const WORD_SIZES = [1, 1.15, 1.3, 1.5] as const

export interface Settings {
  /** The look's speed, a multiple of the standard; pushing the mouse away looks down, not up; and to the left, right. */
  readonly look: number
  readonly upTurned: boolean
  readonly sideTurned: boolean
  /** 0 to 1 each, `all` over the others. */
  readonly all: number
  readonly loud: Readonly<Record<Heard, number>>
  readonly muted: boolean
  readonly ears: 'speakers' | 'headphones'
  /** Each animal's sound drawn on its side of the view; what is said, written. */
  readonly soundMarks: boolean
  readonly written: boolean
  /** The size of every word, a multiple (index.html `.overlay`). */
  readonly words: (typeof WORD_SIZES)[number]
  /** How much of the shake and the flashes is left: 1 all of it, 0 none. */
  readonly shake: number
  readonly flash: number
  /** Less to draw, for a slow machine. */
  readonly lean: boolean
  /** The key of each thing it is another than the game's own for (keys.ts), by `KeyboardEvent.code`. */
  readonly keys: Readonly<Partial<Record<KeyId, string>>>
}

export const STANDARD: Settings = {
  look: 1, upTurned: false, sideTurned: false, all: 1, loud: { voices: 1, animals: 1, music: 1, rest: 1 }, muted: false, ears: 'speakers', soundMarks: false, written: false, words: 1, shake: 1, flash: 1, lean: false, keys: {},
}

/** What browsers that played before there was this page kept, each under a name of its own. */
const EARLIER: readonly (readonly [key: string, is: (kept: string) => Partial<Settings>])[] = [
  ['dinopark.lookSpeed', (v) => ({ look: Number(v) })], ['dinopark.muted', (v) => ({ muted: v === '1' })], ['dinopark.ears', (v) => ({ ears: v === 'headphones' ? 'headphones' : 'speakers' })],
  ['dinopark.soundMarks', (v) => ({ soundMarks: v === '1' })], ['dinopark.writtenLines', (v) => ({ written: v === '1' })],
]

const share = (v: unknown, or: number): number => (typeof v === 'number' && v >= 0 && v <= 1 ? v : or)
/** Whatever was kept, by whichever version: what is no value of today's is the standard. */
export function settingsOf(raw: unknown): Settings {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Settings, unknown>>, loud = (r.loud ?? {}) as Partial<Record<Heard, unknown>>, S = STANDARD
  const yes = (v: unknown, or: boolean): boolean => (typeof v === 'boolean' ? v : or)
  return {
    look: typeof r.look === 'number' && r.look >= 0.25 && r.look <= 3 ? r.look : S.look, upTurned: yes(r.upTurned, S.upTurned), sideTurned: yes(r.sideTurned, S.sideTurned),
    all: share(r.all, S.all), loud: { voices: share(loud.voices, 1), animals: share(loud.animals, 1), music: share(loud.music, 1), rest: share(loud.rest, 1) }, muted: yes(r.muted, S.muted), ears: r.ears === 'headphones' ? 'headphones' : 'speakers',
    soundMarks: yes(r.soundMarks, S.soundMarks), written: yes(r.written, S.written), words: WORD_SIZES.find((w) => w === r.words) ?? S.words, shake: share(r.shake, S.shake), flash: share(r.flash, S.flash), lean: yes(r.lean, S.lean),
    keys: Object.fromEntries(Object.entries((typeof r.keys === 'object' && r.keys) || {}).filter(([, code]) => typeof code === 'string' && code !== '')),
  }
}

let now: Settings = STANDARD
let kept = false
const hears = new Set<(s: Settings) => void>()

export const settings = (): Settings => now
/** Takes what this browser keeps, once, as the page starts. */
export function readSettings(): void {
  kept = true
  try {
    const text = window.localStorage.getItem(KEY)
    now = settingsOf(text === null ? Object.assign({}, ...EARLIER.flatMap(([key, is]) => { const v = window.localStorage.getItem(key); return v === null ? [] : [is(v)] })) : JSON.parse(text))
  } catch {
    // Nothing kept, or nothing that can be read: the standard.
  }
}
export function change(part: Partial<Settings>): void {
  now = { ...now, ...part }
  if (kept) {
    try { window.localStorage.setItem(KEY, JSON.stringify(now)) } catch { /* It holds for this page all the same. */ }
  }
  for (const fn of [...hears]) fn(now)
}
/** Calls `fn` with the settings, now and at every change, until what it gives back is called. */
export function onSettings(fn: (s: Settings) => void): () => void {
  hears.add(fn)
  fn(now)
  return () => void hears.delete(fn)
}

// ---------------------------------------------------------------- what a player has been through

/** In the order one comes to them: the island, the night on it, and the morning after. Nothing on a page hints at one of them before (R336, R338). */
const BEEN_IN = ['island', 'night', 'through'] as const
export type Been = (typeof BEEN_IN)[number]
const BEEN = 'dinopark.been'
let farthest = -1
export function hasBeen(what: Been): boolean {
  if (kept && farthest < 0) try { farthest = BEEN_IN.indexOf(window.localStorage.getItem(BEEN) as Been) } catch { /* nowhere, then */ }
  return farthest >= BEEN_IN.indexOf(what)
}
/** R381: he has found the hand lamp on some night: its key is on the page of the keys from then on, and not before. */
const FOUND = 'dinopark.lamp'
let found = false
export const hasLamp = (): boolean => {
  if (!found && kept) try { found = window.localStorage.getItem(FOUND) !== null } catch { /* nowhere, then */ }
  return found
}
export function hasNowLamp(): void {
  if (hasLamp()) return
  found = true
  if (kept) try { window.localStorage.setItem(FOUND, '1') } catch { /* for this page */ }
}
/** R387: he has slid the map by himself, or has been told how. */
const SLID = 'dinopark.slid'
let slid = false
export const knowsToSlide = (): boolean => {
  if (!slid && kept) try { slid = window.localStorage.getItem(SLID) !== null } catch { /* not yet, then */ }
  return slid
}
export function nowKnowsToSlide(): void {
  if (knowsToSlide()) return
  slid = true
  if (kept) try { window.localStorage.setItem(SLID, '1') } catch { /* for this page */ }
}
/** R407: how often he has set an animal down by himself and done well by it, or that he wants the gold square for good (src/game/running/ownWay.ts). */
const OWN = 'dinopark.ownWay'
let own: number | 'always' | null = null
export function ownWayKept(): number | 'always' {
  if (own === null && kept) try { const v = window.localStorage.getItem(OWN); own = v === 'always' ? v : Math.max(0, Math.floor(Number(v ?? 0)) || 0) } catch { /* never, then */ }
  return own ?? 0
}
export function keepOwnWay(now: number | 'always'): void {
  own = now
  if (kept) try { window.localStorage.setItem(OWN, String(now)) } catch { /* for this page */ }
}
export function hasNowBeen(what: Been): void {
  if (hasBeen(what)) return
  farthest = BEEN_IN.indexOf(what)
  if (kept) try { window.localStorage.setItem(BEEN, what) } catch { /* for this page */ }
}
