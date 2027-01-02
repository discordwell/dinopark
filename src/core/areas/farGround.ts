/**
 * A gondola from zone to zone, by the ground it goes over (notes/design/13, "From zone to zone"). It is kept once, with the island (`Isle.far`), its posts by the zones they stand in. Every rule of a
 * cable asks one ground of 30 by 20 squares, so the line is put before each of those it goes over by that one's own squares: a zone of his, or a piece of the island nobody has built on (`Under`). What
 * of it a zone has to know of lies in its site as `farLines`, made here and nowhere else (`derived`). Pure.
 */
import type { HeartId } from '../data/areas.ts'
import { LINE } from '../data/gondola.ts'
import { BLOCK, SQUARE_CELLS, squareAt } from '../data/squares.ts'
import type { Refusal } from '../frontback/actions.ts'
import { elsewhere, onRidge, postAt } from '../frontback/line.ts'
import { cableFault } from '../frontback/lineAct.ts'
import { cabinsOver } from '../frontback/overhead.ts'
import { KIND, N, cellOf, xOf, yOf, type FbLine, type FbPark, type LinePost } from '../frontback/park.ts'
import type { At } from '../frontback/rideSight.ts'
import { siteGround } from '../squares/ground.ts'
import { blockOf, blockSquares, holders, squareOfCell } from '../squares/zones.ts'
import { NOT_HIS, lent } from './site.ts'
import { areaName, areaOf, inWords, zonesOn, type Area, type FarLine, type FarPost, type Isle } from './state.ts'

/** The numbers these lines go by on every ground they stand on: above any the player's things take and a heart's pieces, below whoever is not his. */
export const FAR_ID = 9500
export const isFar = (id: number): boolean => id >= FAR_ID && id < NOT_HIS

type Zones = Pick<Isle, 'areas'>
/** Where a ground of 30 by 20 squares lies, in squares of the island; and whose it is, null for one nobody has built on. */
export interface Frame { readonly x: number; readonly y: number; readonly zone: HeartId | null }
export const frameOf = (zone: HeartId): Frame => { const b = blockOf(zone); return { x: b.x * SQUARE_CELLS, y: b.y * SQUARE_CELLS, zone } }
/** The island's own squares, from its north-west corner: nothing stands there by them. */
export const ISLAND: Frame = { x: 0, y: 0, zone: null }

/** A post that is known by one zone's squares, by those of another ground. */
export function postBy(isle: Zones, p: LinePost, home: HeartId, to: Frame): LinePost {
  if (p.what === 'mouth') return p
  const from = frameOf(home), own = elsewhere(p) ?? { zone: home, cell: p.what === 'station' ? p.corner : p.cell, door: p.what === 'station' ? p.door : -1, ...postAt(p), ridge: p.what === 'mast' && onRidge(areaOf(isle, home)!.site, p) }
  if (own.zone === to.zone) return p.what === 'station' ? { what: 'station', corner: own.cell, turn: p.turn, door: own.door } : { what: 'mast', cell: own.cell, high: p.high }
  const at = { ...own, x: own.x + from.x - to.x, y: own.y + from.y - to.y }
  return p.what === 'station' ? { what: 'station', corner: -1, turn: p.turn, door: -1, at } : { what: 'mast', cell: -1, high: p.high, at }
}
/** Whose ground a post stands on, and there; null for one held over nobody's land. */
export function farPost(p: LinePost, home: HeartId): FarPost | null {
  if (p.what === 'mouth') return null
  const at = elsewhere(p)
  if (!at) return { zone: home, post: p }
  if (at.zone === '') return null
  return { zone: at.zone as HeartId, post: p.what === 'station' ? { what: 'station', corner: at.cell, turn: p.turn, door: at.door } : { what: 'mast', cell: at.cell, high: p.high } }
}
export const postsBy = (isle: Zones, posts: readonly FarPost[], to: Frame): LinePost[] => posts.map((p) => postBy(isle, p.post, p.zone, to))

/** What it is called: as he named it, or by where it goes. */
export function farName(isle: Zones, line: Pick<FarLine, 'name' | 'named' | 'posts' | 'ring'>): string {
  if (line.named) return line.name
  const stops = line.posts.filter((p) => p.post.what === 'station').map((p) => p.zone), from = stops[0]!, to = stops.findLast((z) => z !== from) ?? from
  return `${areaName(isle, from)} to ${inWords(areaName(isle, to))}`
}
/** The whole line by the squares of one ground: what every rule and every picture of a gondola reads. */
export const lineBy = (isle: Zones, line: FarLine, to: Frame): FbLine => ({ ...line, name: farName(isle, line), posts: postsBy(isle, line.posts, to) })

// ------------------------------------------------------------------ what lies under a span

/** A ground under a line: a zone of his as the rules see it, or a piece of the island as the seed has it, of which only what is nobody's counts. */
export interface Under { readonly at: Frame; readonly park: FbPark }
const wilds = new WeakMap<readonly Area[], Map<string, Under>>()
/** The piece of nobody's ground that begins at a square of the grid. */
function wildAt(isle: Pick<Isle, 'areas' | 'seed'>, x: number, y: number): Under {
  let of = wilds.get(isle.areas)
  if (!of) wilds.set(isle.areas, (of = new Map()))
  const key = `${x},${y}`
  let out = of.get(key)
  if (!out) {
    const his = holders(zonesOn(isle)), mine = blockSquares({ x, y }).map((q) => his.has(q)), at: Frame = { x: x * SQUARE_CELLS, y: y * SQUARE_CELLS, zone: null }
    const kind = new Uint8Array(N), owner = new Int16Array(N).fill(-1)
    for (let c = 0; c < N; c++) if (mine[squareOfCell(xOf(c), yOf(c))]) { kind[c] = KIND.building; owner[c] = NOT_HIS }
    const { decor: _d, crated: _c, lines: _l, lineBack: _b, coasters: _k, coasterBack: _r, chalk: _h, farLines: _f, about: _a, ...bare } = isle.areas[0]!.site, far = farLinesOn(isle.areas)
    of.set(key, (out = { at, park: { ...bare, terrain: siteGround(isle.seed, { x, y }), kind, owner, pathParent: new Int16Array(N).fill(-2), laneParent: new Int16Array(N).fill(-2), pens: [], buildings: [], grounds: [], squares: mine.flatMap((m, i) => (m ? [] : [i])), ...(far.length ? { farLines: far.map((l) => ({ ...l.line, posts: l.line.posts.map((p) => postBy(isle, p, l.home, at)) })) } : {}) } }))
  }
  return out
}
/** Every line that stands, from the zones that know of it. */
function farLinesOn(areas: readonly Area[]): readonly { readonly home: HeartId; readonly line: FbLine }[] {
  const out = new Map<number, { readonly home: HeartId; readonly line: FbLine }>()
  for (const a of areas) for (const line of a.site.farLines ?? []) if (!out.has(line.id)) out.set(line.id, { home: a.id, line })
  return [...out.values()]
}

/** All of them by the island's own squares, each as it stands. */
export const linesOnIsland = (isle: Zones): readonly FbLine[] => farLinesOn(isle.areas).map(({ home, line }) => ({ ...line, posts: line.posts.map((p) => postBy(isle, p, home, ISLAND)) }))

/** Whose the island is at one of its squares; null: nobody's. */
const zoneAt = (his: ReadonlyMap<number, HeartId>, x: number, y: number): HeartId | null => his.get(squareAt(Math.floor(x / SQUARE_CELLS), Math.floor(y / SQUARE_CELLS))) ?? null
/** How far to each side of a cable its cabins reach over the next ground, squares; and how often one looks. */
const SIDE = 0.4, STEP = 0.5
/** The places along a span, squares of the island. */
const along = (a: At, b: At, step = STEP): At[] => { const long = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)), n = Math.max(1, Math.ceil(long / step)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })) }
const holdersOn = new WeakMap<readonly Area[], ReadonlyMap<number, HeartId>>()
export const hisOn = ({ areas }: Zones): ReadonlyMap<number, HeartId> => { let out = holdersOn.get(areas); if (!out) holdersOn.set(areas, (out = holders(zonesOn({ areas })))); return out }

const parks = new WeakMap<Area, FbPark>()
/** A zone as the rules see it, one value for as long as it stands as it is. */
export const parkOf = (area: Area): FbPark => { let out = parks.get(area); if (!out) parks.set(area, (out = lent(area))); return out }
/** The ground a place of the island is judged by: the zone's, or the piece of nobody's it lies in. */
export function groundAt(isle: Pick<Isle, 'areas' | 'seed'>, p: At): Under {
  const zone = zoneAt(hisOn(isle), p.x, p.y), area = zone && areaOf(isle, zone)
  if (area) return { at: frameOf(area.id), park: parkOf(area) }
  return wildAt(isle, Math.floor(p.x / SQUARE_CELLS / BLOCK.w) * BLOCK.w, Math.floor(p.y / SQUARE_CELLS / BLOCK.h) * BLOCK.h)
}
/** Every ground the cabins of a span pass over. */
function groundsUnder(isle: Pick<Isle, 'areas' | 'seed'>, a: At, b: At): readonly Under[] {
  const out = new Map<string, Under>()
  for (const p of along(a, b)) for (const [dx, dy] of [[0, 0], [SIDE, 0], [-SIDE, 0], [0, SIDE], [0, -SIDE]] as const) { const g = groundAt(isle, { x: p.x + dx, y: p.y + dy }); out.set(`${g.at.x},${g.at.y},${g.at.zone}`, g) }
  return [...out.values()]
}

/** How many squares of a span lie over his land, whichever zone's. */
export function overHis(isle: Zones, a: At, b: At): number {
  const his = hisOn(isle), all = along(a, b, 0.25), on = all.filter((p) => zoneAt(his, p.x, p.y) !== null).length, long = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
  return (long * on) / all.length
}
/** Whether a span may go on farther than `LINE.reach`, by that rule: from one zone to another, and no more than that of it over his land. */
export const spansOut = (isle: Zones, a: LinePost, b: LinePost, home: HeartId): boolean => overHis(isle, postAt(postBy(isle, a, home, ISLAND)), postAt(postBy(isle, b, home, ISLAND))) <= LINE.reach + 1e-9

/** The first thing the cabins of a span would strike on any ground but `home`'s own, or null; its square by `home`'s, -1 where it lies off that. */
export function strikes(isle: Pick<Isle, 'areas' | 'seed'>, a: LinePost, b: LinePost, home: HeartId, own: number): Refusal | null {
  const from = frameOf(home)
  for (const { at, park } of groundsUnder(isle, postAt(postBy(isle, a, home, ISLAND)), postAt(postBy(isle, b, home, ISLAND)))) {
    if (at.zone === home) continue
    const fault = cableFault(park, postBy(isle, a, home, at), postBy(isle, b, home, at), own)
    if (fault) return 'cell' in fault && typeof fault.cell === 'number' ? { ...fault, cell: fault.cell < 0 ? -1 : cellOf(xOf(fault.cell) + at.x - from.x, yOf(fault.cell) + at.y - from.y) } as Refusal : fault
  }
  return null
}

// ------------------------------------------------------------------ what a zone knows of them

const spansOf = (line: Pick<FbLine, 'posts' | 'ring'>): (readonly [LinePost, LinePost])[] => line.posts.flatMap((p, i) => { const q = line.posts[i + 1] ?? (line.ring ? line.posts[0] : undefined); return q ? [[p, q] as const] : [] })
/** The zones a line stands in or passes over. */
function touched(isle: Zones, line: FarLine): ReadonlySet<HeartId> {
  const his = hisOn(isle), out = new Set(line.posts.map((p) => p.zone))
  for (const [a, b] of spansOf({ posts: postsBy(isle, line.posts, ISLAND), ring: line.ring })) for (const p of along(postAt(a), postAt(b))) for (const [dx, dy] of [[SIDE, SIDE], [-SIDE, SIDE], [SIDE, -SIDE], [-SIDE, -SIDE]] as const) { const z = zoneAt(his, p.x + dx, p.y + dy); if (z !== null) out.add(z) }
  return out
}
/** The island with every zone told of the lines that stand on it or pass over it, as they stand now. A zone nothing has changed for is the value it was. */
export function derived(isle: Isle): Isle {
  const far = (isle.far ?? []).filter((l) => l.posts.every((p) => areaOf(isle, p.zone))), on = far.map((l) => touched(isle, l))
  const areas = isle.areas.map((a) => {
    const had = a.site.farLines ?? [], here = far.flatMap((l, i) => { if (!on[i]!.has(a.id)) return []; const now = lineBy(isle, l, frameOf(a.id)); return [had.find((x) => x.id === now.id && JSON.stringify(x) === JSON.stringify(now)) ?? now] })
    if (here.length === had.length && here.every((l, i) => l === had[i]) && (a.site.farLines === undefined) === (here.length === 0)) return a
    const { farLines: _, ...site } = a.site
    return { ...a, site: here.length ? { ...site, farLines: here } : site }
  })
  return areas.every((a, i) => a === isle.areas[i]) ? isle : { ...isle, areas }
}
/** Whether anything these lines are told by has changed between two islands: themselves, and the zones' names, land and ground. */
export const tellsAnew = (was: Isle, now: Isle): boolean =>
  was.far !== now.far || (now.far !== undefined && (was.areas.length !== now.areas.length || now.areas.some((a, i) => { const b = was.areas[i]!; return a !== b && (a.id !== b.id || a.name !== b.name || a.squares !== b.squares || a.site.terrain !== b.site.terrain) })))

/** The squares of a block the cabins of a line that stands pass over: no house that comes with a zone is set there. */
export function hungOver(isle: Zones, block: { readonly x: number; readonly y: number }): ReadonlySet<number> {
  const at: Frame = { x: block.x * SQUARE_CELLS, y: block.y * SQUARE_CELLS, zone: null }, out = new Set<number>()
  for (const { home, line } of farLinesOn(isle.areas)) for (const { cell } of cabinsOver(isle.areas[0]!.site, { posts: line.posts.map((p) => postBy(isle, p, home, at)), ring: line.ring })) if (cell >= 0) out.add(cell)
  return out
}
