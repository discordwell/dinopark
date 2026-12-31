/**
 * An animal in his hand on the way to somewhere else: to another zone, or to its mate (core/areas/takers.ts, newPairs.ts). Which act puts it where; and from over the whole island, where no pen is drawn in
 * the hand, the animal beside the pointer, the zones that take it lit and named at their arches, and the best place among them. On 2026-12-29 it went into a crate without a word, and what was in the hand
 * was gone from the page as he zoomed out to look for the other zone.
 */
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { AreaAct } from '../../core/areas/acts.ts'
import { ownedOf, type Owned } from '../../core/areas/bred.ts'
import { takenUp, type Goes } from '../../core/areas/newPairs.ts'
import { handServed } from '../../core/areas/servedOn.ts'
import { takersOf, type Takers } from '../../core/areas/takers.ts'
import { areaName, areaOf, inWords, waysOn, type Isle } from '../../core/areas/state.ts'
import { HATCHERY, SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { bornCoat } from '../../core/data/genes.ts'
import { colOf, rowOf, squareAt, squareIs } from '../../core/data/squares.ts'
import { forSale } from '../../core/areas/bred.ts'
import type { InHand } from '../../core/areas/places.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { COSTS_M } from '../../core/areas/faults.ts'
import { NO_WHY } from '../../core/view/refusals.ts'
import { esc, money } from '../builder/panels.ts'
import type { Tool, UiModel } from './areasUi.ts'
import { LOSES, SAY, type RoomSays } from './areasWords.ts'

export const CARRY_SAYS = {
  best: (zone: string, m: string): string => `Best place in ${zone} ${m}`,
  none: (zone: string): string => `No room in ${zone}`, another: 'another zone', alone: (mate: string): string => `No room beside ${mate}.`,
  waits: (name: string): string => `${name} waits in a crate.`,
  /** `to`: who bought it, as they are called where they ask for one. */
  sold: (name: string, m: string, to?: string): string => `${name.charAt(0).toUpperCase()}${name.slice(1)} sold${to ? ` to ${to.charAt(0).toLowerCase()}${to.slice(1)}` : ''}: +${m}.`,
  fence: (m: string): string => `+${m} for its fence`,
} as const
export const CARRY_CSS = '.ar .tip .held{display:flex;align-items:center;gap:7px;font-size:17px}.ar .tip .held svg{width:42px;height:42px;flex:none}.ar .chips .chip.here.far{font-size:16px;padding:2px 9px}'

/** Who is in the hand; null for a house, or for nothing. */
export function goesOf(isle: Isle, t: Tool | null): Goes | null {
  if (t?.kind === 'pen') return { buys: t.species }
  if (t?.kind !== 'crate' && t?.kind !== 'move') return null
  return ownedOf(isle, HATCHERY.growDays).find(({ at }) => (t.kind === 'crate' ? at.kind === 'crate' && at.key === t.key : at.kind === 'pen' && at.area === t.from && at.pen === t.id)) ?? null
}
export const whoIn = (isle: Isle, t: Tool | null): number | undefined => { const g = goesOf(isle, t); return g && !('buys' in g) ? g.who : undefined }
/** One of his by its number among the kin, wherever it is by now. */
export const ownedBy = (isle: Isle, who: number): Owned | undefined => ownedOf(isle, HATCHERY.growDays).find((o) => o.who === who)
/** Whom what is in the hand is taken to, by name. */
export const mateOf = (isle: Isle, t: Tool | null): string | null => (t && 'by' in t && t.by !== undefined ? ownedBy(isle, t.by)?.name ?? null : null)

/** What is in the hand let loose in a field; null for what can live in none. */
export const intoField = (t: Tool, area: HeartId, range: number): AreaAct | null =>
  t.kind === 'crate' ? { do: 'found', area, range, crate: t.key } : t.kind === 'move' ? { do: 'carry', area, from: t.from, pen: t.id, into: { range } } : null
/** And straight into a pen that stands empty. */
export const intoEmpty = (t: Tool, area: HeartId, pen: number): AreaAct | null =>
  t.kind === 'crate' ? { do: 'swap', area, pen, from: { kind: 'crate', key: t.key } } : t.kind === 'pen' ? { do: 'refill', area, pen, species: t.species } : t.kind === 'move' ? { do: 'carry', area, from: t.from, pen: t.id, into: { empty: pen } } : null

/** Milliseconds of a frame it may take. */
const MS = 7
export interface TakerSeek { /** The zones that take what is in the hand, and the best place as soon as it is found; null while the zones are looked for, or with nothing there that stands on ground of its own. `house`: a house that has one best place, over a zone; null over one it is not for. */ look(isle: Isle, t: Tool | null, house?: ((area: HeartId) => InHand | null) | null): Takers | null }
export function createTakerSeek(now: () => number = () => performance.now()): TakerSeek {
  let of: { readonly areas: Isle['areas']; readonly key: string } | null = null, steps: ReturnType<typeof takersOf> | null = null, found: Takers | null = null
  return {
    look(isle, t, house = null) {
      const goes = goesOf(isle, t), key = JSON.stringify(t)
      if (!t || (!goes && !house)) { of = steps = found = null; return null }
      if (of?.areas !== isle.areas || of.key !== key) {
        of = { areas: isle.areas, key }
        found = null
        steps = !goes ? takersOf(isle, null, { over: house!, field: () => null, empty: () => null }) : takersOf(isle, t.kind === 'move' && t.away ? t.from : null, { over: (area) => handServed(isle, takenUp(isle, goes, area)!.hand), field: (area, range) => intoField(t, area, range), empty: (area, pen) => intoEmpty(t, area, pen) })
      }
      for (const end = now() + MS; steps; ) {
        const s = steps.next()
        if (s.value) found = s.value
        if (s.done) steps = null
        else if (now() >= end) break
      }
      return found
    },
  }
}

const zoneIn = (isle: Isle, id: HeartId): string => inWords(areaName(isle, id))
/** Under what is in the hand while the place for it is in another zone than the one it is over: a press goes there with it. */
export function awayRoom(isle: Isle, takers: Takers | null): RoomSays | null {
  if (!takers || takers.seeks) return null
  const { best, zones } = takers, netM = best?.place.way.tried.netM ?? 0, poor = netM <= -COSTS_M
  return best ? { text: '', button: `${CARRY_SAYS.best(zoneIn(isle, best.area), money(best.place.way.priceM))}${poor ? LOSES(netM) : ''}`, good: true, ...(poor ? { poor } : {}) }
    : zones[0] ? { text: '', button: SAY.goTo(areaName(isle, zones[0])), good: true } : { text: `${CARRY_SAYS.none(CARRY_SAYS.another)}.`, button: null, good: false }
}
/** Of a place of the island that is in no zone of his, in its metres: land that is for sale is not his yet, and the sea, the lake and the town are not his. */
export const notHis = (at: { readonly x: number; readonly z: number }): string => (squareIs(squareAt(Math.floor(at.x / SQUARE_M), Math.floor(at.z / SQUARE_M))) === 'land' ? NO_WHY.landYet : NO_WHY.land)
/** Each zone that takes it by its name, at its arch, in the island's metres; a press on the name is one on the zone: at its arch he pressed land that was not his (jobs-4, 2026-12-30). */
export const farSigns = (isle: Isle, takers: Takers | null): UiModel['signs'] => {
  const ways = waysOn(isle)
  return (takers?.zones ?? []).map((id) => ({ key: `to:${id}`, gold: true, text: areaName(isle, id), act: 'enter', v: id, ...ways.halt(id) }))
}
/**
 * Beside the pointer from over the whole island: what is in the hand, by its head or, of anything else, by its picture and its name on its shelf (`face`); and why it does not go where he points (`over`): a zone
 * that has no room for it, or a place that is not his, in the island's metres. A hotel was gone from the page at the second turn of the wheel, and over the woods beside his zones nothing said that they were not his
 * (2026-12-29).
 */
export function farLines(isle: Isle, t: Tool | null, takers: Takers | null, over: HeartId | { readonly x: number; readonly z: number } | null, face: readonly [icon: string, name: string] | null): string[] {
  const g = goesOf(isle, t), his = g && ('buys' in g ? { species: g.buys, coat: bornCoat(forSale(isle, g.buys)), genes: forSale(isle, g.buys), name: animalName(g.buys) } : g)
  const [icon, name] = his ? [animalHead(his.species, his.coat ?? null, his.genes), his.name] : face ?? []
  if (!icon || !name) return []
  const no = over !== null && typeof over === 'object' ? notHis(over) : takers && over && !takers.zones.includes(over) ? CARRY_SAYS.none(zoneIn(isle, over)) : null
  return [`<span class="held">${icon}${esc(name)}</span>`, ...(no ? [`<span class="bad">${esc(no)}</span>`] : [])]
}

/** In linear light, as vertex colors are: the page's gold, and a dark edge round each zone. */
const INK = { lit: [1, 0.485, 0.021, 0.42], edge: [0.006, 0.04, 0.067, 0.8] } as const, EDGE_M = 10
/** The squares of these zones washed gold, from over the whole island. */
export interface ZonesLit { readonly root: Group; show(isle: Isle, zones: readonly HeartId[], origin: { readonly x: number; readonly z: number }): void; dispose(): void }
export function createZonesLit(): ZonesLit {
  const root = new Group(), wash = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false }))
  wash.renderOrder = 39
  wash.frustumCulled = false
  root.add(wash)
  root.visible = false
  let shown = ''
  return {
    root,
    show(isle, zones, origin) {
      root.visible = zones.length > 0
      root.position.set(-origin.x, 0, -origin.z)
      const all = zones.map((id) => areaOf(isle, id)?.squares ?? waysOn(isle).zones.find((z) => z.id === id)?.squares ?? []), key = all.map((s) => s.join()).join('|')
      if (!zones.length || key === shown) return
      shown = key
      const at: number[] = [], ink: number[] = []
      const quad = (x0: number, z0: number, x1: number, z1: number, c: readonly number[]): void => { for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]] as const) { at.push(x, 1, z); ink.push(...c) } }
      for (const squares of all) for (const q of squares) {
        const x = colOf(q) * SQUARE_M, z = rowOf(q) * SQUARE_M, x1 = x + SQUARE_M, z1 = z + SQUARE_M, other = (dx: number, dy: number): boolean => !squares.includes(squareAt(colOf(q) + dx, rowOf(q) + dy))
        quad(x, z, x1, z1, INK.lit)
        if (other(0, -1)) quad(x, z, x1, z + EDGE_M, INK.edge)
        if (other(0, 1)) quad(x, z1 - EDGE_M, x1, z1, INK.edge)
        if (other(-1, 0)) quad(x, z, x + EDGE_M, z1, INK.edge)
        if (other(1, 0)) quad(x1 - EDGE_M, z, x1, z1, INK.edge)
      }
      wash.geometry.dispose()
      wash.geometry = new BufferGeometry()
      wash.geometry.setAttribute('position', new Float32BufferAttribute(at, 3))
      wash.geometry.setAttribute('color', new Float32BufferAttribute(ink, 4))
    },
    dispose() { wash.geometry.dispose(); wash.material.dispose(); root.removeFromParent() },
  }
}
