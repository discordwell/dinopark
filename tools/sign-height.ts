// Usage: node tools/sign-height.ts [built parks, default WAY_PARKS.built] [--step=2] [--at=6.5]
// The coordinating session's ruling O (2026-12-21, R208): a place's board sign stands high enough to clear what is drawn
// round it (awnings, canopies, sunshades, bunting and a viewing platform's roof included), the height set from what is
// drawn near the signs over the way parks, not guessed. The rules' sight (src/core/breach/ringSight.ts) passes through
// everything that has no body; the screen does not. For every board sign (the airfield's, each sensor's) on the
// reference and built parks, from every point of its ring's open ground where the rules read it (a point every `step`
// metres), the eye PLAYER.eyeHeight up: for each height of the box's middle, whether its words on the face read from
// there clear everything drawn with no body (the night's scenery, the walk's life as the night lays it), each thing as
// the boxes below, read from its art. Prints per kind and height the share of the rules' reading points from which the
// whole word is clear, the things that still stand in the way at `--at`, and the drawn things whose top is over the
// box's foot within the box's reach of its middle (what the box would stand in).
import { assetSpec, type AssetName } from '../src/contract/asset-names.ts'
import type { EntityView } from '../src/contract/view.ts'
import type { WaySign } from '../src/contract/way.ts'
import { ringPoints, signFaces, signRead } from '../src/core/breach/ringSight.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { LEFT_NIGHT } from '../src/core/data/look.ts'
import { boardHalf, PLACE_SIGNS, WAY_PARKS } from '../src/core/data/mapNight.ts'
import type { Vec2 } from '../src/core/geom/vec2.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'
import { breachScenery, breachView } from '../src/core/view/firstPersonView.ts'
import { walkLife } from '../src/game/builder/walkLife.ts'

/**
 * What a drawn thing hides, as boxes in its own frame (+Z its front, metres): [x, z, wide, deep, foot, top]. Read from each
 * asset's art in src/assets/looks/brochure/assets; a thing that stands lower than the eye hides no raised word and is left out.
 */
const HIDES: Partial<Record<AssetName, readonly (readonly [number, number, number, number, number, number])[]>> = {
  // The sunshade's canopy, its edge 2.36 m up and its crown 3.27 m.
  'prop.parasol': [[0, 0, 4.38, 4.38, 2.36, 3.27]],
  // The kiosk to its awning's ridge, and the double scoop on its roof.
  'prop.ices': [[0, -0.15, 4.94, 3.53, 0, 3.67], [0, 0, 0.8, 0.8, 3.67, 5.38]],
  // The two swallowtails from the crossbar (5.1 m) down to 2.76 m, and the pennants' string under them.
  'prop.flags': [[0, 0, 4.94, 0.3, 2.7, 5.2], [0, 0, 4.5, 0.3, 1.45, 2.75]],
  // The striped roof (its fringe 5.39 m, its ridge 6.63), the deck and its rails, the stairs at each end.
  'platform.viewing': [[0, 0, 13, 4.76, 5.39, 6.65], [0, 0, 12.46, 4.38, 2.37, 4.0], [7.04, 0, 1.68, 3.6, 0, 2.83], [-7.04, 0, 1.68, 3.6, 0, 2.83]],
  // The feeding deck, its rails, its stair and its little roof.
  'platform.deck': [[0, 0, 10.83, 5.44, 2.27, 3.8], [3.6, -1.56, 4.46, 1.96, 0, 2.0], [-2.78, -1.47, 5.18, 2.42, 4.49, 4.89]],
  // A lamp post or a banner's: the post, the banner, the lantern.
  'prop.lamp': [[0, 0, 0.3, 0.3, 0, 7], [0, 0.15, 1.64, 0.1, 2.75, 5.14], [0, 0, 0.6, 0.6, 5.5, 7]],
  // The Pip signpost: its post and its board.
  'prop.sign.pip': [[0, 0, 0.3, 0.3, 0, 4], [0, 0, 1.5, 0.1, 2.5, 3.5]],
  'prop.sign.exhibit': [[0, 0, 2.4, 0.8, 0, 2]],
  // Trees: a palm's crown, a clump of heliconia, a sea almond's crown; their trunks.
  'plant.areca': [[0, 0, 0.4, 0.4, 0, 7], [0, 0, 5, 5, 5.5, 8.5]],
  'plant.heliconia': [[0, 0, 4, 4, 0, 4.8]],
  'plant.sea-almond': [[0, 0, 0.6, 0.6, 0, 4], [0, 0, 8.5, 8.5, 3.5, 7.5]],
  // A station's building, which has no body in the rules yet.
  'station.security': [[0, 0, 6.85, 5.12, 0, 5.01]],
}

/** The things of a kind the report names together. */
const GROUP: Partial<Record<AssetName, string>> = {
  'prop.parasol': 'sunshade',
  'prop.ices': 'kiosk',
  'prop.flags': 'bunting',
  'platform.viewing': 'platform',
  'platform.deck': 'platform',
  'prop.lamp': 'lamp',
  'prop.sign.pip': 'low sign',
  'prop.sign.exhibit': 'low sign',
  'plant.areca': 'tree',
  'plant.heliconia': 'tree',
  'plant.sea-almond': 'tree',
  'station.security': 'station',
}

const args = process.argv.slice(2)
const count = Number(args.find((a) => !a.startsWith('--')) ?? WAY_PARKS.built)
const step = Number(args.find((a) => a.startsWith('--step='))?.split('=')[1] ?? 2)
const at = Number(args.find((a) => a.startsWith('--at='))?.split('=')[1] ?? PLACE_SIGNS.board.y.sensor)
const HEIGHTS = Array.from({ length: 25 }, (_, i) => 3.25 + i * 0.25)
const cap = PLACE_SIGNS.board.capMetres
const eye = PLAYER.eyeHeight

/** The walk's life as the night lays it (src/game/scene/walkNight.ts, without the meadow's flowers, which stand lower than the eye). */
function walkAtNight(scenery: ReturnType<typeof breachScenery>): readonly EntityView[] {
  const plan = scenery.plan
  if (plan?.meadow === undefined) return []
  const isFixture = (e: EntityView) => !e.asset.startsWith('ground.') && !e.asset.startsWith('plant.') && !e.asset.startsWith('tile.') && !e.asset.startsWith('fence.')
  const fixtures = scenery.entities.filter(isFixture)
  return walkLife(plan.site, plan.meadow).night.filter((p) => fixtures.every((e) => Math.hypot(e.at.x - p.at.x, e.at.z - p.at.z) > LEFT_NIGHT.clearMetres))
}

interface Hider { readonly group: string; readonly asset: string; readonly x: number; readonly z: number; readonly cos: number; readonly sin: number; readonly box: readonly [number, number, number, number, number, number] }

const hidersOf = (things: readonly EntityView[], sign: WaySign): Hider[] =>
  things.flatMap((e) => {
    const boxes = HIDES[e.asset as AssetName]
    if (boxes === undefined || Math.hypot(e.at.x - sign.at.x, e.at.z - sign.at.z) > PLACE_SIGNS.readMetres + 15) return []
    const f = e.facing ?? 0
    return boxes.map((box) => ({ group: GROUP[e.asset as AssetName] ?? e.asset, asset: e.asset, x: e.at.x, z: e.at.z, cos: Math.cos(f), sin: Math.sin(f), box }))
  })

/**
 * The heights of a word's foot `h` (metres) at which the sight from `from` (the eye) to the plan point `to` passes
 * through `hider`: [low, high], or null where it misses it in plan. Its height rises along the sight, so it meets the box
 * where the height at entry is under its top and the height at exit over its foot.
 */
function blockedFoot(from: Vec2, to: Vec2, hider: Hider): readonly [number, number] | null {
  const [bx, bz, w, d, y0, y1] = hider.box
  // Into the thing's frame: world = at + R(f) local, R(f) (x, z) = (x cos + z sin, -x sin + z cos).
  const local = (p: Vec2): Vec2 => {
    const dx = p.x - hider.x, dz = p.z - hider.z
    return { x: dx * hider.cos - dz * hider.sin - bx, z: dx * hider.sin + dz * hider.cos - bz }
  }
  const a = local(from), b = local(to)
  let t0 = 0, t1 = 1
  for (const [p, q, half] of [[a.x, b.x, w / 2], [a.z, b.z, d / 2]] as const) {
    const dq = q - p
    if (Math.abs(dq) < 1e-9) {
      if (Math.abs(p) > half) return null
      continue
    }
    let u = (-half - p) / dq, v = (half - p) / dq
    if (u > v) [u, v] = [v, u]
    t0 = Math.max(t0, u)
    t1 = Math.min(t1, v)
    if (t0 > t1) return null
  }
  if (y1 <= eye) return null
  const low = t1 <= 1e-9 ? Infinity : eye + (y0 - eye) / t1
  const high = t0 <= 1e-9 ? Infinity : eye + (y1 - eye) / t0
  return low > high ? null : [low, high]
}

/** Within this many metres of the sign a thing is round it (a raised word can clear it); farther, it stands by you. [mine] */
const NEAR = 10
type Row = { kind: string; park: string; points: number; clear: number[]; lost: Map<string, number[]> }
const rows: Row[] = []
const inBox = new Map<string, number>()
for (const p of wayParks(count)) {
  const act = p.act
  const level = act.level
  const way = level.way!
  const view = breachView(act, [])
  const scenery = breachScenery(level, act.park, act.risk)
  const things = [...view.entities, ...scenery.entities, ...walkAtNight(scenery)]
  for (const sign of way.signs ?? []) {
    if (sign.place === 'town') continue
    const hiders = hidersOf(things, sign)
    const half = boardHalf(PLACE_SIGNS.names?.[sign.place] ?? '')
    // What the box would stand in: a drawn thing over the box's foot at `at` within its reach of its middle.
    for (const h of hiders) {
      const reach = Math.hypot(h.x - sign.at.x, h.z - sign.at.z)
      if (h.box[5] > at - 1.1 && reach < half * Math.SQRT2 + 0.5) inBox.set(h.group, (inBox.get(h.group) ?? 0) + 1)
    }
    const row: Row = { kind: sign.place, park: `${p.name}${sign.job === undefined ? '' : ` job ${sign.job}`}`, points: 0, clear: HEIGHTS.map(() => 0), lost: new Map() }
    const faces = signFaces(way, sign)
    const most = Math.cos((PLACE_SIGNS.gateName.offSquareDegrees * Math.PI) / 180)
    for (const q of ringPoints(level, way, sign, step)) {
      if (!signRead(level, way, sign, q)) continue
      row.points++
      // The faces read from here (no more than offSquareDegrees off square-on, within reading distance).
      const read = faces.filter((f) => {
        const dist = Math.hypot(q.x - f.middle.x, q.z - f.middle.z)
        const out = { x: -Math.sin(f.yaw), z: -Math.cos(f.yaw) }
        return dist <= PLACE_SIGNS.readMetres && ((q.x - f.middle.x) * out.x + (q.z - f.middle.z) * out.z) / Math.max(dist, 1e-6) >= most
      })
      const intervals = read.map((f) => [f.middle, ...f.ends].flatMap((to) => hiders.flatMap((h) => {
        const b = blockedFoot(q, to, h)
        return b === null ? [] : [{ b, key: `${h.group} ${Math.hypot(h.x - sign.at.x, h.z - sign.at.z) <= NEAR ? 'round the sign' : 'by you'}` }]
      })))
      const keys = new Set(intervals.flat().map(({ key }) => key))
      HEIGHTS.forEach((y, i) => {
        const [foot, crown] = [y - cap / 2, y + cap / 2]
        const clearOf = (only: string | null) => intervals.some((list) => list.every(({ b, key }) => (only !== null && key !== only) || crown < b[0] || foot > b[1]))
        if (clearOf(null)) row.clear[i]!++
        for (const k of keys) if (!clearOf(k)) {
          const lost = row.lost.get(k) ?? HEIGHTS.map(() => 0)
          lost[i]!++
          row.lost.set(k, lost)
        }
      })
    }
    if (row.points > 0) rows.push(row)
  }
}

const pct = (xs: number[], q: number): number => xs[Math.min(xs.length - 1, Math.floor(q * xs.length))]!
for (const kind of ['airfield', 'sensor']) {
  const list = rows.filter((r) => r.kind === kind)
  const total = list.reduce((s, r) => s + r.points, 0)
  const keys = [...new Set(list.flatMap((r) => [...r.lost.keys()]))].sort()
  console.log(`${kind}: ${list.length} rings, ${total} reading points (the rules'). By the box's middle over the ground: the share of them from which the whole word clears all that is drawn; then, for each kind of thing alone, the share it hides the word from`)
  console.log(`  height  all    least  p10    median | ${keys.join(' | ')}`)
  HEIGHTS.forEach((y, i) => {
    const shares = list.map((r) => r.clear[i]! / r.points).sort((a, b) => a - b)
    const all = list.reduce((s, r) => s + r.clear[i]!, 0) / total
    const lost = keys.map((k) => (list.reduce((s, r) => s + (r.lost.get(k)?.[i] ?? 0), 0) / total).toFixed(3))
    console.log(`  ${y.toFixed(2)}   ${all.toFixed(3)}  ${shares[0]!.toFixed(3)}  ${pct(shares, 0.1).toFixed(3)}  ${pct(shares, 0.5).toFixed(3)}  | ${lost.join(' | ')}`)
  })
  const i = HEIGHTS.findIndex((y) => Math.abs(y - at) < 1e-6)
  if (i >= 0) console.log(`  worst at ${at} m: ${[...list].sort((a, b) => a.clear[i]! / a.points - b.clear[i]! / b.points).slice(0, 5).map((r) => `${r.park} ${(r.clear[i]! / r.points).toFixed(2)}`).join(', ')}`)
}
console.log(`drawn things over the box's foot at ${at} m within its reach of its middle (signs): ${[...inBox].map(([g, n]) => `${g} ${n}`).join(', ') || 'none'}`)
