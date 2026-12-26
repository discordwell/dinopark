/**
 * Where the box of whoever speaks stands along the window's foot: in its middle, and beside a card that reaches down there, never on its buttons (day-3, D163, three
 * times: "the head nurse bubble lay on the buttons of Plum's card").
 */
import type { Rect } from './boxPlace.ts'

/** Pixels between it and what it stands beside, and from the window's edge. */
const GAP = 8
/** Narrower than this, words stand in a column nobody reads: then it stays in the middle. */
const LEAST = 240

/**
 * `wide` and `high`: the box as it would like to be; `open`: the panels that are up. Null: in the middle, as wide as it likes. Else the middle of the room it has and
 * how wide it may be there: the side where it fits, the nearer to the middle first, or the widest there is.
 */
export function speaksBeside(wide: number, high: number, open: readonly Rect[], page: { readonly w: number; readonly h: number }): { readonly x: number; readonly most: number } | null {
  const low = open.filter((r) => r.right > r.left && r.bottom > page.h - high - GAP && r.top < page.h).sort((a, b) => a.left - b.left), mid = page.w / 2
  if (!low.some((r) => r.left < mid + wide / 2 && r.right > mid - wide / 2)) return null
  const rooms: { from: number; to: number }[] = []
  let from = GAP
  for (const r of [...low, { left: page.w, right: page.w }]) {
    if (r.left - GAP - from >= LEAST) rooms.push({ from, to: r.left - GAP })
    from = Math.max(from, r.right + GAP)
  }
  if (!rooms.length) return null
  const at = (r: { from: number; to: number }): number => { const half = Math.min(wide, r.to - r.from) / 2; return Math.max(r.from + half, Math.min(r.to - half, mid)) }
  const fits = rooms.filter((r) => r.to - r.from >= wide).sort((a, b) => Math.abs(at(a) - mid) - Math.abs(at(b) - mid))
  const best = fits[0] ?? rooms.sort((a, b) => b.to - b.from - (a.to - a.from))[0]!
  return { x: at(best), most: best.to - best.from }
}

/** Keeps the box `el`, which its style sheet sets in the middle of the foot, beside whatever of the page's panels is open there. `says`: its words, measured anew when they change. */
export function createSpeaker(el: HTMLElement, page: ParentNode): (says: string) => void {
  let of = '', wide = 0, high = 0
  return (says) => {
    const key = `${says}:${innerWidth}:${innerHeight}`
    if (key !== of) {
      el.style.left = el.style.maxWidth = ''
      const b = el.getBoundingClientRect()
      if (b.width === 0) return
      of = key
      wide = b.width
      high = b.height
    }
    const open = [...page.querySelectorAll<HTMLElement>('.dp-panel,.ar>.p')].filter((p) => !p.contains(el)).map((p) => p.getBoundingClientRect())
    const at = speaksBeside(wide, Math.max(high, el.getBoundingClientRect().height), open, { w: innerWidth, h: innerHeight }), left = at ? `${Math.round(at.x)}px` : '', most = at && at.most < wide ? `${Math.floor(at.most)}px` : ''
    if (el.style.left !== left) el.style.left = left
    if (el.style.maxWidth !== most) el.style.maxWidth = most
  }
}
