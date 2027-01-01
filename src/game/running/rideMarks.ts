/**
 * What a ride writes over the park (R288, R324): a small mark on each thing that counts for it or against it, with what it gives,
 * and over each open one's station a board with its name and the best it ever had. Every ride's hand hands its own in.
 */
import { px } from '../front/words.ts'
import type { RideHost } from './rideHand.ts'
import { esc } from '../builder/panels.ts'
import { RANK } from '../builder/signs.ts'
import type { Rect } from '../builder/boxPlace.ts'
import { CROSSED, EYE, PAW } from './rideCard.ts'

export interface RideMark {
  readonly key: string
  /** Metres on the plan and over it. */
  readonly at: { readonly x: number; readonly z: number; readonly y: number }
  readonly picture: 'eye' | 'crossed' | 'paw' | null
  readonly worth: number
  /** In place of what it gives. */
  readonly text?: string
  /** What it says while it is pointed at. */
  readonly says?: string
  /** What can be done there with one press: a brake, a step higher or lower (D380, D381). */
  readonly does?: readonly { readonly name: string; readonly title?: string; readonly go: () => void }[]
}
export interface RideBoard {
  /** Of one that is only drawn, whole or half: the plan's plate. */
  readonly id: number | 'plan'
  readonly at: { readonly x: number; readonly z: number; readonly y: number }
  readonly name: string
  /** The best it ever had; of a plan its price. */
  readonly best: number | string
}
export interface RideMarks {
  /** `track`: what of the page the ride lies on that they are about; they stand beside it. */
  frame(marks: readonly RideMark[], boards: readonly RideBoard[], track?: readonly Rect[]): void
  /** What the mark at a point of the page says, or null: a click there is still the ground's. */
  saysAt(x: number, y: number): string | null
  clear(): void
  dispose(): void
}

const CSS = `
.line-marks{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.line-mark{position:absolute;left:0;top:0;display:flex;align-items:center;gap:4px;font:600 13px/20px var(--b-type);background:var(--b-paper);color:var(--b-ink);border-radius:var(--b-round);box-shadow:var(--b-shade-near);color:var(--b-good);padding:0 7px 0 2px;font-variant-numeric:tabular-nums}
.line-mark.bad{color:var(--b-low)}
.line-mark.paw{color:var(--b-restless)}
.line-mark svg{width:17px;height:17px}
.line-mark button{pointer-events:auto;cursor:pointer;font:600 13px/1 var(--b-type);color:var(--b-act-on-ink);background:var(--b-act-on);border:0;border-radius:var(--b-round-key);padding:4px 8px;margin:2px -5px 2px 3px;white-space:nowrap}
.line-mark button:hover{filter:brightness(1.12)}
.line-mark span{white-space:nowrap;padding-left:3px}
.line-mark.new{animation:line-mark .3s cubic-bezier(.3,1.7,.5,1)}
.line-board{position:absolute;left:0;top:0;pointer-events:auto;cursor:pointer;display:flex;align-items:center;gap:8px;height:24px;box-sizing:border-box;padding:3px 9px 0;border:0;border-top:3px solid #6fb7e6;border-radius:0;white-space:nowrap;background:var(--b-sign);color:var(--b-sign-ink);font:var(--b-sign-type);letter-spacing:.03em;text-transform:uppercase}
.line-marks.busy .line-board{pointer-events:none}
.line-board b{font-weight:600;color:var(--b-sign-gold);font-variant-numeric:tabular-nums}
.line-board.plan{border-top-color:var(--b-sign-gold)}
.line-board:hover{outline:2px solid var(--b-sign-gold)}
@keyframes line-mark{from{scale:.3}to{scale:1}}
`
/** Pixels from its place within which a mark is still read as that place's. */
const MARK_WITHIN = 80
const PICTURES = { eye: EYE, crossed: CROSSED, paw: PAW }

export function createRideMarks(host: Pick<RideHost, 'overlay' | 'screenOf' | 'covered' | 'signs' | 'full'>, open: (id: RideBoard['id']) => void): RideMarks {
  const style = document.createElement('style')
  style.textContent = CSS
  const layer = Object.assign(document.createElement('div'), { className: 'line-marks' })
  const under = host.overlay.querySelector('.fb-marks')
  // Over the land's own marks and under what the hand says.
  const says = host.overlay.querySelector('.run-over')
  if (under) under.after(layer)
  else if (says) says.before(layer)
  else host.overlay.append(layer)
  layer.append(style)

  const words_ = new WeakMap<HTMLElement, string>(), does_ = new WeakMap<HTMLElement, NonNullable<RideMark['does']>>()
  layer.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-does]') : null, mark = b?.closest<HTMLElement>('.line-mark')
    if (b && mark) does_.get(mark)?.[Number(b.dataset.does)]?.go()
  })
  const marksUp = new Map<string, HTMLElement>(), boardsUp = new Map<RideBoard['id'], HTMLButtonElement>()
  const keep = <K>(up: Map<K, HTMLElement>, wanted: ReadonlySet<K>): void => { for (const [key, e] of up) if (!wanted.has(key)) { e.remove(); up.delete(key) } }
  const write = (e: HTMLElement, html: string): void => { if (e.dataset.html !== html) e.innerHTML = e.dataset.html = html }
  const seen = (at: RideMark['at']): { x: number; y: number } | null => { const on = host.screenOf(at.x, at.z, at.y); return on && !host.covered(on.x, on.y) ? on : null }

  return {
    frame(marks, boards, track = []) {
      const wanted = new Set<string>()
      for (const m of marks) {
        const on = seen(m.at)
        if (!on) continue
        wanted.add(m.key)
        let e = marksUp.get(m.key)
        if (!e) {
          e = Object.assign(document.createElement('div'), { className: 'line-mark new' })
          layer.append(e)
          marksUp.set(m.key, e)
        }
        words_.set(e, m.says ?? '')
        does_.set(e, m.does ?? [])
        e.classList.toggle('bad', m.worth < 0)
        e.classList.toggle('paw', m.picture === 'paw')
        write(e, `${m.picture ? `<svg viewBox="0 0 30 30" aria-hidden="true">${PICTURES[m.picture]}</svg>` : ''}<span>${m.text === undefined ? `${m.worth >= 0 ? '+' : '−'}${Math.abs(m.worth).toFixed(1)}` : esc(m.text)}</span>${(m.does ?? []).map((d, i) => `<button type="button" data-does="${i}"${d.title ? ` title="${esc(d.title)}"` : ''}>${esc(d.name)}</button>`).join('')}`)
        // It springs up by `scale` and goes aside by `translate`, so its own place is a transform. Nothing is measured here: each mark measured had the page laid out anew.
        e.style.transform = `translate(${px(on.x)}, ${px(on.y)}) translate(-50%, -100%)`
        // One with a button on it is never left out; of the others none stands far from what it marks.
        host.signs.add(e, { at: on, rank: RANK.mark, about: track, stem: true, ...(m.does?.length ? {} : { within: MARK_WITHIN }) })
      }
      keep(marksUp, wanted)
      // With something in his hand a name is read, and the press is for the ground under it.
      layer.classList.toggle('busy', host.full())
      const named = new Set<RideBoard['id']>()
      for (const b of boards) {
        const on = seen(b.at)
        if (!on) continue
        named.add(b.id)
        let e = boardsUp.get(b.id)
        if (!e) {
          e = Object.assign(document.createElement('button'), { className: `line-board${b.id === 'plan' ? ' plan' : ''}` })
          e.addEventListener('click', () => open(b.id))
          layer.append(e)
          boardsUp.set(b.id, e)
        }
        write(e, `${esc(b.name)}${b.best === '' ? '' : `<b>${esc(typeof b.best === 'number' ? b.best.toFixed(1) : b.best)}</b>`}`)
        e.style.transform = `translate(${px(on.x)}, ${px(on.y)}) translate(-50%, -100%)`
        host.signs.add(e, { at: on, rank: b.id === 'plan' ? RANK.plan : RANK.ride, about: track, stem: true })
      }
      keep(boardsUp as Map<RideBoard['id'], HTMLElement>, named)
    },
    saysAt(x, y) {
      for (const e of [...marksUp.values()].reverse()) { const r = e.getBoundingClientRect(); if (x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3) return words_.get(e) || null }
      return null
    },
    clear() {
      keep(marksUp, new Set())
      keep(boardsUp as Map<RideBoard['id'], HTMLElement>, new Set())
    },
    dispose: () => layer.remove(),
  }
}
