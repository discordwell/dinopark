/**
 * Which look the bar, its tray and its windows have: everything of them that is colour, type, edge, sign or sound is one `Look`, and another look is another of
 * these and nothing else. style.ts has the places and asks for a look's values by name; no other file of src/game/bar names a colour, a typeface, a picture or a sound.
 *
 * Two of them, to try and choose from (notes/design/round-15/bar): A, the white margin of the picture (lookA.ts), is what one meets; `?look=b` in the address shows B,
 * the control desk (lookB.ts). The one the owner does not choose goes, and with it this choice. (2026-12-27)
 */
import type { SoundCue } from '../../contract/view.ts'
import { LOOK_A } from './lookA.ts'
import { LOOK_B } from './lookB.ts'
import { WINDOW_CSS } from './window.ts'
import { ASK_CSS } from './ask.ts'
import { ENDS_CSS } from './wholeLines.ts'

/** The six signs to build with, in their order. */
export const SIGNS = ['land', 'animals', 'houses', 'rides', 'garden', 'evenings'] as const
export type Sign = (typeof SIGNS)[number]

/** The names style.ts asks for, each `--b-NAME`. */
export interface LookValues {
  /** The bar: its ground, what stands on it, what is set back there, and its upper edge as a shadow. */
  readonly bar: string; readonly 'bar-ink': string; readonly 'bar-dim': string; readonly 'bar-edge': string
  /** The tray, and how high its edge in the sign's colour is. */
  readonly tray: string; readonly 'tray-ink': string; readonly 'tray-edge': string
  /** A window's head, and what it is taken hold of by. */
  readonly head: string; readonly 'head-ink': string; readonly 'head-over': string; readonly hold: string
  /** What is read on: a window, a part of it set back, the line between two parts, the edge of the whole. */
  readonly paper: string; readonly sunk: string; readonly rule: string; readonly edge: string
  readonly ink: string; readonly dim: string; readonly faint: string
  /** What is on: a sign whose tray is open, a reading whose window is. */
  readonly on: string; readonly 'on-ink': string
  readonly up: string; readonly down: string
  /** A key in a window: at rest, under the pointer, and pressed once for good or chosen. */
  readonly act: string; readonly 'act-ink': string; readonly 'act-edge': string; readonly 'act-over': string; readonly 'act-on': string; readonly 'act-on-ink': string; readonly 'act-on-edge': string
  /** The bars of what came in and what went out. */
  readonly in: string; readonly out: string
  /** What is well and what is not, on a window's paper. */
  readonly good: string; readonly low: string
  /** Danger: the shield, the news, the board over the pen; the shield as it beats, and while they are only restless. */
  readonly alarm: string; readonly 'alarm-ink': string; readonly beat: string; readonly restless: string
  /** How much of the goal is there; the letters not read; the ground behind a face. */
  readonly goal: string; readonly unread: string; readonly 'unread-ink': string; readonly face: string
  /** What the pointer says. */
  readonly tip: string; readonly 'tip-ink': string
  /** What stands on the ground: a name, a price, a place. Its plate, its letters, its gold and its type. */
  readonly sign: string; readonly 'sign-ink': string; readonly 'sign-gold': string; readonly 'sign-type': string
  readonly type: string; readonly size: string; readonly large: string; readonly small: string; readonly title: string; readonly figure: string
  readonly round: string; readonly 'round-key': string; readonly 'round-tile': string; readonly shade: string; /** That of a small box near the ground. */ readonly 'shade-near': string
  /** How a thing comes, how it goes, how a key answers. */
  readonly comes: string; readonly goes: string; readonly answers: string
}
export type Heard = 'press' | 'opens' | 'shuts' | 'letter' | 'alarm' | 'refuses'
export interface Look {
  readonly values: LookValues
  /** Each sign's own colour, where a look has them: its tray's edge, and the sign while it is open. */
  readonly hues: Readonly<Record<Sign, string>>
  /** Its typefaces, and the faces of a key in its states: `b-key` is anything that is pressed, `b-sign` one of the six, `b-time` one of the clock's, `b-act` one in a window; `on` is open or runs. */
  readonly css: string
  readonly signs: Readonly<Record<Sign, string>>
  /** The rest of its set. The shield says by its shape, too, how it stands: calm, restless, somebody at the fence. */
  readonly art: Readonly<Record<'up' | 'down' | 'guests' | 'goals' | 'rating' | 'letter' | 'pause' | 'menu' | 'shut' | 'walk' | 'tunnels' | 'names', string>> & { readonly shield: readonly [string, string, string]; readonly speeds: readonly [string, string, string] }
  readonly sounds: Readonly<Record<Heard, { readonly sound: SoundCue['sound']; readonly volume: number }>>
}

let now: Look = LOOK_A
export const look = (): Look => now
/** Before the page is made: by the address (`?look=b`). */
export function chooseLook(name: string | null): void { now = name === 'b' ? LOOK_B : LOOK_A }
export const lookCss = (): string => `
.with-bar{${Object.entries(now.values).map(([k, v]) => `--b-${k}:${v}`).join(';')}}
${SIGNS.map((s) => `.with-bar[data-sign="${s}"],.b [data-sign="${s}"]{--hue:${now.hues[s]}}`).join('\n')}
.b [data-sign="walk"],.b [data-sign="tunnels"],.b [data-sign="names"]{--hue:var(--b-ink)}
${WINDOW_CSS}${ASK_CSS}${ENDS_CSS}
${now.css}`
