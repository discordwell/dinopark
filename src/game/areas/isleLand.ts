/**
 * What lies on the island besides its zones and what stands by its roads (roadside.ts): the roads themselves, the woods and stones where nobody owns the land, and round each zone its fence, open at
 * its halt and where a path of his crosses, with an arch there. The island's screen (areasScene.ts) and the paper map (paper/dayScenes.ts) are drawn from the same.
 */
import { islandGrowth, islandRoads, zoneArches, zoneFence, zoneLine } from '../../assets/looks/brochure/areas/isle.ts'
import { rounded, type Line } from '../../assets/looks/brochure/areas/land.ts'
import { GONDOLA } from '../../assets/looks/brochure/gondola/index.ts'
import { crossingsOn } from '../../core/areas/crossings.ts'
import { linesOnIsland } from '../../core/areas/farGround.ts'
import { areaName, waysOn, zonesOn, type Isle } from '../../core/areas/state.ts'
import { TOWN } from '../../core/data/areas.ts'
import { LINE } from '../../core/data/gondola.ts'
import { CELL_WORLD_METRES as CELL } from '../../core/data/scale.ts'
import { postAt, ropeAt, ropeOf } from '../../core/frontback/line.ts'
import type { IsleGround } from '../../core/squares/ground.ts'

type Areas = Pick<Isle, 'areas'>
type Laid = ReturnType<typeof islandRoads>

/** A road as it is drawn and driven: its corners round. */
export const drawnRoad = (line: readonly { readonly x: number; readonly z: number }[]): Line => rounded(line.map((p) => [p.x, p.z] as const), 30)

/** Metres from where a road ends before a zone's halt to the forecourt of its stop (looks/brochure/island/hotel.ts `halt`): it is drawn on up to that. */
const TO_STOP = 12
const toStops = (line: readonly { readonly x: number; readonly z: number }[], halts: readonly { readonly x: number; readonly z: number }[]): readonly { readonly x: number; readonly z: number }[] => {
  const on = (end: { readonly x: number; readonly z: number }, from: { readonly x: number; readonly z: number }): readonly { readonly x: number; readonly z: number }[] => { const d = Math.hypot(end.x - from.x, end.z - from.z) || 1; return halts.some((h) => Math.hypot(h.x - end.x, h.z - end.z) < 1) ? [{ x: end.x + ((end.x - from.x) / d) * TO_STOP, z: end.z + ((end.z - from.z) / d) * TO_STOP }] : [] }
  return [...on(line[0]!, line[1]!), ...line, ...on(line.at(-1)!, line.at(-2)!)]
}
/** What the fences and arches change with. */
export const fencesKey = (isle: Areas): string => `${zonesOn(isle).map((z) => `${z.id}:${z.squares.join('.')}`).join('|')}#${crossingsOn(isle).map((c) => `${c.at.x},${c.at.z}`).join('|')}#${isle.areas.map((a) => areaName(isle, a.id)).join('|')}`
/** `far`: as they are seen from high up. */
export function fencesOn(isle: Areas, far = false): readonly Laid[] {
  const ways = waysOn(isle), all = crossingsOn(isle), of = far ? zoneLine : zoneFence, fences = zonesOn(isle).map((z) => of(z.squares, [{ ...ways.halt(z.id), r: 19 }, ...all.filter((c) => c.a.id === z.id || c.b.id === z.id).map((c) => ({ ...c.at, r: 15 }))]))
  return far ? fences : [
    ...fences,
    zoneArches(all.map((c) => ({ at: c.at, turn: c.down ? 0 : Math.PI / 2, name: areaName(isle, c.a.id), behind: areaName(isle, c.b.id) }))),
  ]
}

/** Metres under a cabin's floor that nothing reaches, and how far to each side of its cable it takes up room; and squares from one place looked at along a line to the next. */
const CABIN = { under: 0.8, side: 2.6 } as const, ALONG = 0.15
/** Where the cabins of his gondolas from zone to zone go: the lowest within so many metres of a place of the island, over the ground. */
export function cabinsOverWild(isle: Areas): ((x: number, z: number, within: number) => number) | undefined {
  const lines = linesOnIsland(isle)
  if (!lines.length) return undefined
  const by = new Map<number, { readonly x: number; readonly z: number; readonly y: number }[]>(), key = (x: number, z: number): number => Math.floor(z / CELL) * 512 + Math.floor(x / CELL)
  for (const l of lines) {
    const rope = ropeOf({ terrain: [] }, l)
    for (let s = 0; s <= rope.long; s += ALONG) {
      const p = ropeAt(rope, s), q = ropeAt(rope, Math.min(rope.long, s + 0.05)), r = ropeAt(rope, Math.max(0, s - 0.05)), long = Math.hypot(q.x - r.x, q.y - r.y) || 1, [ax, az] = [-(q.y - r.y) / long, (q.x - r.x) / long]
      // One cable goes out and the other comes home.
      for (const side of [-GONDOLA.gaugeM, GONDOLA.gaugeM]) { const at = { x: p.x * CELL + ax * side, z: p.y * CELL + az * side, y: p.h - LINE.hangM - CABIN.under }, k = key(at.x, at.z), all = by.get(k); if (all) all.push(at); else by.set(k, [at]) }
    }
  }
  return (x, z, within) => {
    const r = within + CABIN.side
    let low = Infinity
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (const p of by.get(j * 512 + i) ?? []) if (p.y < low && Math.hypot(p.x - x, p.z - z) < r) low = p.y
    return low
  }
}

const wildKeys = new WeakMap<Isle['areas'], string>()
/** What the roads and the wild land change with, besides the roads. */
export const wildKey = (isle: Areas): string => { let k = wildKeys.get(isle.areas); if (k === undefined) wildKeys.set(isle.areas, (k = keyOf(isle))); return k }
const keyOf = (isle: Areas): string => `${zonesOn(isle).flatMap((z) => z.squares).sort((a, b) => a - b).join()}#${linesOnIsland(isle).map((l) => `${l.ring}${l.posts.map((p) => { const at = postAt(p); return `${p.what === 'mast' && p.high},${at.x},${at.y}` }).join()}`).join('|')}`
const roadsKnown = new WeakMap<Isle['areas'], readonly Line[]>()
/** His roads as they are drawn, up to the stops. */
export const roadsOn = (isle: Areas): readonly Line[] => { let r = roadsKnown.get(isle.areas); if (r === undefined) { const ways = waysOn(isle), halts = zonesOn(isle).map((z) => ways.halt(z.id)); roadsKnown.set(isle.areas, (r = ways.roads.filter((w) => !w.hidden).map((w) => drawnRoad(toStops(w.line, halts))))) } return r }
export function wildOn(isle: Areas, ground: IsleGround): { readonly roads: Laid; readonly growth: Laid } {
  const ways = waysOn(isle), zones = zonesOn(isle), roads = roadsOn(isle)
  return { roads: islandRoads(roads), growth: islandGrowth({ ground, his: new Set(zones.flatMap((z) => z.squares)), town: TOWN, roads, sits: [...zones.map((z) => ways.sits(z.id)), ways.sits('town')], ...((room) => (room ? { room } : {}))(cabinsOverWild(isle)) }) }
}
