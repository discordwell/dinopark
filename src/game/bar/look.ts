/**
 * Everything of the bar, its tray and its windows that is look: colours, type, edges, what a key looks like in each of its states, the signs, the sounds, how things
 * come and go. Another look is another version of this file and nothing else: style.ts has the places and asks here for all the rest, and no other file of src/game/bar
 * names a colour, a typeface, a picture or a sound.
 *
 * Plain neutral values for now. The owner has two designs before him (docs/design/round-15/bar: A the white margin, B the control desk) and has not chosen, 2026-12-27.
 */
import type { SoundCue } from '../../contract/view.ts'
import { buildIcon } from '../../assets/looks/brochure/island/icons.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { GARDEN_ICON } from '../running/gardenIcons.ts'

/** The six signs to build with, in their order. */
export const SIGNS = ['land', 'animals', 'houses', 'rides', 'garden', 'evenings'] as const
export type Sign = (typeof SIGNS)[number]

/** A typeface that is fetched has its licence beside its file; none is while the look is neutral. */
const FACE = ''
const VALUES = {
  // The bar, the tray and a window; a part of them set back; the line between two parts.
  paper: '#f4f4f2', sunk: '#e4e5e2', rule: '#cfd1cc', edge: '#22282b59',
  ink: '#22282b', dim: '#5a6367', faint: '#a9afae',
  // What is on: the sign whose tray is open, the reading whose window is, the clock's key.
  on: '#22282b', 'on-ink': '#f4f4f2',
  // Up, down, and danger: the shield, the news of it, the board over the pen.
  up: '#1b7a45', down: '#b8321f', alarm: '#c62a1a', 'alarm-ink': '#ffffff', restless: '#a86a00',
  // How much of the goal is there; the letters not read yet.
  goal: '#4d6f86', unread: '#c62a1a',
  type: 'system-ui, sans-serif', size: '14px', large: '16px', small: '12.5px', title: '16px', figure: '26px',
  round: '0px', 'round-key': '0px', 'round-tile': '0px',
  shade: '0 0 0 1px #22282b59, 0 4px 14px #22282b33',
  comes: '.16s cubic-bezier(.2,.8,.25,1)', goes: '.1s ease-in', answers: '.1s',
} as const
/** A sign's own colour, for a look that has them: its tray's edge and the key while it is open. */
const HUES: Readonly<Record<Sign, string>> = { land: VALUES.on, animals: VALUES.on, houses: VALUES.on, rides: VALUES.on, garden: VALUES.on, evenings: VALUES.on }

/** The states of a key: a sign, a reading, the clock's. `on` is one that is open or runs. */
const KEYS = `
.b-key{background:none;transition:background var(--b-answers),transform var(--b-answers)}
.b-key:hover{background:var(--b-sunk)}
.b-key:active{transform:translateY(1px)}
.b-key.on{background:var(--b-on);color:var(--b-on-ink)}
.b-act{background:var(--b-sunk);box-shadow:inset 0 0 0 1px var(--b-rule)}
.b-act:hover{box-shadow:inset 0 0 0 1.5px var(--b-ink)}
.b-act.on{background:var(--b-on);color:var(--b-on-ink)}
.b-sign.on{background:var(--hue);color:var(--b-on-ink)}
`
export const LOOK_CSS = `${FACE}
.with-bar{${Object.entries(VALUES).map(([k, v]) => `--b-${k}:${v}`).join(';')}}
${SIGNS.map((s) => `.with-bar[data-sign="${s}"],.b [data-sign="${s}"]{--hue:${HUES[s]}}`).join('\n')}
${KEYS}`

const one = (art: string, box = 24): string => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${art}</svg>`
const fill = (d: string): string => `<path fill="currentColor" d="${d}"/>`
/** The pictures of the signs to build with: until a look brings a set of its own, those the game has for such things. */
export const SIGN_ART: Readonly<Record<Sign, string>> = {
  land: buildIcon('field'), animals: animalHead('triceratops'), houses: buildIcon('resort'), rides: buildIcon('station'), garden: GARDEN_ICON.trees, evenings: one(fill('M14 2.5A9.8 9.8 0 1 0 21.8 14.8 8 8 0 0 1 14 2.5Z')),
}
/** The rest of the set. The shield says by its shape, too, how it stands: empty, half, full with a mark. */
export const ART = {
  up: one(fill('M5 1 10 9H0Z'), 10), down: one(fill('M5 9 0 1H10Z'), 10),
  guests: one(fill('M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM1.5 21C1.5 15.5 5 13 9 13s7.5 2.5 7.5 8ZM16.5 5a3.2 3.2 0 1 1 0 6.4ZM18 13.6c3 .8 4.5 3.400 4.5 7.4H18.400c0-3-.9-5.5-2.6-7.2Z')),
  rating: one(fill('M12 2l3 6.5 7 .9-5.1 4.9 1.3 7L12 17.9 5.800 21.3l1.3-7L2 9.400l7-.9Z')),
  shield: [1, 2, 3].map((level) => one(`<path fill="none" stroke="currentColor" stroke-width="2.2" d="M12 2.5 20 5.5V11.5C20 16.5 16.5 20 12 21.8 7.5 20 4 16.5 4 11.5V5.5Z"/>${level === 1 ? '' : fill(level === 2 ? 'M4 11.5H20C20 16.5 16.5 20 12 21.8 7.5 20 4 16.5 4 11.5Z' : 'M12 2.5 20 5.5V11.5C20 16.5 16.5 20 12 21.8 7.5 20 4 16.5 4 11.5V5.5Z')}${level === 3 ? '<path fill="var(--b-paper)" d="M10.8 6H13.2V13.5H10.8ZM10.8 15.2H13.2V17.6H10.8Z"/>' : ''}`)) as [string, string, string],
  letter: one(`${fill('M2 5H22V19H2Z')}<path fill="none" stroke="var(--b-paper)" stroke-width="1.8" d="M2.5 6 12 13.5 21.500 6"/>`),
  pause: one(fill('M6 4H10V20H6ZM14 4H18V20H14Z')), go: one(fill('M5 3 21 12 5 21Z')),
  menu: one(fill('M3 5H21V8H3ZM3 10.5H21V13.5H3ZM3 16H21V19H3Z')), shut: one('<path stroke="currentColor" stroke-width="3" d="M4 4 20 20M20 4 4 20"/>'), more: one(fill('M7 3 18 12 7 21Z')),
} as const

/** What is heard of it. */
export const SOUNDS: Readonly<Record<'press' | 'opens' | 'shuts' | 'letter' | 'alarm' | 'refuses', { readonly sound: SoundCue['sound']; readonly volume: number }>> = {
  press: { sound: 'ui.click', volume: 0.7 }, opens: { sound: 'ui.card', volume: 0.7 }, shuts: { sound: 'ui.click', volume: 0.45 }, letter: { sound: 'ui.letter', volume: 0.6 },
  alarm: { sound: 'relay.breaker', volume: 0.6 }, refuses: { sound: 'ui.refuse', volume: 1 },
}
