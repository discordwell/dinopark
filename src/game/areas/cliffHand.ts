/**
 * What the hand shows at the cliffs before a click (R275): a mast, with the net as it would hang from it and all it would
 * take in; a lookout, with what of the net it sees. The question of the place is told by these and by nothing else:
 * every line is what the net gives (room, a new thing to watch) or what it takes (an animal gone dark, a view lost).
 */
import type { Object3D } from 'three'
import { areaAct, tryAct, type AreaAct, type Tried } from '../../core/areas/acts.ts'
import { coveredBy, fanOf, ropeTo, shadeOf, takesMast } from '../../core/areas/net.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { LENT_M } from '../../core/areas/site.ts'
import type { Area, Isle } from '../../core/areas/state.ts'
import { NET } from '../../core/data/areas.ts'
import { N, TURNS, xOf, yOf, type Turn } from '../../core/frontback/park.ts'
import { money } from '../builder/panels.ts'
import { COME, SHOWS_IN_VIEW } from './areasWords.ts'
import { handNo } from './isleNo.ts'
import { HEAD, netInHand } from './cliffs.ts'
import type { Wash } from './groundMarks.ts'

export interface MastHand {
  readonly act?: AreaAct | null
  readonly tried?: Tried | null
  readonly lines: readonly string[]
  readonly bad?: boolean
  readonly washes: readonly Wash[]
  readonly three?: { readonly root: Object3D; dispose(): void } | null
  /** The rock it stands on, which may lie two squares from the pointer, and how high it is with the mast: its words keep off it. */
  readonly ground?: readonly [number, number, number]
}

const good = (s: string): string => `<span class="good">${s}</span>`, bad = (s: string): string => `<span class="bad">${s}</span>`
const guests = (n: number): string => `<span class="n ${n > 0 ? 'good' : 'bad'}">${COME(n)}</span>`

/** The rock nearest the pointer that a mast could stand on: within two squares and a half, or none. */
function rockUnder(area: Area, hover: number, rocks: readonly number[]): number | null {
  let best: number | null = null, far = 2.6
  for (const c of rocks) { const d = Math.hypot(xOf(c) - xOf(hover), yOf(c) - yOf(hover)); if (d < far) { far = d; best = c } }
  return best ?? (area.site.terrain[hover] === 'ridge' ? hover : null)
}

/** Of the rocks in reach those that take a mast now, money aside: what goes round the net keeps it from coming down over that (D157). */
const takes = new WeakMap<Area, ReadonlySet<number>>()
function takesNow(isle: Isle, area: Area, near: readonly number[]): ReadonlySet<number> {
  let out = takes.get(area)
  if (!out) takes.set(area, (out = new Set(near.filter((cell) => areaAct({ ...isle, cashM: LENT_M }, { do: 'mast', area: area.id, cell }).ok))))
  return out
}

export function mastInHand(isle: Isle, area: Area, hover: number | null, washes: readonly Wash[]): MastHand {
  const sky = area.sky!, now = coveredBy(sky.masts)
  const all = Array.from({ length: N }, (_, c) => c).filter((c) => takesMast(area, c)), near = all.filter((c) => ropeTo(sky.masts, c) <= NET.reach), can = takesNow(isle, area, near)
  const marks: Wash[] = [...washes, { cells: now, colour: '#1fb6e0', opacity: 0.2, size: 1 }, { cells: near.filter((c) => can.has(c)), colour: '#ffd23f', opacity: 0.85 }, { cells: near.filter((c) => !can.has(c)), colour: '#ed4034', opacity: 0.4 }, { cells: all.filter((c) => !near.includes(c)), colour: '#fff7c9', opacity: 0.35 }]
  const at = hover === null ? null : rockUnder(area, hover, all)
  if (at === null) return { washes: marks, lines: hover === null ? [] : [can.size ? 'A mast needs rock' : bad(near.length ? 'Rocks in reach are blocked: point at one to see why.' : 'No rock in reach')] }
  const act: AreaAct = { do: 'mast', area: area.id, cell: at }
  const asked = tryAct(isle, act), short = !asked.ok && asked.refusal.code === 'cash', t = short ? tryAct({ ...isle, cashM: LENT_M }, act) : asked
  if (!t.ok) return { act, tried: t, washes: [...marks, { cells: [at], colour: '#ed4034', opacity: 0.7, size: 1 }], lines: [bad(handNo(isle, act, t.refusal))], bad: true }
  const was = t.before.areas.find((a) => a.area.id === area.id)!, is = t.after.areas.find((a) => a.area.id === area.id)!
  const had = new Set(now), more = is.sky!.cells.filter((c) => !had.has(c))
  marks.push({ cells: more, colour: '#1fb6e0', opacity: 0.5, size: 1 })
  const lines = [short ? bad(handNo(isle, act, (asked as Extract<Tried, { ok: false }>).refusal)) : `<span class="n">${money(t.priceM)}</span>`]
  const room = is.sky!.room - was.sky!.room
  lines.push(`<span class="n">+${more.length} squares under the net${room > 0 ? `, ${good(`room for ${room} more ${room === 1 ? 'pteranodon' : 'pteranodons'}`)}` : ''}</span>`)
  // What it gives them to do that they could not do before, whether or not a lookout sees it yet.
  if (is.sky!.water && !was.sky!.water) lines.push(good('Water below: pteranodons will dive for fish'), ...(is.sky!.shows.includes('dive') ? [] : ['<span class="dim">No lookout has a view of this water</span>']))
  if (is.sky!.flight >= NET.glide && was.sky!.flight < NET.glide) lines.push(good('Long net: pteranodons will glide'))
  for (const p of is.sky!.pens) if (!was.sky!.pens.some((q) => q.id === p.id)) lines.push(bad(`${area.site.pens.find((q) => q.id === p.id)!.name} under the net: cannot escape, half the guests`))
  const lost = is.sky!.lookouts.filter((l) => l.under).length - was.sky!.lookouts.filter((l) => l.under).length
  if (lost > 0) lines.push(bad(lost === 1 ? '1 lookout under the net: no view' : `${lost} lookouts under the net: no view`))
  if (sky.lookouts.length && is.sky!.seen < was.sky!.seen - 0.02) lines.push(`<span class="dim">Lookouts see less of the net: ${Math.round(is.sky!.seen * 100)}%</span>`)
  const w = Math.round(t.wanted)
  if (w !== 0) lines.push(guests(w))
  return { act, tried: t, washes: marks, lines, bad: short, three: netInHand(sky.masts, at), ground: [at, 1, HEAD] }
}

/** The way a lookout held here sees most of the net; null when no way sees any. */
export function facesNet(area: Area, hover: number, moving: number): Turn | null {
  const shade = shadeOf(area), had = new Set(area.sky!.lookouts.filter((l) => l.id !== moving).flatMap((l) => fanOf(l)))
  let best: Turn | null = null, most = 0
  for (const turn of TURNS) {
    const fan = fanOf({ corner: hover, turn }).filter((c) => shade[c]), n = fan.length + fan.filter((c) => !had.has(c)).length
    if (n > most) { most = n; best = turn }
  }
  return best
}

/** What the lookout with this id would see of the net: read in the area as it would be. */
export function lookoutLines(a: AreaReading, id: number): string[] {
  const s = a.sky!, l = s.lookouts.find((q) => q.lookout.id === id)
  if (!l) return []
  if (!l.sees.length) return [bad('No view of the net: move closer')]
  const twice = l.sees.length - l.fresh
  return [
    `<span class="n">Sees ${l.sees.length} of ${s.cells.length} squares of net</span>`,
    ...(twice > 0 ? [`<span class="dim">${twice === l.sees.length ? 'All' : twice} seen from another lookout already</span>`] : []),
    ...(s.shows.length && l.fresh ? [SHOWS_IN_VIEW(s.shows)] : []),
  ]
}
