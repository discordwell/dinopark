/**
 * Every sign over the ground finds its place here, once a picture, when all of them are known: beside what it speaks of and never on it, clear of the panels, of the window's edge and of each other.
 * Eight kinds of them had each been placed by whoever made them, and none knew of the rest (the look from outside, 2026-12-31: "Build $33.9M" lay on the coaster it asked about).
 */
import type { Rect } from './boxPlace.ts'
import { px, tall, wide, words } from '../front/words.ts'
import { heldOver, towards, type HeldOver } from '../../core/view/heldOver.ts'

export interface Wanted {
  /** Left and top of its own place, in pixels of the page, and its size. */
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  /** What it speaks of: it lies beside that, never on it. */
  readonly about?: readonly Rect[]
  /** How far from its own place it may go; with no room so near it is not shown. Without it, it goes as far as it must. */
  readonly within?: number
}
export interface Spot { readonly x: number; readonly y: number }

/** Pixels between two signs, and between one and what it speaks of. */
const GAP = 4
/** How far one goes for an animal's sake that is not what it speaks of. */
const RATHER = 150
/** One that has gone aside comes back only where there is so much more room: it does not hop to and fro on an edge. */
const BACK = 6

const meets = (a: Rect, b: Rect, gap: number): boolean => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap
const real = (r: Rect): boolean => r.right > r.left && r.bottom > r.top

/**
 * Where each goes, the first of them first: at its own place where that is free, else as far aside as it stood before (`was`), else at the nearest place that is free. `still`: what does not give way,
 * panels and signs that have their place already; `rather`: what one rather does not lie on, an animal, where there is other room not far off. Null for one that has no room `within` its reach.
 */
export function setApart(signs: readonly Wanted[], still: readonly Rect[], room: Rect, was: readonly (Spot | null | undefined)[] = [], rather: readonly Rect[] = []): readonly (Spot | null)[] {
  const lies: Rect[] = still.filter(real), soft = rather.filter(real)
  const placed = (s: Wanted, last: Spot | null | undefined, more: readonly Rect[]): Spot | null => {
    // Within the window first: what it speaks of is in sight, and half a word at the edge says nothing.
    const x0 = Math.max(room.left, Math.min(room.right - s.w, s.x)), y0 = Math.max(room.top, Math.min(room.bottom - s.h, s.y))
    // Of all that lies on the page only what is within its reach can be in its way, from its own place and from there.
    const reach = s.within ?? Infinity, zone: Rect = { left: Math.min(s.x, x0) - reach, top: Math.min(s.y, y0) - reach, right: Math.max(s.x, x0) + s.w + reach, bottom: Math.max(s.y, y0) + s.h + reach }
    const near = [...lies, ...more, ...(s.about ?? []).filter(real)].filter((r) => reach === Infinity || meets(r, zone, GAP + BACK))
    const at = (x: number, y: number): Rect => ({ left: x, top: y, right: x + s.w, bottom: y + s.h })
    const inRoom = (x: number, y: number): boolean => x >= room.left && y >= room.top && x + s.w <= room.right && y + s.h <= room.bottom
    const free = (x: number, y: number, gap = GAP): boolean => { const box = at(x, y); return inRoom(x, y) && !near.some((r) => meets(box, r, gap - 0.01)) }
    const aside = last && Math.hypot(last.x, last.y) > 0.5
    if (free(x0, y0, aside ? GAP + BACK : GAP)) return { x: x0, y: y0 }
    if (aside && free(s.x + last.x, s.y + last.y)) return { x: s.x + last.x, y: s.y + last.y }
    if (aside && free(x0, y0)) return { x: x0, y: y0 }
    // The nearest free place touches something on one side, or stands level with where it wanted to be.
    const xs = [x0, room.left, room.right - s.w], ys = [y0, room.top, room.bottom - s.h]
    for (const r of near) { xs.push(r.left - GAP - s.w, r.right + GAP); ys.push(r.top - GAP - s.h, r.bottom + GAP) }
    // The nearest are looked at first, so that nothing farther off is once there is one.
    xs.sort((a, b) => Math.abs(a - s.x) - Math.abs(b - s.x)); ys.sort((a, b) => Math.abs(a - s.y) - Math.abs(b - s.y))
    let best: Spot | null = null, least = reach
    for (const x of xs) {
      const dx = Math.abs(x - s.x)
      if (dx >= least) break
      for (const y of ys) { const d = Math.hypot(dx, y - s.y); if (d >= least) break; if (free(x, y)) { least = d; best = { x, y } } }
    }
    return best ?? (s.within === undefined ? { x: x0, y: y0 } : null)
  }
  return signs.map((s, i) => {
    const to = (soft.length ? placed({ ...s, within: Math.min(RATHER, s.within ?? RATHER) }, was[i], soft) : null) ?? placed(s, was[i], [])
    if (to) lies.push({ left: to.x, top: to.y, right: to.x + s.w, bottom: to.y + s.h })
    return to
  })
}

/** Where a box with buttons stands: where it `stood`, for as long as it is on the page there and lies on nothing it has to keep `off`; else `anew`. It waits for the pointer, and does not give way to it. */
export function staysPut(stood: Spot | null, w: number, h: number, off: readonly Rect[], room: Rect, anew: () => Spot): Spot {
  const box = stood && { left: stood.x, top: stood.y, right: stood.x + w, bottom: stood.y + h }
  return box && box.left >= room.left && box.top >= room.top && box.right <= room.right && box.bottom <= room.bottom && !off.some((r) => real(r) && meets(box, r, 0)) ? stood : anew()
}

/** Who gives way to whom: the lower one stays. */
export const RANK = { alarm: 0, ticket: 1, place: 2, plan: 3, asks: 4, warns: 5, says: 6, ride: 7, mark: 8, goes: 9 } as const
/** What a sign is asked for more than its place: who gives way to whom (the lower one stays), where on it the point is that it is placed by, and whether a line leads from it to that point once it has gone aside. */
export interface Sign {
  readonly at: Spot
  /** The point of it that lies there: 0 its left or top, 1 its right or bottom. */
  readonly by?: Spot
  readonly rank: number
  readonly about?: readonly Rect[]
  readonly within?: number
  readonly stem?: true
}
export interface Signs {
  /** A sign of this picture that gives way. It is written where it is by whoever makes it; here it goes aside. */
  add(el: HTMLElement, sign: Sign): void
  /** One that has its place already: the others give way to it. */
  fixed(box: Rect | null): void
  /** Where an animal is in this picture: none lies on it where there is other room. */
  animal(box: Rect | null): void
  /** All of them, set apart. */
  set(panels: readonly Rect[]): void
  /** Those of this picture that have their place already, for whoever still looks for one; and where all of them lay in the last picture, for whatever comes and goes among them. */
  readonly stands: readonly Rect[]
  readonly animals: readonly Rect[]
  readonly lie: readonly Rect[]
  readonly px: typeof px
}

/** The pointer, for all the signs of the page. */
let mouse: Spot | null = null
if (typeof window !== 'undefined') for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, (e) => { mouse = { x: e.clientX, y: e.clientY } }, { capture: true })

/** Pixels kept from the window's edge. */
const EDGE = 6
export function createSigns(): Signs {
  let added: { readonly el: HTMLElement; readonly sign: Sign }[] = [], stands: Rect[] = [], animals: Rect[] = [], lie: readonly Rect[] = [], way: HeldOver | null = null
  const asides = new WeakMap<HTMLElement, Spot>(), sizes = new WeakMap<HTMLElement, { readonly of: string; readonly w: number; readonly h: number }>()
  /** Its size, measured again only when something else is written on it, or the words are another size, or its typeface has come. */
  const sizeOf = (el: HTMLElement): { readonly w: number; readonly h: number } => {
    const of = `${el.className}|${el.textContent}|${words()}|${document.fonts?.size}|${document.fonts?.status}`, had = sizes.get(el)
    if (had?.of === of && had.w > 0) return had
    const now = { of, w: wide(el), h: tall(el) }
    sizes.set(el, now)
    return now
  }
  return {
    add(el, sign) { added.push({ el, sign }) },
    fixed(box) { if (box) stands.push(box) },
    animal(box) { if (box) animals.push(box) },
    set(panels) {
      const all = added.map((a, i) => ({ ...a, i })).sort((a, b) => a.sign.rank - b.sign.rank || a.i - b.i)
      const wants = all.map(({ el, sign: { at, by = { x: 0.5, y: 1 }, about, within } }): Wanted => { const { w, h } = sizeOf(el); return { x: at.x - by.x * w, y: at.y - by.y * h, w, h, ...(about ? { about } : {}), ...(within === undefined ? {} : { within }) } })
      // One that can be pressed stays where it is while the pointer is on it, or on its way to it (core/view/heldOver.ts), and the rest gives way: "Build here" had gone aside from under the pointer as the hand's box came up beside it, and
      // on the way there as well (tools/areas/asRead.ts on island 3, 2027-01-02).
      const box = (p: Spot, { w, h }: Wanted): Rect => ({ left: p.x, top: p.y, right: p.x + w, bottom: p.y + h }), stood = all.map(({ el }, i): Spot | null => { const last = asides.get(el); return last ? { x: wants[i]!.x + last.x, y: wants[i]!.y + last.y } : null })
      way = heldOver(way, 'signs', mouse, true, stood.flatMap((p, i) => (p ? [box(p, wants[i]!)] : [])), performance.now() / 1000)
      const kept = stood.map((p, i) => (p && (all[i]!.el.matches(':hover') || (way?.going && towards(way.from, way.at, box(p, wants[i]!)))) && getComputedStyle(all[i]!.el).pointerEvents !== 'none' ? p : null)), held = kept.flatMap((p, i) => (p ? [box(p, wants[i]!)] : []))
      const rest = wants.map((w, i) => (kept[i] ? { ...w, w: 0, h: 0 } : w))
      const to = setApart(rest, [...panels, ...stands, ...held], { left: EDGE, top: EDGE, right: innerWidth - EDGE, bottom: innerHeight - EDGE }, all.map(({ el }) => asides.get(el)), animals)
      const now: Rect[] = [...stands]
      for (const [i, { el, sign }] of all.entries()) {
        const p = kept[i] ?? to[i]!, want = wants[i]!, away = p === null
        if (el.hasAttribute('data-away') !== away) el.toggleAttribute('data-away', away)
        if (!p) { asides.delete(el); continue }
        const dx = Math.round(p.x - want.x), dy = Math.round(p.y - want.y), translate = dx || dy ? `${px(dx)} ${px(dy)}` : ''
        asides.set(el, { x: dx, y: dy })
        if (el.style.translate !== translate) el.style.translate = translate
        if (sign.stem) stemOf(el, sign.at, box(p, want))
        now.push(box(p, want))
      }
      lie = now
      // It has its place in the next picture before all others.
      added = []; stands = held; animals = []
    },
    get stands() { return stands },
    get animals() { return animals },
    get lie() { return lie },
    px,
  }
}
/** The line from a sign that has gone aside to the place it speaks of: from the nearest point of its edge. */
function stemOf(el: HTMLElement, at: Spot, box: Rect): void {
  const x = Math.max(box.left, Math.min(box.right, at.x)), y = Math.max(box.top, Math.min(box.bottom, at.y)), long = Math.hypot(at.x - x, at.y - y)
  const goes = long < 6 ? null : { x: px(x - box.left), y: px(y - box.top), long: px(long), turn: Math.atan2(at.y - y, at.x - x).toFixed(3) }, is = goes ? Object.values(goes).join() : ''
  if (el.dataset.stem === is) return
  el.dataset.stem = is
  if (!goes) return
  el.style.setProperty('--stem-x', goes.x)
  el.style.setProperty('--stem-y', goes.y)
  el.style.setProperty('--stem', goes.long)
  el.style.setProperty('--stem-turn', `${goes.turn}rad`)
}
export const SIGNS_CSS = `
[data-away]{visibility:hidden!important}
[data-stem]:not([data-stem=""])::before{content:"";position:absolute;left:var(--stem-x);top:var(--stem-y);width:var(--stem);height:2px;margin-top:-1px;background:var(--b-sign);transform-origin:0 50%;transform:rotate(var(--stem-turn));pointer-events:none}
`
