/**
 * Where the man is eaten before the tunnel's door (R446, OUT_PLACE): some twelve metres out in the line of it, where the ground lies open, the animal has its way in from one side and off
 * into the dark, and nothing stands between him and it. Chosen on the night's ground before any land is laid, and the land is then laid round it (land/place/site.ts,
 * land/lay.ts), so what he sees from the door is ground he can walk.
 */
import type { BreachLevel, CellKind } from '../../contract/level.ts'
import type { OpeningOut } from '../../contract/openingNight.ts'
import { EATS, HUNTERS_BY_SIZE, OUT_PLACE as P, OUT_THERE } from '../data/openingNight.ts'
import { OPENING_PLAN } from '../data/opening.ts'
import { collidersIn, createColliderSet } from '../geom/colliders.ts'
import * as exact from '../geom/exactMath.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { GONE_ON_LAND } from '../land/gone.ts'
import { penCentre } from './animals/spawn.ts'
import { biteGround } from './biteStage.ts'

const radians = (degrees: number): number => (degrees * Math.PI) / 180
/** Ground nobody has built on or dug. */
const OPEN: ReadonlySet<CellKind> = new Set<CellKind>(['open', 'path', 'forest'])

/** Whose it is: his largest hunter that is out on this ground; with none, the one that tore the shutters. */
function eaterOf(level: BreachLevel): OpeningOut['eater'] {
  const big = level.bigOne, door = level.opening.door
  // One whose pen has become a den lies dead in it.
  const out = level.animals.filter((a) => a.state !== 'held' && a.night !== 'den' && a.away !== true && HUNTERS_BY_SIZE.includes(a.species))
    .sort((a, b) => HUNTERS_BY_SIZE.indexOf(a.species) - HUNTERS_BY_SIZE.indexOf(b.species) || Number(b.pen === big?.pen) - Number(a.pen === big?.pen) || distance(penCentre(level, a.pen), door) - distance(penCentre(level, b.pen), door) || a.pen - b.pen)[0]
  if (out !== undefined) return { species: out.species, pen: out.pen, ...(out.pen === big?.pen ? { round: true as const } : {}) }
  return { species: big?.species ?? level.opening.pair.large, pen: big?.pen ?? level.headline.pen, round: true }
}

export function outOf(level: BreachLevel): OpeningOut {
  const set = createColliderSet(level.geometry.colliders.filter((c) => (c.blocksMove || c.blocksSight) && !GONE_ON_LAND.test(c.id))), you = openingPoint(level, OPENING_PLAN.outside)
  /** Whether nothing stands within `r` of a place, and the ground there is nobody's. */
  const free = (p: Vec2, r: number): boolean => {
    const cell = cellOfWorld(p, level.cellWorldMetres)
    if (cell === null || !OPEN.has(level.grid[cell]!)) return false
    return collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => signedDistance(c.shape, p).distance < r).length === 0
  }
  const strip = (a: Vec2, b: Vec2, r: number): boolean => {
    const n = Math.max(1, Math.ceil(distance(a, b) / 1.5))
    for (let i = 0; i <= n; i++) if (!free(lerp(a, b, i / n), r)) return false
    return true
  }
  const eater = eaterOf(level), lamp = EATS[eater.species] === 'runsDown' ? P.lampBeyond : P.lamp
  const place = (metres: number, degrees: number, side: 1 | -1, leaves: number, long: number): OpeningOut => {
    const yaw = level.opening.outward - radians(degrees), away = forward(yaw), across = scale(right(yaw), side), mark = add(you, scale(away, metres)), s = radians(P.slant), M = OUT_THERE.man
    const comes = add(scale(across, exact.cos(s)), scale(away, exact.sin(s)))
    // Off into the dark: on the way it was going and away from him, by so many degrees from straight away.
    const a = radians(leaves), off = add(mark, scale(add(scale(away, exact.cos(a)), scale(across, -exact.sin(a))), long))
    const at = add(mark, add(scale(across, lamp.side), scale(away, -lamp.toward))), arm = sub(mark, at)
    return { eater, man: level.detail.inRoom, mark, stands: add(mark, add(scale(away, M.metres), scale(across, -M.aside))), from: add(mark, scale(comes, long)), off, lamp: { at, facing: exact.atan2(arm.x, arm.z) } }
  }
  const fits = (o: OpeningOut, room: number): boolean =>
    free(o.mark, room) && free(o.stands, 1.2) && free(o.lamp.at, 0.5) && strip(o.mark, o.stands, 1) && strip(add(you, scale(sub(o.mark, you), 2.5 / distance(o.mark, you))), o.mark, P.sight) && strip(o.mark, o.from, P.way) && strip(o.mark, o.off, P.way)
  // The best place first, and then with less of everything.
  for (const [room, long] of [[P.room, P.in_], [P.room, 11], [3.4, 8]] as const) {
    let best: { readonly o: OpeningOut; readonly cost: number } | null = null
    for (const [i, metres] of P.far.entries()) for (const [j, degrees] of P.degrees.entries()) for (const side of [1, -1] as const) for (const [k, leaves] of [40, 15, 65, -15].entries()) {
      const cost = i * 1.6 + j * 0.45 + k * 0.4 + (side === 1 ? 0 : 0.1)
      if (best !== null && cost >= best.cost) continue
      const o = place(metres, degrees, side, leaves, long)
      if (fits(o, room)) best = { o, cost }
    }
    if (best !== null) return best.o
  }
  // Nowhere: before the door itself, where the land has always been kept free.
  return place(P.far[0], 0, 1, 40, 8)
}

const way = (a: Vec2, b: Vec2, radius: number, from = 0): { readonly at: Vec2; readonly radius: number }[] => {
  const n = Math.max(1, Math.ceil((distance(a, b) - from) / (radius * 1.5)))
  return Array.from({ length: n + 1 }, (_, i) => ({ at: lerp(a, b, (from + ((distance(a, b) - from) * i) / n) / Math.max(1e-6, distance(a, b))), radius }))
}
/** What the opening is played on, kept free of cover, ditches and stalls: the man's place, the animal's way in and off, and the strip he sees it over; of a night from before, the bite's. */
export function openingGround(level: Pick<BreachLevel, 'opening'>): readonly { readonly at: Vec2; readonly radius: number }[] {
  const { out } = level.opening
  if (out === undefined) return biteGround(level)
  return [{ at: out.mark, radius: 7 }, { at: out.stands, radius: 4.4 }, ...way(out.mark, out.from, 4.4, 5), ...way(out.mark, out.off, 4.4, 5), ...way(out.mark, out.stands, 3), ...way(openingPoint(level, OPENING_PLAN.outside), out.mark, 6)]
}
