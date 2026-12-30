/**
 * Where the picture lies in the window. Asked for many times in every picture (each label, each board, whatever the pointer is over), and each time the browser first settles the whole page again that was
 * just written to. It fills the window and changes with it: so it is asked of the browser when that has, and twice a second in case anything else moved it.
 */
const AGAIN_MS = 500
const kept = new WeakMap<Element, { readonly box: DOMRect; readonly at: number; readonly wide: number; readonly high: number }>()

export function canvasBox(canvas: Element): DOMRect {
  const now = performance.now(), had = kept.get(canvas), { innerWidth: wide, innerHeight: high } = globalThis
  if (had && now - had.at < AGAIN_MS && had.wide === wide && had.high === high) return had.box
  const box = canvas.getBoundingClientRect()
  kept.set(canvas, { box, at: now, wide, high })
  return box
}
