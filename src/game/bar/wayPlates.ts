/** The two plates by the hand (core/view/wayPlates.ts), drawn: a pen with guests all round it, or with them at its front and the staff path at its back. No sentence beside them. */
import type { WayPlate } from '../../core/view/wayPlates.ts'
import { ROUND_SAYS, WAY_NAMES } from '../../core/view/runWords.ts'
import { bringsHtml } from './brings.ts'
import { starsHtml } from './stars.ts'
import { BAR_HIGH, TRAY_HIGH } from './style.ts'

/**
 * The pen as the day shows it, from the south-east: its lawn, the pale walk with guests on it, and at its back the brown staff path or the line of a tunnel. Drawn as line signs three fresh readers
 * took the ring for "select area" and the gate for "a fence" (2026-12-29).
 */
const svg = (inside: string): string => `<svg viewBox="0 0 60 36" stroke="#133742" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true">${inside}</svg>`
const LAWN = '<path fill="#a5cf3d" d="M30 8 46 18 30 28 14 18Z"/>', guest = (x: number, y: number, coat: string): string => `<path fill="${coat}" stroke-width=".9" d="M${x - 1.9} ${y + 4.6}v-3a1.9 1.9 0 0 1 3.8 0v3z"/><circle fill="#ffe3bd" stroke-width=".9" cx="${x}" cy="${y - 1.6}" r="1.9"/>`
const FRONT = `<path fill="#f7dfac" d="M27 6.1 33 2.4 55 16.1 49 19.9Z"/>${LAWN}${guest(38, 6.6, '#ed4034')}${guest(46.5, 12, '#2d7fd0')}`
export const WAY_ICON: Readonly<Record<WayPlate['is'], string>> = {
  round: svg(`<path fill="#f7dfac" d="M30 .9 57.4 18 30 35.1 2.6 18Z"/>${LAWN}${guest(41.6, 9.4, '#ed4034')}${guest(18.4, 9.4, '#ffb928')}${guest(18.4, 23.6, '#2d7fd0')}${guest(41.6, 23.6, '#00816d')}`),
  back: svg(`${FRONT}<path fill="#8c4a2b" d="M19 21.1 25 24.9 13.6 32 1.4 24.4 5.2 20.6 13.4 25.2Z"/><path fill="none" stroke="#f3c27e" stroke-width="1.1" stroke-dasharray="2 1.8" d="M4 23 13.5 28.6 21.6 23.4"/>`),
  tunnel: svg(`${FRONT}<path stroke="#133742" stroke-width="5.4" stroke-linecap="round" d="M5 32 23 20.8"/><path stroke="#19d3f5" stroke-width="3.2" stroke-linecap="round" d="M5 32 23 20.8"/><circle fill="#fff" cx="5.4" cy="31.8" r="2.2"/><circle fill="#fff" cx="23" cy="20.8" r="2.2"/>`),
}
/** The walk where something stands against a side: it stops there. */
const ROUND_CUT = svg(`<path fill="#f7dfac" d="M27 6.1 33 2.4 57.4 18 30 35.1 11 23.3 17 19.5Z"/>${LAWN}${guest(41.6, 9.4, '#ed4034')}${guest(41.6, 23.6, '#2d7fd0')}`)
const money = (m: number): string => `${m < 0 ? '−' : ''}$${Math.abs(m).toFixed(1)}M`

/** `action`: the page's own name for what a button does. */
export const platesHtml = (plates: readonly WayPlate[], action: 'data-action' | 'data-a', key: string): string => (!plates.length ? '' : `<div class="ways">${plates.map((p) =>
  `<button ${action}="way" data-v="${p.is}" class="${p.on ? 'on' : ''}" aria-pressed="${p.on}" title="${p.is === 'round' ? ROUND_SAYS(p.sides) : WAY_NAMES[p.is]} (${key})">${p.is === 'round' && p.sides !== undefined && p.sides !== 'all' ? ROUND_CUT : WAY_ICON[p.is]}${p.stars === undefined ? '' : starsHtml(p.stars)}<b>${money(p.priceM)}</b>${p.guests === 0 ? '' : bringsHtml(p.guests)}</button>`).join('')}</div>`)

/** In the zoo they have a place of their own over the tray; on the island they stand with the button that turns what is held. */
export const WAYS_CSS = `.ways-at{position:absolute;left:8px;bottom:${BAR_HIGH + TRAY_HIGH + 10}px;z-index:2;padding:6px;background:var(--b-tray);box-shadow:var(--b-bar-edge)}.ways-at[hidden]{display:none}
.ways{display:flex;gap:6px;flex:1 0 100%}.ways button{flex:1;display:flex!important;flex-direction:column;align-items:center;gap:1px;padding:5px 4px 4px;min-width:78px;border:0;border-radius:6px;background:rgba(19,55,66,.09);color:var(--b-ink,#133742);font-size:12.5px;line-height:1.15;cursor:pointer}.ways button>svg{width:60px;height:36px}.ways button.on{background:#fff!important;color:#133742!important;outline:3px solid #ffb928;outline-offset:-1px}.ways .brings{margin:0}`
