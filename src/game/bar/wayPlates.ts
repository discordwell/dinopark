/** The plates of how keepers come to what is in the hand (core/view/wayPlates.ts), drawn: a door with a wheel, a gate, a pen with a walk all round it. No sentence beside them. */
import type { WayPlate } from '../../core/view/wayPlates.ts'
import { WAY_NAMES } from '../../core/view/runWords.ts'
import { bringsHtml } from './brings.ts'
import { BAR_HIGH, TRAY_HIGH } from './style.ts'

const svg = (inside: string): string => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${inside}</svg>`
export const WAY_ICON: Readonly<Record<WayPlate['is'], string>> = {
  tunnel: svg('<path d="M4 21V11a8 8 0 0 1 16 0v10z"/><circle cx="12" cy="13" r="3.4"/><path d="M12 7.6v10.8M6.6 13h10.8"/>'),
  back: svg('<path d="M3 21V6M21 21V6M3 9h18M3 17h18M7.5 9v8M12 9v8M16.5 9v8"/>'),
  round: svg('<rect x="8" y="8" width="8" height="8" rx="1"/><path d="M4 4h16v16H4z" stroke-dasharray="2.6 3.2"/>'),
}
const money = (m: number): string => `${m < 0 ? '−' : ''}$${Math.abs(m).toFixed(1)}M`

/** `action`: the page's own name for what a button does. */
export const platesHtml = (plates: readonly WayPlate[], action: 'data-action' | 'data-a', key: string): string => (!plates.length ? '' : `<div class="ways">${plates.map((p) =>
  `<button ${action}="way" data-v="${p.is}" class="${p.on ? 'on' : ''}" aria-pressed="${p.on}" ${p.priceM === null ? 'disabled' : ''} title="${WAY_NAMES[p.is]}${p.is === 'round' ? '' : ` (${key})`}">${WAY_ICON[p.is]}<b>${p.priceM === null ? '&ndash;' : `${p.is === 'round' ? '+' : ''}${money(p.priceM)}`}</b>${p.priceM === null || Math.round(p.guests) === 0 ? '' : bringsHtml(p.guests)}</button>`).join('')}</div>`)

/** In the zoo they have a place of their own over the tray; on the island they stand with the button that turns what is held. */
export const WAYS_CSS = `.ways-at{position:absolute;left:8px;bottom:${BAR_HIGH + TRAY_HIGH + 10}px;z-index:2;padding:6px;background:var(--b-tray);box-shadow:var(--b-bar-edge)}.ways-at[hidden]{display:none}
.ways{display:flex;gap:6px;flex:1 0 100%}.ways button{flex:1;display:flex!important;flex-direction:column;align-items:center;gap:1px;padding:5px 4px 4px;min-width:64px;border:0;border-radius:6px;background:rgba(19,55,66,.09);color:var(--b-ink,#133742);font-size:12.5px;line-height:1.15;cursor:pointer;opacity:.75}.ways button svg{width:26px;height:26px}.ways button.on{opacity:1;background:#fff!important;color:#133742!important;outline:3px solid #ffb928;outline-offset:-1px}.ways button:disabled{opacity:.35;cursor:default}.ways .brings{margin:0}`
