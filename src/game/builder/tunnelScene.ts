/**
 * The glass tunnels on the plan (R351), whichever ride they are of: from the ride's middle line through somebody's home to the ribs, the
 * panes and the two gateways of the art. The frame goes into the ride's own mesh; the panes are one see-through mesh a ride.
 */
import { DoubleSide, Mesh, MeshBasicMaterial, type BufferGeometry, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { TUNNEL_ART, tunnel, type TunnelInks, type TunnelSpot } from '../../assets/looks/brochure/tunnel/index.ts'
import type { Cut, V } from '../../assets/looks/brochure/ink.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { cellOf, type FbLine, type FbPark } from '../../core/frontback/park.ts'
import { homeOf, lineWays } from '../../core/frontback/tunnel.ts'
import { middleAt } from './rideWays.ts'

type P = { readonly x: number; readonly y: number; readonly h: number }
/** One tunnel's middle line, `h` metres up the ride in it. */
export type GlassWay = readonly P[]

/** The stretches of a track that run in glass, each with the point it begins at. A part of a track that begins where the glass before it ends has that one point of it, and no glass of its own. */
export function glassWays(points: readonly (P & { readonly glass?: true })[]): readonly GlassWay[] {
  const out: P[][] = []
  points.forEach((p, i) => { if (!p.glass) return; if (points[i - 1]?.glass) out.at(-1)!.push(p); else out.push([...(points[i - 1] ? [points[i - 1]!] : []), p]) })
  return out.filter((way) => way.length > 1)
}
/** And of a line's cable. */
export const mouthWays = (park: FbPark, line: Pick<FbLine, 'posts' | 'ring'>): readonly GlassWay[] => lineWays(park, line).map((w) => w.way.map((p) => ({ ...p, ...middleAt(park, line, p.s) })))

const spotsOf = (way: GlassWay): TunnelSpot[] => way.map((p, i): TunnelSpot => {
  const a = way[Math.max(0, i - 1)]!, b = way[Math.min(way.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = (b.x - a.x) / l, z = (b.y - a.y) / l
  return { at: [p.x * M, 0, p.y * M], ahead: [x, 0, z], right: [-z, 0, x], rise: Math.max(0, p.h - TUNNEL_ART.floorM) }
})
const back = (s: TunnelSpot): TunnelSpot => ({ at: s.at, rise: s.rise, ahead: s.ahead.map((x) => -x) as V, right: s.right.map((x) => -x) as V })

interface Laid { readonly spots: readonly TunnelSpot[]; readonly ribs: readonly TunnelSpot[]; readonly gates: readonly [TunnelSpot, TunnelSpot] }
/** The places its ribs stand at: its two ends, and as evenly between them as the places it has allow. */
export function ribsAlong(spots: readonly TunnelSpot[], every: number = TUNNEL_ART.ribM): TunnelSpot[] {
  const s = [0]
  for (let i = 1; i < spots.length; i++) s.push(s[i - 1]! + Math.hypot(spots[i]!.at[0] - spots[i - 1]!.at[0], spots[i]!.at[2] - spots[i - 1]!.at[2]))
  const long = s.at(-1)!, n = Math.max(1, Math.round(long / every))
  return Array.from({ length: n + 1 }, (_, k) => {
    const at = (long * k) / n, j = Math.max(1, s.findIndex((x) => x >= at - 1e-6)), a = spots[j - 1]!, b = spots[j]!, t = Math.min(1, Math.max(0, (at - s[j - 1]!) / Math.max(1e-6, s[j]! - s[j - 1]!))), mix = (p: V, q: V): V => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
    return { at: mix(a.at, b.at), ahead: mix(a.ahead, b.ahead), right: mix(a.right, b.right), rise: a.rise + (b.rise - a.rise) * t }
  })
}
/** The stretch of a way that lies in somebody's home, a step to each side of its fence, and the two places it crosses that at, each looking in. */
function laidOf(park: FbPark, way: GlassWay): Laid {
  const spots = spotsOf(way), cells = homeOf(park, way)?.cells, home = way.map((p) => cells?.has(cellOf(Math.floor(p.x), Math.floor(p.y))) === true)
  const first = home.indexOf(true), last = home.lastIndexOf(true)
  // Over ground where nobody lives (it cannot stand there) all of it is drawn, for the hand to show in red.
  const a = first < 0 ? 0 : Math.max(0, first - 1), b = last < 0 ? way.length - 1 : Math.min(way.length - 1, last + 1)
  const own = spots.slice(a, b + 1)
  return { spots: own, ribs: ribsAlong(own), gates: [spots[a]!, back(spots[b]!)] }
}

/** Ribs, sills, bed and gateways of every tunnel of a ride, into the ride's own cut. */
export function layFrames(m: Cut, park: FbPark, ways: readonly GlassWay[], ink: TunnelInks, blinds = false): void {
  for (const w of ways) {
    const { spots, ribs, gates } = laidOf(park, w)
    tunnel.frame(m, spots, ribs, ink)
    if (blinds) tunnel.blinds(m, spots, ink)
    for (const g of gates) tunnel.gate(m, g, ink)
  }
}

let glass: MeshBasicMaterial | null = null
/** The one material of all panes by day: seen through from both sides, never hiding what is in it. */
const glassStock = (): MeshBasicMaterial => (glass ??= new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide, forceSinglePass: true }))
/** The panes of every tunnel of a ride as one mesh; null for a ride with none. */
export function panesOf(park: FbPark, ways: readonly GlassWay[]): Mesh | null {
  if (!ways.length) return null
  const all = ways.map((w) => tunnel.panes(laidOf(park, w).ribs)), one: BufferGeometry = all.length > 1 ? mergeGeometries(all) : all[0]!
  if (all.length > 1) for (const g of all) g.dispose()
  const mesh = new Mesh(one, glassStock())
  mesh.renderOrder = 3
  mesh.name = PANES
  return mesh
}
const PANES = 'the glass of a ride'
/** The glass tunnels of the rides in what is drawn of them: "Show tunnels" leaves them their full strength, for they are tunnels too and stand above the ground. */
export const glassOf = (rides: Object3D | undefined): readonly Object3D[] => rides?.getObjectsByProperty('name', PANES) ?? []
export const GLASS_HIGH = TUNNEL_ART.topM
