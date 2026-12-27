/**
 * The men who came home with him, where they are (R408; core/areas/crew.ts): each by the door of the house he works in, up and down before it, and some afternoons on foot to the stone
 * or the wreath of one who did not come back. Before the player's eyes he walks there; where nobody looks he is there. Pointed at he says a sentence. No page in it.
 */
import type { EntityView } from '../../contract/view.ts'
import { menAt, whereIs, type Whereabouts } from '../../core/areas/crew.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { H, KIND, N, W, cellOf, isPath, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { crewSays } from '../../core/view/crewWords.ts'
import { besideIt, stands } from './whoWasThere.ts'

interface At { readonly x: number; readonly z: number }
/** Metres a second on an errand, and on his beat before the door; how long that is, metres, and how far apart two stand who work in one house. */
const GOES = 16, BEAT = { pace: 3.2, long: 15, apart: 7, rests: 5 } as const
/** Pixels of the page within which he is pointed at. */
const PICK = 26

const cellAt = (p: At): number => cellOf(Math.floor(p.x / M), Math.floor(p.z / M))
const open = (site: FbPark, c: number): boolean => { const k = site.kind[c]!; return (k === KIND.free || k === KIND.lane || isPath(k)) && site.terrain[c] !== 'water' && site.terrain[c] !== 'ridge' }
/** The way on foot from one place to another over what is walked on or lies free, by the squares; null where there is none. */
export function wayOnFoot(site: FbPark, from: At, to: At): readonly At[] | null {
  const a = cellAt(from), b = cellAt(to)
  if (a < 0 || b < 0) return null
  if (a === b) return [to]
  const came = new Int32Array(N).fill(-1), queue = [a]
  came[a] = a
  for (let i = 0; i < queue.length && came[b]! < 0; i++) {
    const c = queue[i]!, x = xOf(c), y = yOf(c)
    for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      const n = u < 0 || v < 0 || u >= W || v >= H ? -1 : v * W + u
      if (n >= 0 && came[n]! < 0 && (n === b || open(site, n))) { came[n] = c; queue.push(n) }
    }
  }
  if (came[b]! < 0) return null
  const cells: number[] = []
  for (let c = b; c !== a; c = came[c]!) cells.push(c)
  return [...cells.reverse().slice(0, -1).map((c) => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })), to]
}

interface Walker { readonly name: string; area: HeartId; x: number; z: number; facing: number; way: At[]; to: string; walks: boolean; at: Whereabouts }
export interface CrewWalk {
  /** Where each in the area in view stands, for whoever plays the page by script. */
  where(): readonly { readonly name: string; readonly x: number; readonly z: number; readonly at: string }[]
  /** `on`: whether a place of the area in view is on the page. */
  frame(isle: Isle, area: HeartId | null, hour: number, time: number, on: (x: number, z: number) => boolean, seconds: number, away?: string | null): void
  views(half: number, time: number): readonly EntityView[]
  /** Whoever is under the pointer, what he says, and where he stands. */
  under(pointer: { readonly x: number; readonly y: number } | null, page: (x: number, z: number, y: number) => { readonly x: number; readonly y: number } | null, isle: Isle): { readonly text: string; readonly at: At } | null
}
export function createCrewWalk(): CrewWalk {
  const men = new Map<string, Walker>()
  let shown: HeartId | null = null
  /** Where he stands there: by the stone and not on it, before his door, and not on another's toes. */
  const spotOf = (site: FbPark, w: Whereabouts, nth: number): At => {
    if (w.kind !== 'post') return besideIt(site, w.at) ?? w.at
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) { const p = { x: w.at.x + dx * (4 + nth * BEAT.apart), z: w.at.z + dz * (4 + nth * BEAT.apart) }; if (stands(site, p.x, p.z)) return p }
    return w.at
  }
  return {
    where: () => [...men.values()].filter((w) => w.area === shown).map((w) => ({ name: w.name, x: Math.round(w.x), z: Math.round(w.z), at: w.way.length ? `on the way to ${w.at.kind}` : w.at.kind })),
    // `away`: he stands somewhere else just now, as one who was there (R399).
    frame(isle, area, hour, time, on, seconds, away = null) {
      shown = area
      const all = isle.crew?.men ?? []
      for (const name of [...men.keys()]) if (!all.some((m) => m.name === name)) men.delete(name)
      all.forEach((m, i) => {
        const at = whereIs(isle, i, hour), site = at && areaOf(isle, at.area)?.site
        if (!at || !site || m.name === away) { men.delete(m.name); return }
        const nth = at.kind === 'post' && m.post ? menAt(isle, m.post.area, m.post.building).indexOf(m.name) : 0, spot = spotOf(site, at, nth), to = `${at.area}:${at.kind}:${spot.x}:${spot.z}`
        let w = men.get(m.name)
        if (!w) men.set(m.name, (w = { name: m.name, area: at.area, ...spot, facing: 0, way: [], to, walks: false, at }))
        const seen = (p: At, a: HeartId): boolean => area === a && on(p.x, p.z)
        if (w.to !== to) {
          const way = w.area === at.area && (seen(w, w.area) || seen(spot, at.area)) ? wayOnFoot(site, w, spot) : null
          if (way) {
            // From where nobody looks he comes in at the edge of the view: on foot from a yard far off he had not been there by evening (looked at, 2026-12-27).
            const first = seen(w, w.area) ? 0 : Math.max(0, way.findIndex((p) => seen(p, at.area)))
            if (first > 0) { w.x = way[first - 1]!.x; w.z = way[first - 1]!.z }
            w.way = way.slice(first)
            w.to = to
            w.at = at
          }
          else if (!seen(w, w.area) && !seen(spot, at.area)) Object.assign(w, { area: at.area, ...spot, way: [], to, at })
          // With no way there on foot he stays as long as anybody looks.
        }
        // And once he is out of it, with nobody looking at where he goes, he is there.
        if (w.way.length && !seen(w, w.area) && !seen(spot, at.area)) Object.assign(w, { ...spot, way: [] })
        w.walks = false
        if (w.way.length) {
          let left = GOES * seconds
          while (w.way.length && left > 0) {
            const next = w.way[0]!, d = Math.hypot(next.x - w.x, next.z - w.z)
            if (d > 0.01) w.facing = Math.atan2(next.x - w.x, next.z - w.z)
            if (d <= left) { w.x = next.x; w.z = next.z; w.way.shift(); left -= d } else { w.x += ((next.x - w.x) / d) * left; w.z += ((next.z - w.z) / d) * left; left = 0 }
          }
          w.walks = true
        } else if (w.at.kind === 'post') {
          // Up and down before the door, with a stop at each end.
          const lap = (BEAT.long / BEAT.pace + BEAT.rests) * 2, t = (time + i * 7.3) % lap, half = lap / 2, u = Math.min(1, (t % half) * BEAT.pace / BEAT.long), out = t < half
          const x = spot.x + (out ? u : 1 - u) * BEAT.long
          if (stands(site, spot.x + BEAT.long, spot.z)) { w.walks = u < 1; w.facing = out === u < 1 ? Math.PI / 2 : -Math.PI / 2; w.x = x; w.z = spot.z }
        } else w.facing = Math.atan2(w.at.at.x - w.x, w.at.at.z - w.z)
      })
    },
    views: (half, time) => [...men.values()].filter((w) => w.area === shown).map((w, i): EntityView => ({
      key: `crew:${w.name}`, asset: 'person.detail', at: { x: w.x, y: 0.12, z: w.z }, facing: w.facing, clip: w.walks ? 'walk' : 'idle', clipTime: time + i * 1.3,
      variant: Math.max(0, ROSTER.indexOf(w.name)), scale: Math.max(1.7, Math.min(3.2, half / 30)), length: null, tint: 'none',
    })),
    under(pointer, page, isle) {
      if (!pointer || !isle.crew) return null
      let best: Walker | null = null, near = PICK
      for (const w of men.values()) if (w.area === shown) { const p = page(w.x, w.z, 2), d = p ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : Infinity; if (d < near) { near = d; best = w } }
      if (!best) return null
      const nth = isle.crew.men.findIndex((m) => m.name === best!.name), post = isle.crew.men[nth]?.post, { at } = best
      return { text: `${best.name}: “${crewSays(best.name, isle.day - isle.crew.day, nth, post ? menAt(isle, post.area, post.building) : [], at.kind === 'post' || best.way.length ? null : at.names, at.kind === 'stone')}”`, at: { x: best.x, z: best.z } }
    },
  }
}
