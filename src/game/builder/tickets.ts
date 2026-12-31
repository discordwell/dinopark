/**
 * What stands written on the ground beside a thing in the hand: what each way costs, the stars and guests a pen would have, why it may not stand there. They are signs of the page like the others, in the ground's
 * own lettering, and find their places with them (signs.ts); in the picture itself they had been letters of square strokes, and lay under a name or behind a house.
 */
import type { Placement, Stars, Ways } from '../../assets/looks/brochure/index.ts'
import { esc } from './panels.ts'
import type { Signs } from './signs.ts'
import type { Spot } from './ticketAt.ts'

export interface GroundTicket { readonly at: Spot; readonly text: string; readonly tone: 'path' | 'lane' | 'gain' | 'no'; readonly stars?: Stars }

/** Those of what is in the hand, the first one the last to give way. */
export function ticketsOf(hand: Placement | Ways): readonly GroundTicket[] {
  const at = (p: { readonly x: number; readonly z: number; readonly y?: number }): Spot => ({ x: p.x, z: p.z, y: p.y ?? 0 })
  if ('reason' in hand) return [{ at: at(hand.spot), text: hand.reason, tone: 'no' }]
  const way = (r: Ways['path'], tone: 'path' | 'lane'): GroundTicket[] => (r?.cells.length ? [{ at: at(r.ticket ?? r.cells[r.cells.length >> 1]!), text: r.price, tone }] : [])
  return [...('spot' in hand ? [{ at: at(hand.spot), text: `${hand.guests >= 0 ? '+' : '−'}${Math.abs(hand.guests)}`, tone: 'gain' as const, stars: hand.stars ?? 0 }] : []), ...way(hand.path, 'path'), ...way(hand.lane, 'lane')]
}

const STAR = 'M8 1l2.1 4.6 5 .6-3.700 3.400 1 5L8 12.100 3.600 14.600l1-5L.9 6.200l5-.6z'
const stars = (n: number): string => `<svg class="stars" viewBox="0 0 50 16" aria-hidden="true">${[0, 1, 2].map((i) => `<path transform="translate(${i * 17})" d="${STAR}"${i < n ? '' : ' class="none"'}/>`).join('')}</svg>`
const HEAD = '<svg class="who" viewBox="0 0 12 16" aria-hidden="true"><circle cx="6" cy="4.200" r="3.200"/><path d="M.6 15c0-4.600 2-6.500 5.400-6.500s5.400 1.900 5.400 6.500z"/></svg>'

export const TICKETS_CSS = `
.ground-signs{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.ground-sign{position:absolute;left:0;top:0;display:flex;align-items:center;gap:6px;height:24px;box-sizing:border-box;padding:3px 9px 0;background:var(--b-sign);color:var(--b-sign-ink);border-top:3px solid var(--tone);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;font-variant-numeric:tabular-nums}
.ground-sign.path{--tone:#ffecbf}.ground-sign.lane{--tone:#c2764f}.ground-sign.gain{--tone:var(--b-sign-gold)}.ground-sign.no{--tone:#ed4034}
.ground-sign svg{height:14px;flex:none;fill:currentColor}.ground-sign .stars{width:44px;fill:var(--b-sign-gold)}.ground-sign .none{fill:#5b7480}.ground-sign .who{width:10px;margin-right:-2px}
/* The point under it, while it stands over its place. */
.ground-sign[data-stem=""]::after{content:"";position:absolute;left:50%;top:100%;margin-left:-5px;border:5px solid transparent;border-bottom-width:0;border-top-color:var(--b-sign)}
`
export interface Tickets { frame(list: readonly GroundTicket[]): void }
export function createTickets(overlay: HTMLElement, signs: Signs, rank: number, toScreen: (p: Spot) => { readonly x: number; readonly y: number } | null): Tickets {
  const layer = Object.assign(document.createElement('div'), { className: 'ground-signs' }), up: { readonly el: HTMLElement; html: string }[] = [], before = overlay.querySelector('.run-over')
  if (before) before.before(layer)
  else overlay.append(layer)
  return {
    frame(list) {
      while (up.length > list.length) up.pop()!.el.remove()
      for (const [i, t] of list.entries()) {
        const s = up[i] ?? (up[i] = { el: layer.appendChild(document.createElement('div')), html: '' }), cls = ['ground-sign', t.tone].join(' '), html = `${t.stars === undefined ? '' : `${stars(t.stars)}${HEAD}`}<span>${esc(t.text)}</span>`, on = toScreen(t.at)
        if (s.el.className !== cls) s.el.className = cls
        if (s.html !== html) s.el.innerHTML = s.html = html
        s.el.hidden = !on
        if (!on) continue
        // Its foot a little over the ground it speaks of.
        const at = { x: on.x, y: on.y - 7 }, w = s.el.offsetWidth, h = s.el.offsetHeight
        s.el.style.transform = `translate(${signs.px(at.x)},${signs.px(at.y)}) translate(${-w / 2}px,${-h}px)`
        signs.add(s.el, { at, rank, stem: true })
      }
    },
  }
}
