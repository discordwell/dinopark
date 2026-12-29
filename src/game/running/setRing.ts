/** A ring for a second round what he has just set down in the garden: two hedges stood behind a stand and a fence, he saw neither, and took his clicks for lost (2026-12-29). */
import { px } from '../front/words.ts'

const CSS = '.gd-set{position:absolute;left:0;top:0;box-sizing:border-box;border:4px solid #ffb928;border-radius:50%;outline:2px solid #123849;pointer-events:none}'
/** Under every sign and hint: it lay over the count of what is left. Milliseconds it stands, the pixels across it has at the least, and the metres it goes round. */
const STANDS = 1000, LEAST = 44, METRES = 11
/** A longer row than this is seen without. */
const MOST = 6

interface At { readonly x: number; readonly z: number }
export interface SetRing {
  show(at: readonly At[]): void
  frame(): void
  dispose(): void
}
export function createSetRing(overlay: HTMLElement, screenOf: (x: number, z: number) => { readonly x: number; readonly y: number } | null): SetRing {
  const style = Object.assign(document.createElement('style'), { textContent: CSS })
  overlay.append(style)
  let up: { readonly at: At; readonly el: HTMLElement; readonly till: number }[] = []
  const clear = (): void => { for (const r of up) r.el.remove(); up = [] }
  return {
    show(at) {
      clear()
      if (at.length <= MOST) up = at.map((p) => { const el = Object.assign(document.createElement('div'), { className: 'gd-set', hidden: true }); overlay.prepend(el); return { at: p, el, till: performance.now() + STANDS } })
    },
    frame() {
      const now = performance.now()
      if (up.length && now >= up[0]!.till) clear()
      for (const { at, el } of up) {
        const p = screenOf(at.x, at.z), beside = screenOf(at.x + METRES, at.z - METRES)
        el.hidden = !p || !beside
        if (!p || !beside) continue
        const wide = Math.max(LEAST, beside.x - p.x), high = wide * 0.62
        el.style.width = px(wide)
        el.style.height = px(high)
        el.style.transform = `translate(${px(p.x - wide / 2)}, ${px(p.y - high / 2)})`
      }
    },
    dispose() { clear(); style.remove() },
  }
}
