/**
 * The men who came home with him, where they are (R408; core/areas/crew.ts): each by the door of the house he works in, some of them up and down before it, and some afternoons on foot to
 * the stone or the wreath of one who did not come back. Before the player's eyes he walks there; where nobody looks he is there. Pointed at, it says who he is. No page in it.
 */
import type { EntityView } from '../../contract/view.ts'
import { huntToday, isOut, menAt, whereIs, type Whereabouts } from '../../core/areas/crew.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { wayOnFoot } from '../../core/frontback/onFoot.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { crewSays } from '../../core/view/crewWords.ts'
import { beforeDoor, besideIt, type At, type Post } from '../running/standing.ts'

/** Metres a second on an errand, and on his beat before the door, and seconds he rests at each end of it. */
const GOES = 16, BEAT = { pace: 3.2, rests: 5 } as const
/** Pixels of the page within which he is pointed at. */
const PICK = 26
/** The way he looks who only stands there: at whoever looks at him. */
const TO_VIEW = Math.PI / 4

interface Walker { readonly name: string; area: HeartId; x: number; z: number; facing: number; way: At[]; to: string; walks: boolean; at: Whereabouts }
export interface CrewWalk {
  /** Where each in the area in view stands, or in one beside it. */
  where(area?: HeartId): readonly { readonly name: string; readonly x: number; readonly z: number; readonly at: string }[]
  /** `on`: whether a place of the area in view, or of one that lives `beside` it, is on the page. `away`: who stands somewhere else just now, as one who was there (R399). */
  frame(isle: Isle, area: HeartId | null, tick: number, time: number, on: (x: number, z: number, area: HeartId) => boolean, seconds: number, away?: readonly (string | null)[], beside?: readonly HeartId[]): void
  /** Of the area in view, or of one beside it. */
  views(half: number, time: number, area?: HeartId): readonly EntityView[]
  /** Who is under the pointer, and where he stands. */
  under(pointer: { readonly x: number; readonly y: number } | null, page: (x: number, z: number, y: number) => { readonly x: number; readonly y: number } | null, isle: Isle): { readonly text: string; readonly at: At } | null
}
export function createCrewWalk(): CrewWalk {
  const men = new Map<string, Walker>()
  /** Those who are out with the truck. */
  const out = new Set<string>()
  let shown: HeartId | null = null
  /** Where he stands there: by the stone and not on it, before his door, and not on another's toes. */
  const spotOf = (site: FbPark, w: Whereabouts, nth: number, of: number): Post => (w.kind === 'post' ? beforeDoor(site, w.at, of)[nth] : null) ?? { ...(besideIt(site, w.at) ?? w.at), beat: null }
  return {
    where: (area) => [...men.values()].filter((w) => w.area === (area ?? shown)).map((w) => ({ name: w.name, x: Math.round(w.x), z: Math.round(w.z), at: w.way.length ? `on the way to ${w.at.kind}` : w.at.kind })),
    frame(isle, area, tick, time, on, seconds, away = [], beside = []) {
      shown = area
      const all = isle.crew?.men ?? [], hunt = huntToday(isle)
      for (const name of [...men.keys()]) if (!all.some((m) => m.name === name)) men.delete(name)
      all.forEach((m, i) => {
        const at = whereIs(isle, i, tick), site = at && areaOf(isle, at.area)?.site
        if (isOut(hunt, m.name, tick)) out.add(m.name)
        if (!at || !site || away.includes(m.name)) { men.delete(m.name); return }
        const mates = m.post ? menAt(isle, m.post.area, m.post.building) : [], post = spotOf(site, at, mates.indexOf(m.name), mates.length), spot = { x: post.x, z: post.z }, to = `${at.area}:${at.kind}:${spot.x}:${spot.z}`
        const seen = (p: At, a: HeartId): boolean => (area === a || beside.includes(a)) && on(p.x, p.z, a)
        let w = men.get(m.name)
        if (!w) {
          men.set(m.name, (w = { name: m.name, area: at.area, ...spot, facing: TO_VIEW, way: [], to, walks: false, at }))
          // Back from a hunt while he looks: from the doorstep, where they have got down.
          if (out.delete(m.name) && seen(spot, at.area)) Object.assign(w, { ...at.at, way: [spot] })
        }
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
        } else if (w.to !== to) { /* he cannot get there on foot, and is looked at */ }
        else if (w.at.kind !== 'post') w.facing = Math.atan2(w.at.at.x - w.x, w.at.at.z - w.z)
        // Home from a hunt they stand there, all of them.
        else if (!post.beat || hunt) Object.assign(w, { ...spot, facing: TO_VIEW })
        else {
          const { x, z } = post.beat, long = Math.hypot(x, z), half = long / BEAT.pace + BEAT.rests, t = (time + i * 7.3) % (half * 2), u = Math.min(1, ((t % half) * BEAT.pace) / long), goes = t < half, k = goes ? u : 1 - u
          Object.assign(w, { x: spot.x + x * k, z: spot.z + z * k, walks: u < 1, facing: goes === u < 1 ? Math.atan2(x, z) : Math.atan2(-x, -z) })
        }
      })
    },
    views: (half, time, area) => [...men.values()].filter((w) => w.area === (area ?? shown)).map((w, i): EntityView => ({
      key: `crew:${w.name}`, asset: 'person.detail', at: { x: w.x, y: 0.12, z: w.z }, facing: w.facing, clip: w.walks ? 'walk' : 'idle', clipTime: time + i * 1.3,
      variant: Math.max(0, ROSTER.indexOf(w.name)), scale: Math.max(1.7, Math.min(3.2, half / 30)), length: null, tint: 'none',
    })),
    under(pointer, page, isle) {
      let best: Walker | null = null, near = PICK
      if (pointer && isle.crew) for (const w of men.values()) if (w.area === shown) { const p = page(w.x, w.z, 2), d = p ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : Infinity; if (d < near) { near = d; best = w } }
      if (!best) return null
      const { name, at, way, x, z } = best
      return { text: crewSays(name, at.kind === 'post' || way.length > 0 ? null : at.names), at: { x, z } }
    },
  }
}
