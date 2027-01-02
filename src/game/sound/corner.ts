/**
 * Unit `shell`. The corner of the page: a gear that opens the settings (front/settingsPage.ts), a pair of headphones pressed by whoever wears
 * them (sound fifteen, EARS_OUT), and a small speaker that mutes the game, in the look's panel style (cream stock, ink rule, the panels' hard
 * shadow). No words (the owner: words are kept few). By night it stands only while the night is stopped (app/hooks.ts).
 */
import type { SoundCue } from '../../contract/view.ts'
import { KEPT } from '../front/next.ts'
import { change, onSettings, type Heard } from '../front/settings.ts'
import type { SoundPlayer } from './sound.ts'

const SPEAKER = '<path d="M3 6h3l4-3v10l-4-3H3z" fill="currentColor"/>'
const WAVES = '<path d="M12 5.5a3.5 3.5 0 0 1 0 5M13.8 3.6a6 6 0 0 1 0 8.8" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
const CROSS = '<path d="M12 6l3.5 4M15.5 6L12 10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
const PHONES = '<path d="M3 10V8a5 5 0 0 1 10 0v2" stroke="currentColor" stroke-width="1.4" fill="none"/><rect x="2" y="9" width="3" height="5" rx="1" fill="currentColor"/><rect x="11" y="9" width="3" height="5" rx="1" fill="currentColor"/>'
const GEAR = `<g fill="currentColor">${[0, 45, 90, 135].map((a) => `<rect x="6.7" y="1" width="2.6" height="14" rx=".9" transform="rotate(${a} 8 8)"/>`).join('')}<circle cx="8" cy="8" r="4.9"/></g><circle cx="8" cy="8" r="2.1" fill="var(--hole)"/>`
const svg = (art: string): string => `<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">${art}</svg>`

export interface Corner {
  readonly el: HTMLElement
  /** The settings, as the gear opens them. */
  open(): void
  remove(): void
}
/** What is heard of each sort as its loudness is moved. */
const SAMPLE: Readonly<Record<Heard | 'all', readonly [day: SoundCue['sound'], night: SoundCue['sound']]>> = { all: ['ui.place', 'relay.breaker'], voices: ['park.gasp', 'radio.chatter'], animals: ['animal.call', 'animal.call'], music: ['park.chime', 'verdict.met'], rest: ['build.pen', 'gates.shut'] }
/** `dark`: over a night that is stopped. */
export function mountCorner(player: SoundPlayer, dark = false): Corner {
  // By day a printed card's own cream; over the night the pause sign's dark plate (outside look at 336, row 7: "three cream icons in the corner").
  const INKS = dark ? { plate: '#0a1013', art: '#d5dfda', on: '#d5dfda', line: '#53666c' } : { plate: '#fff5d5', art: '#123849', on: '#123849', line: '#123849' }
  const sample = (what: Heard | 'all'): void => player.play([{ sound: SAMPLE[what][dark ? 1 : 0], at: null, volume: 0.9, ...(what === 'animals' ? { by: 'triceratops' as const } : {}) }], null, null)
  const corner = Object.assign(document.createElement('div'), { className: 'corner' })
  Object.assign(corner.style, { position: 'fixed', right: 'calc(8px + env(safe-area-inset-right, 0px))', bottom: 'calc(8px + env(safe-area-inset-bottom, 0px))', zIndex: '6', display: 'flex', gap: '6px', scale: 'var(--words, 1)', transformOrigin: '100% 100%' })
  const button = (name: string, press: () => void): HTMLButtonElement => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: name })
    Object.assign(b.style, { width: '30px', height: '30px', padding: '4px', border: `2px solid ${INKS.line}`, borderRadius: dark ? '0' : '8px', boxSizing: 'border-box', boxShadow: dark ? 'none' : '2px 3px 0 rgba(6, 60, 68, 0.34)', cursor: 'pointer', lineHeight: '0' })
    b.addEventListener('click', (e) => { e.stopPropagation(); press() })
    // A click here is not a click on the view (the first-person half takes the mouse on one).
    b.addEventListener('pointerdown', (e) => e.stopPropagation())
    return b
  }
  const draw = (b: HTMLButtonElement, art: string, label: string, on: boolean, lit: boolean): void => {
    b.innerHTML = svg(art)
    b.setAttribute('aria-label', label)
    b.title = label
    if (b.className !== 'gear') b.setAttribute('aria-pressed', String(on))
    b.style.background = lit ? INKS.on : INKS.plate
    b.style.color = lit ? INKS.plate : INKS.art
    b.style.setProperty('--hole', lit ? INKS.on : INKS.plate)
  }
  let now = { muted: false, ears: 'speakers' as 'speakers' | 'headphones' }
  const open = (): void => void import('../front/settingsPage.ts').then(({ openSettings }) => openSettings({ dark, sample }))
  KEPT.settings = open
  const gear = button('gear', open)
  const phones = button('ears', () => change({ ears: now.ears === 'headphones' ? 'speakers' : 'headphones' }))
  const mute = button('mute', () => change({ muted: !now.muted }))
  draw(gear, GEAR, 'Settings', false, false)
  const off = onSettings((s) => {
    now = { muted: s.muted, ears: s.ears }
    draw(phones, PHONES, s.ears === 'headphones' ? 'Headphones' : 'Speakers', s.ears === 'headphones', s.ears === 'headphones')
    draw(mute, SPEAKER + (s.muted ? CROSS : WAVES), s.muted ? 'Sound off' : 'Sound on', s.muted, false)
  })
  corner.append(gear, phones, mute)
  document.body.append(corner)
  return { el: corner, open, remove: () => { off(); corner.remove(); if (KEPT.settings === open) KEPT.settings = null } }
}
