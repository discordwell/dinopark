/**
 * The hidden ways into a pen: a sunk pen has to drain. From a ditch in the ground left over, or straight from a keepers'
 * road beside the pen, a bore runs under the walk and through the pen's wall: crept through, and no hunter fits in it. From
 * the keepers' road it is the feed chute, a flap hanging at its end.
 */
import type { LandCrossing, LandPit, LandRun, LandWay } from '../../../contract/land.ts'
import { LAND } from '../../data/land.ts'
import { add, distance, scale, type Vec2 } from '../../geom/vec2.ts'
import { hash, outOfBox, sideOf } from '../ground.ts'
import { along, outOfCuts, penY, point, type Cuts } from './cuts.ts'
import { inside, SIDES, type Site, type SitePen } from './site.ts'
import { fromSegment, onto, type Tiles } from './route.ts'

export interface Drains {
  readonly pits: LandPit[]
  readonly ways: LandWay[]
  readonly pipes: LandCrossing[]
  readonly runs: LandRun[]
  /** Where the floor is kept at the yard's height, before a chute out of it. */
  readonly level: (Vec2 & { y: number })[]
  /** Which pen of which zone each leads into, and where it begins. */
  readonly into: { readonly zone: number; readonly pen: SitePen['id']; readonly from: Vec2; readonly to: Vec2 }[]
}

const D = LAND.drain

export function drainsOf(site: Site, tiles: Tiles, cuts: Cuts, ways: readonly LandWay[], streams: readonly LandWay[], decks: readonly LandCrossing[]): Drains {
  const out: Drains = { pits: [], ways: [], pipes: [], runs: [], level: [], into: [] }
  const paved = ways.filter((w) => w.kind === 'walk' || w.kind === 'drive')
  const lie: Lie = {
    paved: tiles.gapTo(paved, 6), track: tiles.gapTo(ways.filter((w) => w.kind === 'track'), 6), water: tiles.gapTo(streams, 24),
    cut: tiles.gapTo(cuts.ways.filter((w) => w.kind !== 'drive'), 8),
    deck: tiles.gapTo(decks.map((c) => ({ at: [[c.a.x, c.a.z, 0], [c.b.x, c.b.z, 0]] as const, half: 0 })), 6),
  }
  site.zones.forEach((zone, z) => {
    const pens = zone.drained ? zone.pens.filter((p) => p.sunk && p.whole && p.hatch !== null) : []
    // A chute goes into the yard: a heart's zone has none.
    const chute = zone.kept ? undefined : pens.map((p) => chuteOf(site, cuts, z, p)).filter((c) => c !== null).sort((a, b) => b.score - a.score)[0]
    const ditches = pens.map((p) => ditchOf(site, tiles, cuts, lie, out, z, p)).filter((c) => c !== null).sort((a, b) => b.score - a.score)
    const ditch = ditches.find((d) => d.pen !== chute?.pen) ?? ditches[0]
    if (ditch !== undefined) {
      out.pits.push(ditch.mouth)
      out.ways.push(ditch.way)
      out.pipes.push(ditch.pipe)
      out.into.push({ zone: z, pen: ditch.pen, from: ditch.from, to: ditch.pipe.b })
    }
    if (chute !== undefined && (ditch === undefined || chute.pen !== ditch.pen || pens.length === 1)) {
      if (chute.pipe !== null) out.pipes.push(chute.pipe)
      else out.level.push({ x: (chute.run.a.x + chute.run.b.x) / 2, z: (chute.run.a.z + chute.run.b.z) / 2, y: -LAND.cutMetres })
      out.runs.push(chute.run)
      out.into.push({ zone: z, pen: chute.pen, from: chute.from, to: chute.to })
    }
  })
  return out
}

/** Whether a bore from `a` to `b` meets no other cut but its own pen's, and comes out clear of the pen's ramps and its hatch. */
function boreClear(cuts: Cuts, pen: SitePen, a: Vec2, b: Vec2): boolean {
  const others = { pits: cuts.pits.filter((q) => q.pen !== pen.id), ways: cuts.ways }
  const n = Math.ceil(distance(a, b))
  for (let i = 0; i <= n; i++) if (outOfCuts(others, { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }) < 1.6) return false
  return [...cuts.ramps.filter((r) => r.pit === `pen:${pen.id}`).map((r) => fromSegment(r.head, r.foot, b) - r.half), ...(pen.hatch === null ? [] : [distance(pen.hatch.gate.at, b) - 3, distance(pen.hatch.at, b)])].every((d) => d > D.apart)
}

/** What lies near each square of the park: metres out of the nearest walk or road, track, stream, keepers' road and footbridge. */
interface Lie {
  readonly paved: Float32Array
  readonly track: Float32Array
  readonly water: Float32Array
  readonly cut: Float32Array
  readonly deck: Float32Array
}

function ditchOf(site: Site, tiles: Tiles, cuts: Cuts, lie: Lie, laid: Drains, z: number, pen: SitePen) {
  const y = penY(pen) + 0.05
  let best: { score: number; pen: SitePen['id']; mouth: LandPit; way: LandWay; pipe: LandCrossing; from: Vec2 } | null = null
  for (const { side, out } of SIDES) {
    const long = side === 'north' || side === 'south' ? pen.box.max.x - pen.box.min.x : pen.box.max.z - pen.box.min.z
    for (let d = 6; d <= long - 6; d += 4) {
      const wall = along(pen.box, side, d / long, out, 0)
      if (distance(wall, pen.gate.at) < D.apart) continue
      const inner = add(wall, scale(out, -1.7))
      for (const metres of D.metres) {
        // The bore, its stone mouth, and the ditch that comes to it from one side or straight on.
        const outer = add(wall, scale(out, metres))
        const middle = add(outer, scale(out, 1.8))
        const box = { min: { x: middle.x - 2.3, z: middle.z - 2.3 }, max: { x: middle.x + 2.3, z: middle.z + 2.3 } }
        if (!inside(site.bounds, middle, -8) || !boreClear(cuts, pen, add(wall, scale(out, 0.5)), outer)) continue
        const crossed = [0.25, 0.5, 0.75].some((t) => lie.paved[tiles.at(add(wall, scale(out, metres * t)))]! < 0)
        for (const go of [out, { x: -out.z, z: out.x }, { x: out.z, z: -out.x }]) {
          const far = add(middle, scale(go, D.ditch))
          let ok = true
          let score = (crossed ? 12 : 0) - metres * 0.5 + 8 * hash(Math.round(middle.x) + z, Math.round(middle.z))
          for (let s = -1; s <= D.ditch && ok; s += 1.5) {
            const p = add(middle, scale(go, s))
            const k = tiles.at(p)
            const wide = s < 3 ? 3 : 4.4 - 2.6 * (s / D.ditch)
            if (!inside(site.bounds, p, -6) || tiles.clear[k]! < wide || lie.paved[k]! < wide || lie.track[k]! < 0.5 || lie.cut[k]! < wide + 0.8 || lie.deck[k]! < 4 || lie.water[k]! < 6) ok = false
            if (ok && (cuts.pits.some((q) => q.pen === undefined && outOfBox(q.box, 0, p.x, p.z) < wide + 0.8) || laid.pits.some((q) => outOfBox(q.box, 0, p.x, p.z) < 6))) ok = false
          }
          if (ok && lie.water[tiles.at(middle)]! < 24) score += 6
          if (!ok || (best !== null && score <= best.score)) continue
          const id = `drain:${pen.id}`
          best = {
            score, pen: pen.id, from: far,
            mouth: { id: `mouth:${pen.id}`, box, y, round: 0 },
            way: { id: `ditch:${pen.id}`, kind: 'stream', half: 0.9, at: [point(middle, y), point(add(middle, scale(go, 3)), y), point(add(middle, scale(go, D.ditch * 0.6)), y * 0.62), point(far, -0.25)] },
            pipe: { id, kind: 'pipe', a: add(outer, scale(out, 0.35)), b: inner, half: 0.95, upper: 0, lower: y },
          }
        }
      }
    }
  }
  return best
}

function chuteOf(site: Site, cuts: Cuts, z: number, pen: SitePen): { score: number; pen: SitePen['id']; pipe: LandCrossing | null; run: LandRun; from: Vec2; to: Vec2 } | null {
  const { gate, out } = pen.hatch!
  const u = { x: -out.z, z: out.x }
  const side = sideOf({ box: pen.box }, gate.at)
  const yard = cuts.yards[z]!
  const y = penY(pen)
  let best: ReturnType<typeof chuteOf> = null
  for (let s = 8; s <= 40; s += 2) for (const dir of [1, -1]) {
    const wall = add(gate.at, scale(u, s * dir))
    if (sideOf({ box: pen.box }, wall) !== side || !inside(pen.box, wall, 0.1) || !inside(pen.box, add(wall, scale(u, 5 * dir)), 0.1) || distance(wall, pen.gate.at) < D.apart) continue
    const inner = add(wall, scale(out, -1.7))
    const ends = { a: add(wall, scale(u, -0.7)), b: add(wall, scale(u, 0.7)) }
    const score = 20 - Math.abs(s - 14) + 6 * hash(Math.round(wall.x), Math.round(wall.z) + z)
    if (best !== null && score <= best.score) continue
    if (!cuts.ramps.filter((r) => r.pit === `pen:${pen.id}`).every((r) => fromSegment(r.head, r.foot, inner) - r.half > D.apart)) continue
    const run: LandRun = { id: `chute:${pen.id}`, kind: 'chute', ...ends, half: 0.25, top: 2.2 }
    // Out of a yard that lies against the pen: a flap in the fence between the two floors.
    if (outOfBox(yard, 0, wall.x + out.x * 1.5, wall.z + out.z * 1.5) < 0) {
      best = { score, pen: pen.id, pipe: null, run, from: add(wall, scale(out, 2.5)), to: inner }
      continue
    }
    // Off a keepers' road that runs beside its wall: a bore through the earth between.
    for (const w of cuts.ways) {
      if (w.kind !== 'road' || !w.id.startsWith('road:')) continue
      const mid = [2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5].map((d) => add(wall, scale(out, d))).find((p) => onto(w.at, p).d < 0.6)
      if (mid === undefined) continue
      const low = onto(w.at, mid).at[2]
      const from = add(mid, scale(out, -w.half + 0.5))
      const lower = (low + y) / 2
      best = { score: score - 4, pen: pen.id, pipe: { id: `chute:${pen.id}`, kind: 'pipe', a: from, b: inner, half: 0.95, upper: 0, lower }, run, from: mid, to: inner }
    }
  }
  return best
}
