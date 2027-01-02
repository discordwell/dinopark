/**
 * A window that is longer than it shows ends between two of its lines and never through one, and an arrow in its last row says that it goes on (the look from outside, 2026-12-31: "Electric fence" and "Charlie"
 * were cut through their letters). What a tray does with a tile of which only a part would be seen (bar.ts), for whatever is scrolled up and down.
 */
export interface Line { readonly top: number; readonly bottom: number }
/** Where what is shown between `top` and `bottom` begins and ends so that it cuts through none of these. One that is taller than half of it is a picture or a list of its own, and may be cut. */
export function between(lines: readonly Line[], top: number, bottom: number): Line {
  const some = lines.filter((l) => l.bottom - l.top < (bottom - top) / 2 && l.bottom > top && l.top < bottom)
  let from = top, to = bottom
  for (let again = true; again;) {
    again = false
    for (const l of some) {
      if (l.top < from - 0.5 && l.bottom > from + 0.5) { from = l.bottom; again = true }
      if (l.top < to - 0.5 && l.bottom > to + 0.5) { to = l.top; again = true }
    }
  }
  return to > from ? { top: from, bottom: to } : { top, bottom }
}

/** Pixels of the row with the arrow. */
const MORE = 15
/** What the Tab key comes to is scrolled so far that it stands clear of that row, which had hidden it. */
const CLEAR = MORE + 5
/** Seconds between two looks at what has changed in a window without being scrolled. */
const LOOKS = 0.3
const WINDOWS = '.b-win,[data-win],.ar .card,.land-card,.town-card,.fb-card,.run-card,.breed .p'
const scrolls = (e: Element): boolean => e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)

const under = (e: Element, deep: number): Element[] => (deep ? [...e.children].flatMap((c) => [c, ...under(c, deep - 1)]) : [])
const lay = (e: HTMLElement, at: Partial<Record<'top' | 'bottom' | 'height' | 'marginTop' | 'marginBottom' | 'marginLeft' | 'marginRight', number>>): void => { for (const [k, v] of Object.entries(at)) e.style[k as 'top'] = `${v}px` }

/** The lines of a page as they lie on it: its text, and each key, field and picture as a whole. */
function linesIn(page: Element, but: (e: Element) => boolean): Line[] {
  const out: Line[] = [], range = document.createRange()
  const walk = (n: Node): void => {
    if (n instanceof Element) {
      if (but(n)) return
      if (/^(button|input|select|textarea|img|svg|canvas)$/i.test(n.tagName)) { const r = n.getBoundingClientRect(); if (r.height > 0) out.push(r); return }
      for (const c of n.childNodes) walk(c)
    } else if (n.nodeType === Node.TEXT_NODE && n.textContent!.trim()) { range.selectNodeContents(n); for (const r of range.getClientRects()) if (r.height > 0) out.push(r) }
  }
  walk(page)
  return out
}

export interface WholeLines { frame(seconds: number): void; dispose(): void }
export function createWholeLines(overlay: HTMLElement): WholeLines {
  interface Ends { readonly head: HTMLElement; readonly foot: HTMLElement; is: string }
  const ends = new Map<HTMLElement, Ends>()
  let since = LOOKS, pages: readonly HTMLElement[] = [], shown: readonly HTMLElement[] = []
  /** The scrolled parts of each window, looked for again when what is in it has another length. */
  const found = new WeakMap<HTMLElement, { readonly of: string; readonly parts: readonly HTMLElement[] }>()
  const partsOf = (w: HTMLElement): readonly HTMLElement[] => {
    const of = `${w.clientHeight}|${w.childElementCount}|${w.textContent!.length}`, had = found.get(w)
    if (had?.of === of && had.parts.every((e) => e.isConnected)) return had.parts
    const parts = [w, ...w.querySelectorAll<HTMLElement>('*')].filter(scrolls)
    found.set(w, { of, parts })
    return parts
  }
  const strip = (cls: string): HTMLElement => { const e = document.createElement('div'); e.classList.add('b-end', cls); e.setAttribute('aria-hidden', 'true'); return e }
  /** The arrow is a key, and goes on down the page: painted on, it had let the press through to what lies cut off under it (a newcomer, 2027-01-02). */
  const onArrow = (e: Event): void => { const page = e.target instanceof HTMLElement && e.target.matches('.b-end.more') ? e.target.parentElement : null; if (page) { e.stopPropagation(); page.scrollBy({ top: page.clientHeight * 0.8, behavior: 'smooth' }) } }
  overlay.addEventListener('click', onArrow, { capture: true })
  const onScroll = (e: Event): void => { if (e.target instanceof HTMLElement && ends.has(e.target)) ends.get(e.target)!.is = '' }
  overlay.addEventListener('scroll', onScroll, { capture: true, passive: true })
  return {
    frame(seconds) {
      since += seconds
      // One that opens is looked at with its first picture: the row at its lower edge stood there, and was gone a third of a second later (2027-01-01).
      const all = [...overlay.querySelectorAll<HTMLElement>(WINDOWS)], open = all.filter((w) => w.clientHeight > 0), opens = open.some((w) => !shown.includes(w))
      shown = open
      // So is one whose list was written anew: that is another element, without its ends.
      if (since >= LOOKS || opens || pages.some((p) => !p.isConnected)) {
        since = 0
        pages = all.filter((w) => w.offsetParent !== null || w.clientHeight > 0).flatMap(partsOf).filter((e, i, all) => all.indexOf(e) === i)
        for (const [page, e] of ends) if (!pages.includes(page)) { e.head.remove(); e.foot.remove(); ends.delete(page) }
      }
      for (const page of pages) {
        if (!page.isConnected) continue
        let e = ends.get(page)
        if (!e) { ends.set(page, (e = { head: strip('up'), foot: strip('down'), is: '' })); page.style.scrollPaddingBlock = `0 ${CLEAR}px` }
        // Written anew, the page has lost them.
        if (e.foot.parentElement !== page) { page.prepend(e.head); page.append(e.foot); e.is = '' }
        const now = `${page.scrollTop}|${page.clientHeight}|${page.scrollHeight}|${page.childElementCount}`
        if (e.is === now) continue
        e.is = now
        // What sticks in it does so within its padding, and a strip has to cover that as well.
        const pad = getComputedStyle(page), [pt, pr, pb, pl] = [pad.paddingTop, pad.paddingRight, pad.paddingBottom, pad.paddingLeft].map(parseFloat) as [number, number, number, number], gap = parseFloat(pad.rowGap) || 0
        const box = page.getBoundingClientRect(), k = box.height / Math.max(1, page.offsetHeight), sticks = new Set(under(page, 3).filter((c) => c !== e.head && c !== e.foot && getComputedStyle(c).position === 'sticky')), stays = [...sticks].map((c) => c.getBoundingClientRect())
        const top = Math.max(box.top, ...stays.filter((r) => r.top < box.top + (pt + 4) * k).map((r) => r.bottom)), low = Math.min(box.bottom, ...stays.filter((r) => r.bottom > box.bottom - (pb + 4) * k && r.top > top).map((r) => r.top))
        const more = page.scrollTop + page.clientHeight < page.scrollHeight - 2
        const to = between(linesIn(page, (x) => sticks.has(x) || x === e.head || x === e.foot), top, low - (more ? MORE * k : 0))
        const head = page.scrollTop > 1 ? (to.top - top) / k : 0, foot = more ? (low - to.bottom) / k : 0
        lay(e.head, { top: (top - box.top) / k - pt, height: head, marginBottom: -head - gap, marginLeft: -pl, marginRight: -pr })
        lay(e.foot, { bottom: (box.bottom - low) / k - pb, height: foot, marginTop: -foot - gap, marginLeft: -pl, marginRight: -pr })
        e.foot.classList.toggle('more', more)
      }
    },
    dispose() { overlay.removeEventListener('scroll', onScroll, { capture: true }); overlay.removeEventListener('click', onArrow, { capture: true }); for (const e of ends.values()) { e.head.remove(); e.foot.remove() } },
  }
}
export const ENDS_CSS = `
.b-end{position:sticky!important;z-index:1;flex:none!important;width:auto!important;min-height:0!important;padding:0!important;border:0!important;background:var(--b-paper);pointer-events:auto}
.b-end.more{cursor:pointer}
/* An animal's card has a key of its own there (animalCard.ts). */
.b-end.more:not(.run-animal *)::after{content:"";position:absolute;left:50%;bottom:4px;margin-left:-6px;border:6px solid transparent;border-bottom-width:0;border-top-color:var(--b-dim)}
`
