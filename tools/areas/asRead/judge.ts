/** Whether a press did what stood on the button as it was chosen (tools/areas/asRead.ts): held against what the game wrote down, and not against what the code of the page means. */
import { near, sumIn } from '../twoRules/page.ts'
import type { Seen, Stands } from './eye.ts'

interface Act { readonly do?: string; /** 'asks': the page's own note that the hotel manager may ask, and no press. */ readonly says?: string; readonly type?: string; readonly kind?: string; readonly area?: string; readonly action?: { readonly type?: string; readonly species?: string; readonly kind?: string }; readonly species?: string }
/** A thing of the zoo that stands there now and did not before is an act that set it. */
const actOf = (text: string): Act => { const x = JSON.parse(text) as Act; return x.do ? x : { do: 'site', action: x } }
/** What a thing in the hand becomes as it is set down: its tile's own name for it, and the act's. */
function sets(tool: string | null, a: Act): boolean | null {
  if (!tool) return null
  const t = (tool.startsWith('{') ? JSON.parse(tool) : null) as { kind: string; species?: string; what?: string } | null, part = /^(pen|building)\.([a-z]+)/i.exec(tool), { action } = a
  if (part) return part[1] === 'pen' ? action?.type === 'pen' && action.species === part[2] : action?.type === 'building' && action.kind === part[2]
  if (!t) return null
  if (t.kind === 'pen') return action?.type === 'pen' && action.species === t.species
  if (t.kind === 'building') return action?.type === 'building' && action.kind === t.what
  return t.kind === 'resort' || t.kind === 'nursery' || t.kind === 'lookout' || t.kind === 'mast' ? a.do === t.kind : null
}
const $ = (m: number): string => `$${m.toFixed(2)}M`

/** `said`: the thing as he chose it, with the zone what he holds was for; `tool`: what he holds, as its tile names it. '' for a press that did what it said. */
export function judged(said: Seen, zone: string | null, tool: string | null, was: Stands, now: Stands): string {
  const paid = was.cashM - now.cashM, acts = (was.zone === null ? now.acts.filter((a) => !was.acts.includes(a)) : now.acts.length >= was.acts.length && was.acts.every((a, i) => a === now.acts[i]) ? now.acts.slice(was.acts.length) : now.acts).map(actOf).filter((a) => !(a.do === 'host' && a.says === 'asks')), sum = sumIn(said.words), from = /\bfrom \$/i.test(said.words), builds = /^(Build|Buy)\b/i.test(said.words), did = acts.map((a) => `${a.do ?? a.type}${a.action ? ` ${a.action.type} ${a.action.species ?? a.action.kind ?? ''}` : ''}${a.area ? ` in ${a.area}` : ''}`).join(', ') || 'nothing'
  if (said.where === 'painted') return said.over[0] ? `painted on: the press is for ${said.over[0]}` : now.text === was.text && now.open === was.open ? '' : `it did ${did}`
  if (Math.abs(paid) > 0.051) {
    if (sum === null) return /\bSell|Undo|Take it back|Borrow|Repay/.test(said.words) ? '' : `no sum stood on it, ${$(paid)} went: ${did}`
    if (!from && !near(said.words, Math.abs(paid)) && ![...said.words.matchAll(/\$[\d,.]+\s*[MK]/g)].some(([x]) => near(x, Math.abs(paid)))) return `said ${$(sum)}, ${$(paid)} went: ${did}`
  }
  if (said.where === 'hand' || said.where === 'sign') {
    const other = acts.find((a) => a.area !== undefined && zone !== null && a.area !== zone)
    if (other) return `it was for ${zone}, and was done in ${other.area}: ${did}`
    if (/^(Build here|Best place)/i.test(said.words) && acts.length && acts.every((a) => sets(tool, a) === false)) return `it was to set what he holds, and did ${did}`
  }
  if (builds && !acts.length && sum !== null) return `nothing was built, and what stands there is "${now.held.slice(0, 60)}"`
  if (said.key.startsWith('drawn|') || said.key.includes('action=name')) return now.open.includes(said.words) && said.words ? '' : `the card of ${now.open.slice(0, 30) || 'nobody'} opened`
  if (said.where === 'tile' && /a=hold|action=hold|action=shelf/.test(said.key) && now.held === was.held && now.open === was.open && now.view === was.view && now.text === was.text) return 'nothing came into the hand, and nothing was said'
  // Turned, it is another on the ground alone, which nothing here sees; and at its highest and lowest a track says no with a sound.
  if (/=(turn|co-glass|co-up|co-down)\b/.test(said.key)) return ''
  return !said.lit && now.text === was.text && now.held === was.held && now.open === was.open && now.view === was.view && !acts.length ? 'nothing happened' : ''
}
