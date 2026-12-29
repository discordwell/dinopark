/** The plates of how keepers come to what is in the hand (core/view/wayPlates.ts), drawn: a door with a wheel, a gate, a pen with a walk all round it. No sentence beside them. */
import type { WayPlate } from '../../core/view/wayPlates.ts'
import { WAY_NAMES } from '../../core/view/runWords.ts'
import { bringsHtml } from './brings.ts'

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

export const WAYS_CSS = `.ways{display:flex;gap:5px;flex:1 0 100%}.ways button{flex:1;display:flex!important;flex-direction:column;align-items:center;gap:1px;padding:4px 3px;min-width:58px;opacity:.72;font-size:12px;line-height:1.15}.ways button svg{width:24px;height:24px}.ways button.on{opacity:1;outline:3px solid #ffb928;outline-offset:-1px}.ways button:disabled{opacity:.35}.ways .brings{margin:0}`
