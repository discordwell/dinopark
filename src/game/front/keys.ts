/**
 * Every key the game has, and which one a person has made it (R338). Each screen goes on asking for the game's own key, by its `KeyboardEvent.code`:
 * what is pressed is put into that before any screen hears of it (`mindKeys`), so a new screen's key needs a line here to be on the settings page
 * and to be changed, and nothing else. A button of the mouse goes by `Mouse0` to `Mouse4`, its wheel by `Wheel`.
 */
import { KEY } from '../../core/view/keyNames.ts'
import { onSettings, settings } from './settings.ts'

export type Half = 'day' | 'night'
interface KeySpec {
  /** The game's own: the first is the one that can be made another; the rest go on doing it as long as nothing else wants them. */
  readonly codes: readonly [string, ...string[]]
  readonly half: Half
  /** Not on the page before he has met it. */
  readonly from?: 'island' | 'lamp'
}

const KEYS = {
  'day.up': { half: 'day', codes: ['KeyW', 'ArrowUp'] },
  'day.down': { half: 'day', codes: ['KeyS', 'ArrowDown'] },
  'day.left': { half: 'day', codes: ['KeyA', 'ArrowLeft'] },
  'day.right': { half: 'day', codes: ['KeyD', 'ArrowRight'] },
  'day.nearer': { half: 'day', codes: ['Equal', 'NumpadAdd'] },
  'day.farther': { half: 'day', codes: ['Minus', 'NumpadSubtract'] },
  'day.whole': { half: 'day', codes: ['Tab', 'Home'], from: 'island' },
  'day.pause': { half: 'day', codes: ['Space'] },
  'day.speed1': { half: 'day', codes: ['Digit1'] },
  'day.speed2': { half: 'day', codes: ['Digit2'] },
  'day.speed3': { half: 'day', codes: ['Digit3'] },
  'day.turn': { half: 'day', codes: ['KeyR'] },
  'day.putDown': { half: 'day', codes: ['Escape'] },
  'day.undo': { half: 'day', codes: ['KeyZ'] },
  'day.trackUp': { half: 'day', codes: ['KeyE'] },
  'day.trackDown': { half: 'day', codes: ['KeyQ'] },
  'day.glass': { half: 'day', codes: ['KeyG'] },
  'day.brake': { half: 'day', codes: ['KeyB'] },
  'day.ask': { half: 'day', codes: ['KeyF'] },
  'day.tunnels': { half: 'day', codes: ['KeyV'] },
  'day.names': { half: 'day', codes: ['KeyN'] },
  'night.forward': { half: 'night', codes: ['KeyW', 'ArrowUp'] },
  'night.back': { half: 'night', codes: ['KeyS', 'ArrowDown'] },
  'night.left': { half: 'night', codes: ['KeyA', 'ArrowLeft'] },
  'night.right': { half: 'night', codes: ['KeyD', 'ArrowRight'] },
  'night.run': { half: 'night', codes: ['ShiftLeft', 'ShiftRight'] },
  'night.low': { half: 'night', codes: ['KeyC'] },
  'night.use': { half: 'night', codes: ['KeyE', 'KeyF', 'Enter', 'Space'] },
  'night.map': { half: 'night', codes: ['KeyM', 'Tab'] },
  'night.fire': { half: 'night', codes: ['Mouse0'] },
  'night.aim': { half: 'night', codes: ['Mouse2'] },
  'night.open': { half: 'night', codes: ['KeyR'] },
  'night.other': { half: 'night', codes: ['KeyQ', 'Wheel'] },
  'night.lamp': { half: 'night', codes: ['KeyL'], from: 'lamp' },
} as const satisfies Readonly<Record<string, KeySpec>>
export type KeyId = keyof typeof KEYS
export const KEY_IDS = Object.keys(KEYS) as KeyId[]
export const keySpec = (id: KeyId): KeySpec => KEYS[id]

export type Chosen = Readonly<Partial<Record<KeyId, string>>>
/** The key that does it now. */
export const keyOf = (id: KeyId, chosen: Chosen = settings().keys): string => chosen[id] ?? KEYS[id].codes[0]
const inHalf = (half: Half): KeyId[] => KEY_IDS.filter((id) => KEYS[id].half === half)

/** What a key that was pressed means to the screens of a half: the game's own key for what it does now, or '' where it did something that has another key. */
export function meant(code: string, half: Half, chosen: Chosen = settings().keys): string {
  const ids = inHalf(half), does = ids.find((id) => keyOf(id, chosen) === code)
  if (does) return KEYS[does].codes[0]
  return ids.some((id) => KEYS[id].codes[0] === code) ? '' : code
}

/**
 * The keys with `code` made the one for `id`. Whatever it did before in that half is told: `other` has the key `id` had, so nothing is left without one.
 * `spare`: it was a second key of `other`'s, which keeps its first.
 */
export function bound(id: KeyId, code: string, chosen: Chosen): { readonly keys: Chosen; readonly other: KeyId | null; readonly spare: boolean } {
  const { half } = KEYS[id], had = keyOf(id, chosen), first = inHalf(half).find((x) => x !== id && keyOf(x, chosen) === code) ?? null
  const spare = first ? null : inHalf(half).find((x) => x !== id && (KEYS[x].codes as readonly string[]).slice(1).includes(code)) ?? null
  const next: Partial<Record<KeyId, string>> = { ...chosen, [id]: code, ...(first ? { [first]: had } : {}) }
  for (const x of KEY_IDS) if (next[x] === KEYS[x].codes[0]) delete next[x]
  return { keys: next, other: first ?? spare, spare: spare !== null }
}

// ---------------------------------------------------------------- on the page

let half: Half = 'day'
/** Which screens are up: a key may do one thing by day and another by night. */
export const keysAre = (now: Half): void => { half = now }
let plain = false
/** While the page that changes them is open, a key is only itself. */
export const keysPlain = (on: boolean): void => { plain = on }
/** A key or a button as the screens that are up take it. */
export const pressed = (code: string): string => meant(code, half)

/** From now on every key the page hears says what it is meant to do. Before any other listener. */
export function mindKeys(): void {
  const put = (e: KeyboardEvent): void => {
    if (plain || e.target instanceof HTMLInputElement) return
    const code = pressed(e.code)
    if (code !== e.code) Object.defineProperty(e, 'code', { value: code })
  }
  for (const type of ['keydown', 'keyup'] as const) window.addEventListener(type, put, { capture: true })
  // What stands on the caps of this keyboard, where the browser can say.
  const board = (navigator as { keyboard?: { getLayoutMap?: () => Promise<ReadonlyMap<string, string>> } }).keyboard
  const named = (): void => void Object.assign(KEY, { turn: keyFor('day.turn'), away: keyFor('day.putDown'), undo: keyFor('day.undo'), trackUp: keyFor('day.trackUp'), trackDown: keyFor('day.trackDown'), glass: keyFor('day.glass'), brake: keyFor('day.brake'), ask: keyFor('day.ask'), tunnels: keyFor('day.tunnels'), names: keyFor('day.names'), map: keyFor('night.map'), lamp: keyFor('night.lamp'), ahead: keyFor('night.forward'), back: keyFor('night.back'), left: keyFor('night.left'), right: keyFor('night.right'), run: keyFor('night.run'), use: keyFor('night.use'), low: keyFor('night.low') })
  onSettings(named)
  board?.getLayoutMap?.().then((map) => { caps = map; named() }, () => {})
}

let caps: ReadonlyMap<string, string> = new Map()
const NAMES: Readonly<Record<string, string>> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', MetaLeft: 'Cmd', MetaRight: 'Cmd',
  Equal: '+', Minus: '−', NumpadAdd: 'Num +', NumpadSubtract: 'Num −', Mouse0: 'Left button', Mouse1: 'Middle button', Mouse2: 'Right button', Mouse3: 'Button 4', Mouse4: 'Button 5', Wheel: 'Wheel',
}
/** A key as it is called on a page. */
export const keyName = (code: string): string => NAMES[code] ?? (caps.get(code)?.toUpperCase() || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '))
/** The key for a thing, by name: for a line that says which to press. */
export const keyFor = (id: KeyId): string => keyName(keyOf(id))
