/**
 * `still` of tools/areas/threeRules.ts (2026-12-31: "40% fewer: too close to the airstrip. Move the pen." came in over the buttons half a second after the card had opened, and the press went to another): every card, window and
 * tray is opened with the clock standing, and at each of 300 pictures, five seconds, every line and button of it is looked for where it stood the picture before. What comes into a place kept for it moves nothing, and is right.
 *   animals  the card of up to nine animals and one pen's leaf
 *   others   the cards of houses, hotels, rides, fields and pieces, the windows of the bar, the money's table, the shield, the trays
 * How it is wrong: `moves` something in it stands elsewhere than a picture before, and nobody has pressed anything; `goes` a key that could be read is covered by the window's own edge (bar/wholeLines.ts).
 */
import { areaSpec, type HeartId } from '../../../src/core/data/areas.ts'
import { ridesOf } from '../../../src/core/frontback/rides.ts'
import { cellOf, sideOf, xOf, yOf } from '../../../src/core/frontback/park.ts'
import { cellOfSpot } from '../../../src/core/frontback/pieces.ts'
import type { Asked, Hooked } from './harness.ts'
import { LISTS, clear, isleOf, open, parkOf, press } from './page.ts'
import { over, spot } from './prices.ts'

/** Whatever lies open over the park, one of them at a time. */
const OPEN = '.run-animal, .ar .card, .run-ride, .run-piece, .fb-card, .run-threatens, .ar .acct, .b-hall, .b-win, .ar .tools, .fb-pal'
const PICTURES = 300
/** Else `--only=shield`, `--only=Toby`: those with that word alone. */
const PARTS = ['', 'animals', 'others']
interface Shown { readonly kind: string; readonly what: string; /** Everything up to the press that opens it, and where that is; null: not to be had. */ readonly at: () => Promise<{ readonly x: number; readonly y: number } | null> }
interface Seen { readonly open: string; readonly moves: number; readonly first: number; readonly most: number; readonly who: string; readonly came: string; /** The first key that was covered. */ readonly covered: string }

/** Runs in the page: draws the pictures, and holds each line and button against where it was. */
const looks = ([sel, n]: readonly [string, number]): Seen => {
  const w = window as Hooked, g = (w.__areas ?? w.__run)!
  // By its words; of two that say the same each has its own place, and none is the first or the second of them.
  type Places = Map<string, (readonly [number, number, number])[]>
  let was: Places = new Map(), moves = 0, first = -1, most = 0, who = '', came = '', name = '', covered = '', read = new Set<string>()
  for (let k = 0; k < n; k++) {
    g.step(1 / 60)
    const now: Places = new Map(), root = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => !e.hidden && e.getBoundingClientRect().width > 0)
    if (root) for (const e of root.querySelectorAll<HTMLElement>('button, input, p, span, b, i, small, h2, div')) {
      const own = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim() !== ''), box = e.getBoundingClientRect()
      if (!box.width || !box.height || !(own || e instanceof HTMLButtonElement || e instanceof HTMLInputElement) || getComputedStyle(e).visibility === 'hidden') continue
      // Numbers count up and down in their place: they are left out, or each would be another line.
      const text = e.innerText.replace(/[\d.,]+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 60), its = `${e.tagName} ${e.dataset.action ?? e.dataset.a ?? e.dataset.b ?? ''}${e.dataset.key ?? e.dataset.id ?? ''} ${text}`
      now.set(its, [...(now.get(its) ?? []), [box.left, box.top, box.right]])
    }
    if (root) name ||= root.className
    // What lies under the strips that end a window between two rows is not seen.
    const strips = root ? [...root.querySelectorAll('.b-end')].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 1) : [], seen = new Set<string>()
    if (root) for (const e of root.querySelectorAll<HTMLElement>('button')) {
      const r = e.getBoundingClientRect(), list = e.closest('.paper, .rows') ?? root, l = list.getBoundingClientRect()
      if (!r.height || getComputedStyle(e).visibility === 'hidden' || r.top > l.bottom - 8 || r.bottom < l.top + 8) continue
      const key = `${e.dataset.action ?? e.dataset.a ?? e.dataset.b ?? ''}${e.dataset.key ?? e.dataset.id ?? ''} ${e.innerText.replace(/[\d.,]+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 40)}`
      if (strips.some((q) => r.top < q.bottom - 3 && r.bottom > q.top + 3)) { if (read.has(key)) covered ||= `picture ${k}: ${key}` } else seen.add(key)
    }
    read = seen
    // A number that grows in its place stands there still: one of its two ends is where it was.
    const gone = [...was].flatMap(([key, all]) => {
      const at = now.get(key) ?? [], by = all.map(([x, y, r]) => Math.min(...at.map((a) => Math.hypot(Math.min(Math.abs(a[0] - x), Math.abs(a[2] - r)), a[1] - y)))).filter((d) => d > 1 && d < Infinity)
      // One that is there no more has not moved.
      return by.sort((a, b) => a - b).slice(0, Math.max(0, by.length - Math.max(0, all.length - at.length))).map((d) => ({ key, by: d }))
    })
    if (gone.length) {
      moves++
      if (first < 0) { first = k; who = gone.slice(0, 2).map((m) => m.key.trim()).join(' | ').slice(0, 90); came = [...now.keys()].filter((key) => !was.has(key)).slice(0, 2).map((key) => `+${key}`).concat([...was.keys()].filter((key) => !now.has(key)).slice(0, 2).map((key) => `-${key}`)).join(' | ').slice(0, 200) }
      most = Math.max(most, ...gone.map((m) => m.by))
    }
    was = now
  }
  return { open: name, moves, first, most: Math.round(most), who, came, covered }
}

async function each(asked: Asked, all: readonly Shown[]): Promise<void> {
  const { page, step, row, only } = asked
  // How a window slides in is seen by nobody as a line that jumps.
  await page.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important;scroll-behavior:auto!important}' })
  for (const s of all) {
    if (!PARTS.includes(only) && !`${s.kind} ${s.what}`.includes(only)) continue
    await clear(asked)
    const at = await s.at()
    if (!at) continue
    await page.mouse.move(at.x - 4, at.y - 2); await page.mouse.move(at.x, at.y); await step(0.2)
    await page.mouse.down(); await step(0.05); await page.mouse.up()
    const seen = await page.evaluate(looks, [OPEN, PICTURES] as const)
    if (!seen.open) continue
    row(s.kind, s.what, seen.moves ? 'moves' : seen.covered ? 'goes' : '', !seen.moves ? seen.covered : seen.moves ? `picture ${seen.first}, in ${seen.moves} pictures, up to ${seen.most} px: ${seen.who}; ${seen.came}` : '')
  }
  await clear(asked)
}
/** Where a button lies. */
const button = async ({ page }: Asked, sel: string): Promise<{ x: number; y: number } | null> => page.evaluate((q) => { const e = [...document.querySelectorAll<HTMLElement>(q)].find((x) => x.getBoundingClientRect().width > 0), r = e?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, sel)
const turned = <T>(all: readonly T[], by: number, most: number): readonly T[] => (all.length ? [...all.slice(by % all.length), ...all.slice(0, by % all.length)].slice(0, most) : [])
const mid = (corner: number, side: number): number => cellOf(xOf(corner) + (side >> 1), yOf(corner) + (side >> 1))
/** The windows and trays that both have. */
const bars = (asked: Asked, trays: readonly (readonly [string, readonly [string, string]])[]): readonly Shown[] => [
  ...['money', 'guests', 'inbox', 'goals'].map((b): Shown => ({ kind: 'window', what: b, at: () => button(asked, `.b-bar [data-b="book:${b}"]:not(.on)`) })),
  { kind: 'window', what: 'shield', at: () => button(asked, '.b-shield:not(.none):not(.on)') },
  ...trays.map(([what, [sign, leaf]]): Shown => ({ kind: 'tray', what, at: async () => { await open(asked, [sign, leaf]); await clear(asked); return button(asked, `.b-sign[data-sign="${sign}"]:not(.on)`) } })),
]

export async function isleStill(asked: Asked): Promise<void> {
  const { page, seed, only, step } = asked, isle = await isleOf(page), wants = (k: string): boolean => !only || only === k || !PARTS.includes(only)
  const at = (area: HeartId, cell: number) => async (): Promise<{ x: number; y: number } | null> => { await over(asked, area, cell, 150); const p = await spot(asked, area, cell); return p.x > 0 && p.y > 50 && p.x < 1280 && p.y < 700 ? p : null }
  const pens = isle.areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id, p }))), few = <T>(kind: string, of: (a: (typeof isle.areas)[number]) => readonly { readonly what: string; readonly cell: number }[], most = 2): Shown[] => turned(isle.areas.flatMap((a) => of(a).map((x) => ({ ...x, area: a.id }))), seed, most).map((x) => ({ kind, what: `${x.what} in ${x.area}`, at: at(x.area, x.cell) }))
  if (wants('animals')) await each(asked, turned(pens, seed, 9).map(({ area, p }): Shown => ({ kind: 'card of an animal', what: `${p.name} in ${area}`, at: at(area, mid(p.corner, sideOf(p))) })))
  // From a list the view glides there first, and the card comes as it arrives.
  if (wants('animals')) await each(asked, turned(pens, seed + 4, 3).map(({ area, p }): Shown => ({ kind: 'card from the list', what: `${p.name} in ${area}`, at: async () => { await press(asked, '.b-bar [data-b="book:guests"]:not(.on)'); await step(0.3); await page.evaluate((k) => document.querySelector(`.b-win [data-b="${k}"]`)?.scrollIntoView({ block: 'nearest' }), `to:pen|${p.id}|${area}`); return button(asked, `.b-win [data-b="to:pen|${p.id}|${area}"]`) } })))
  if (wants('others')) await each(asked, [
    ...few('card of a house', (a) => a.site.buildings.filter((b) => b.kind === 'yard' || b.kind === 'station').map((b) => ({ what: b.kind, cell: b.corner })), 3),
    ...few('card of a hotel', (a) => a.resorts.map((r) => ({ what: r.name ?? 'hotel', cell: mid(r.corner, r.side) }))),
    ...few('card of a ride', (a) => ridesOf(a.site).flatMap((r) => r.stops.slice(0, 1).map((s) => ({ what: r.name, cell: s.door })))),
    ...few('card of the net', (a) => (a.sky?.lookouts ?? []).slice(0, 1).map((l) => ({ what: 'lookout', cell: l.corner }))),
    ...few('card of a trail', (a) => (a.ride ? [{ what: 'trail', cell: a.ride[a.ride.length >> 1]! }] : [])),
    ...few('card of a field', (a) => (a.site.grounds ?? []).map((r) => ({ what: 'field', cell: r.cells[r.cells.length >> 1]! }))),
    ...few('card of a piece', (a) => (a.site.decor ?? []).filter((d) => d.kind === 'bench' || d.kind === 'statue').map((d) => ({ what: d.kind, cell: cellOfSpot(d.spot) })), 1),
    { kind: 'table', what: 'money by things', at: async () => { await press(asked, '.b-bar [data-b="book:money"]:not(.on)'); await step(0.3); return button(asked, '.b-win [data-do="acct"]') } },
    ...bars(asked, Object.entries(LISTS)),
  ])
}
export async function zooStill(asked: Asked): Promise<void> {
  const { page, seed, only } = asked, park = await parkOf(page), wants = (k: string): boolean => !only || only === k || !PARTS.includes(only)
  const at = (cell: number) => async (): Promise<{ x: number; y: number } | null> => { const p = await page.evaluate((c) => (window as Hooked).__run!.screenAt(c), cell); return p && p.x > 0 && p.y > 50 && p.x < 1280 && p.y < 700 ? p : null }
  if (wants('animals')) await each(asked, turned(park.pens, seed, 9).map((p): Shown => ({ kind: 'card of an animal', what: p.name, at: at(cellOf(xOf(p.corner) + 1, yOf(p.corner) + 1)) })))
  if (wants('others')) await each(asked, [
    ...turned(park.buildings.filter((b) => b.kind === 'yard' || b.kind === 'station'), seed, 3).map((b): Shown => ({ kind: 'card of a house', what: b.kind, at: at(b.corner) })),
    ...turned(ridesOf(park), seed, 2).map((r): Shown => ({ kind: 'card of a ride', what: r.name, at: at(r.stops[0]!.door) })),
    ...bars(asked, (['animals', 'houses', 'rides', 'garden'] as const).map((s) => [s, [s, s]] as const)),
  ])
}
