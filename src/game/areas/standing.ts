/**
 * Where one of the park's own stands in an area so that he can be seen (R399, R408, R412): on ground that carries him, on nothing that was planted, and with no house and no wood between him
 * and the view, which always looks from the south-east. Metres of the area. No page in it.
 */
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { KIND, cellOf, type FbPark } from '../../core/frontback/park.ts'
import { spotUnder, spotsOf } from '../../core/frontback/pieces.ts'
import { standsOpen } from '../running/eveningCrowd.ts'

export interface At { readonly x: number; readonly z: number }

const cellAt = (x: number, z: number): number => cellOf(Math.floor(x / M), Math.floor(z / M))
/** Metres he keeps off what was planted. */
const OFF = 1.4
const plantedIn = new WeakMap<object, ReadonlySet<number>>()
/** The garden's spots with something on them that nobody walks through: Reyes stood in the flowers far-8 had set him (5097). */
function planted(site: Pick<FbPark, 'decor'>): ReadonlySet<number> {
  const { decor } = site
  if (!decor?.length) return NONE
  let on = plantedIn.get(decor)
  if (!on) plantedIn.set(decor, (on = new Set(decor.flatMap((p) => (SCENERY[p.kind].place === 'walk' ? [] : spotsOf(p) ?? [])))))
  return on
}
const NONE: ReadonlySet<number> = new Set()

/** Where one of the park's own may stand: where guests do, and on the keepers' lanes, where they do not (a bench with nothing but lanes about it had nobody, looked at 2026-12-27). */
export function stands(site: FbPark, x: number, z: number): boolean {
  const c = cellAt(x, z), on = planted(site)
  return (standsOpen(site, x, z) || (c >= 0 && site.kind[c] === KIND.lane)) && !(on.size > 0 && [-OFF, OFF].some((dx) => [-OFF, OFF].some((dz) => on.has(spotUnder(x + dx, z + dz)))))
}

/** Metres a house and a wood stand up on the plan, and how much of its height a thing hides on the ground behind it for each metre. */
const TALL = { house: 28, wood: 13 } as const, RISE = Math.tan((PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180), STEP = 4
/** Whether the view sees somebody there: up the line to it stands no house and no wood. */
export function inSight(site: Pick<FbPark, 'kind' | 'terrain'>, x: number, z: number): boolean {
  for (let d = STEP; d * RISE < TALL.house; d += STEP) {
    const c = cellAt(x + d * Math.SQRT1_2, z + d * Math.SQRT1_2)
    if (c < 0) return true
    const k = site.kind[c]
    if (k === KIND.building || k === KIND.plot || (k === KIND.free && site.terrain[c] === 'forest' && d * RISE < TALL.wood)) return false
  }
  return true
}

/** Metres from the thing he stands, the nearest first; and to which side of it, those first where neither hides the other from the view. */
const OUT = [8, 11, 14] as const, SIDES = [[1, -1], [-1, 1], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, -1]] as const
/** A place beside a thing, to stand at it: the nearest first, and one in sight before one that is not. Null: there is none. */
export function besideIt(site: FbPark, at: At): At | null {
  let any: At | null = null
  for (const out of OUT) for (const [dx, dz] of SIDES) {
    const k = out / Math.hypot(dx, dz), x = at.x + dx * k, z = at.z + dz * k
    if (!stands(site, x, z)) continue
    if (inSight(site, x, z)) return { x, z }
    any ??= { x, z }
  }
  return any
}

/** A place before a door, and how far he goes from it and back: metres east and south; none where there is no room for it. */
export interface Post extends At { readonly beat: At | null }
/** From where on and how far from the door they are looked for a place, metres, how fine; how far apart two of them stand; and how long a beat is, and the least that is one. */
const STEPS = 8, ROUND = 66, FINE = 3, APART = 7, BEAT = { long: 15, least: 6 } as const
const ALONG = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const
const postsIn = new WeakMap<FbPark, Map<string, readonly Post[]>>()
/**
 * Places for `n` of them before a door, the nearest first, each in sight: behind their own house nobody finds them (far-8 looked at a station for an hour and a half of the day after a hunt
 * and saw nobody). Where a door has none in sight, the nearest there are; fewer than `n` where there is no more ground.
 */
export function beforeDoor(site: FbPark, door: At, n: number): readonly Post[] {
  const key = `${door.x},${door.z},${n}`, kept = postsIn.get(site) ?? new Map<string, readonly Post[]>()
  postsIn.set(site, kept)
  const had = kept.get(key)
  if (had) return had
  const all: (At & { readonly off: number })[] = []
  for (let x = door.x - ROUND; x <= door.x + ROUND; x += FINE) for (let z = door.z - ROUND; z <= door.z + ROUND; z += FINE) {
    const d = Math.hypot(x - door.x, z - door.z)
    // Not on the doorstep itself, where the lane or the walk comes in.
    if (d >= STEPS && d <= ROUND && stands(site, x, z)) all.push({ x, z, off: d + (inSight(site, x, z) ? 0 : 1000) })
  }
  all.sort((a, b) => a.off - b.off || a.x - b.x || a.z - b.z)
  const spots: At[] = []
  for (const p of all) { if (spots.length === n) break; if (spots.every((q) => Math.hypot(p.x - q.x, p.z - q.z) >= APART)) spots.push({ x: p.x, z: p.z }) }
  const walks: At[] = [...spots], out = spots.map((p, i): Post => {
    // Every other one goes up and down; the rest stand, and are there to be spoken to.
    let beat: At | null = null
    if (i % 2 === 0) for (const [dx, dz] of ALONG) {
      let long = 0
      for (let d = FINE; d <= BEAT.long; d += FINE) {
        const x = p.x + dx * d, z = p.z + dz * d
        if (!stands(site, x, z) || !inSight(site, x, z) || walks.some((q) => q !== p && Math.hypot(x - q.x, z - q.z) < APART - 2)) break
        long = d
      }
      if (long >= BEAT.least && long > (beat ? Math.abs(beat.x + beat.z) : 0)) beat = { x: dx * long, z: dz * long }
    }
    if (beat) for (let u = 0.25; u <= 1; u += 0.25) walks.push({ x: p.x + beat.x * u, z: p.z + beat.z * u })
    return { ...p, beat }
  })
  kept.set(key, out)
  return out
}
