/**
 * R126 (c) (2026-12-18): nothing that cannot be seen stops a walk. Walks every collider that blocks
 * movement on the three reference nights and on one night made from a new-rules park, along the faces
 * a walker meets, and fails where nothing the night draws stands within `MARGIN` of it (the scenery,
 * the view's buildings, stations and relays, each by its asset's footprint). Strangers E and F met
 * what it found first: the command center's cell walls and the visitor center's and lab's whole cells,
 * up to 12 m of open ground round what was drawn ("about five minutes walking into something I could
 * not see"), and the opening's dome standing past its cell with nothing solid under it ("I walked into
 * the wall and slid inside it").
 */
import { describe, expect, it } from 'vitest'
import { assetSpec, type AssetName } from '../contract/asset-names.ts'
import type { BreachAct } from '../contract/game.ts'
import type { EntityView } from '../contract/view.ts'
import type { Collider } from '../core/geom/shapes.ts'
import { cutAt } from '../core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, parkAtTheCut } from '../core/testing/referenceParks.ts'
import { nightOf } from '../core/frontback/night.ts'
import { seedOf } from '../core/ids.ts'
import { breachScenery, breachView } from '../core/view/firstPersonView.ts'
import { buildReferencePark } from '../../tools/test-door/parks.ts'

/** How far a face may stand from what is drawn: a hand's breadth past the drawn edge. */
const MARGIN = 0.5
/** The step along a face between the points walked. */
const STEP = 0.5

/**
 * An open pen gate's leaves swing out of gate.pen's box toward the walk (its local +Z): read from the
 * asset (src/assets/looks/brochure/assets/gate.pen.ts, leaves 2.72 m long hinged 0.19 m out and swung
 * at most 1.11 rad), the open clip reaches this far out. Asked of look in asks/look.md (round ten) to
 * give the night's drawn extents itself.
 */
const OPEN_GATE_REACH = 0.19 + 2.72 * Math.sin(1.11) + 0.15

/**
 * Waiting on look (asks/look.md, 2026-12-18 round ten): an open pen's gate is drawn on the ring cell
 * the view picks (firstPersonView.ts gateCell, the cell nearest the walk, its edge north or south
 * first) and collides where the park's gate is (geometry.ts gateInside, the day's gate); where the two
 * disagree the leaves stand on a fence with no gate drawn on it (compact pen 3's beside the first
 * rifle's station). Those pens are the ones whose drawn gate stands more than `MISPLACED_METRES` from
 * its piers; their leaves, and nothing else, are expected undrawn until look draws the gate at
 * gateInside, when this list empties by itself.
 */
const MISPLACED_METRES = 3

function waitingOnLook(act: BreachAct, drawn: readonly EntityView[]): string[] {
  const colliders = act.level.geometry.colliders
  const out: string[] = []
  for (const c of colliders) {
    const m = /^gate:(\d+):a:pier$/.exec(c.id)
    if (!m || c.shape.kind !== 'wall') continue
    const b = colliders.find((o) => o.id === `gate:${m[1]}:b:pier`)
    if (!b || b.shape.kind !== 'wall') continue
    const mid = { x: (c.shape.a.x + b.shape.a.x) / 2, z: (c.shape.a.z + b.shape.a.z) / 2 }
    const gate = drawn.find((e) => e.key === `pen:${m[1]}:gate`)
    if (!gate || Math.hypot(gate.at.x - mid.x, gate.at.z - mid.z) > MISPLACED_METRES) out.push(`gate:${m[1]}:a:leaf`, `gate:${m[1]}:b:leaf`)
  }
  // Round eleven (look's ask of 14:27Z): a relay's case is the box and its forks as look measured them
  // (LEVEL_WORLD.relayCase) in the frame the level gives it (LevelRelay.facing); until the view turns the
  // drawn box to that facing, its case is waiting on look.
  for (const r of act.level.relays) if (!facedAsLevel(act, drawn, r.id)) out.push(...[0, 1, 2, 3].map((k) => `relay:${r.id}:case:${k}`))
  return out.sort()
}

/** Whether the drawn relay box faces as the level says (LevelRelay.facing). */
function facedAsLevel(act: BreachAct, drawn: readonly EntityView[], id: number): boolean {
  const box = drawn.find((e) => e.key === `relay:${id}`)
  const want = act.level.relays[id]?.facing ?? 0
  return box !== undefined && Math.abs(Math.atan2(Math.sin(box.facing - want), Math.cos(box.facing - want))) <= FACING_SLACK
}
const FACING_SLACK = 0.02

/** What the night draws that a walker could take for solid: everything but flat ground, low plants and people. */
function drawnSolids(act: BreachAct): EntityView[] {
  const scenery = breachScenery(act.level, act.park, act.risk).entities
  const view = breachView(act, []).entities.filter((e) => !e.key.startsWith('actor') && !e.key.startsWith('held'))
  return [...scenery, ...view].filter((e) => {
    const a = e.asset as string
    if (a === 'ground.water') return true
    if (a.startsWith('ground.') || a === 'plant.rosette' || a.startsWith('person.') || a === 'marker.relay') return false
    return assetSpec(e.asset as AssetName).size[1] * e.scale >= 0.4
  })
}

function covers(e: EntityView, x: number, z: number): boolean {
  const [sx, , sz] = assetSpec(e.asset as AssetName).size
  const across = e.length ?? sx * e.scale
  const dx = x - e.at.x
  const dz = z - e.at.z
  const lx = dx * Math.cos(e.facing) - dz * Math.sin(e.facing)
  const lz = dx * Math.sin(e.facing) + dz * Math.cos(e.facing)
  const deep = (sz * e.scale) / 2
  const reach = e.asset === 'gate.pen' && e.clip === 'open' ? OPEN_GATE_REACH : deep
  return Math.abs(lx) <= across / 2 + MARGIN && lz >= -deep - MARGIN && lz <= reach + MARGIN
}

/** The points of a collider's faces, every `STEP` metres. */
function faces(c: Collider): { x: number; z: number }[] {
  const s = c.shape
  const out: { x: number; z: number }[] = []
  if (s.kind === 'circle') {
    for (let k = 0; k < 16; k++) out.push({ x: s.center.x + Math.cos((k * Math.PI) / 8) * s.radius, z: s.center.z + Math.sin((k * Math.PI) / 8) * s.radius })
  } else if (s.kind === 'wall') {
    const n = Math.max(1, Math.ceil(Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z) / STEP))
    for (let k = 0; k <= n; k++) out.push({ x: s.a.x + ((s.b.x - s.a.x) * k) / n, z: s.a.z + ((s.b.z - s.a.z) * k) / n })
  } else {
    const { min, max } = s
    const nx = Math.max(1, Math.ceil((max.x - min.x) / STEP))
    const nz = Math.max(1, Math.ceil((max.z - min.z) / STEP))
    for (let k = 0; k <= nx; k++) out.push({ x: min.x + ((max.x - min.x) * k) / nx, z: min.z }, { x: min.x + ((max.x - min.x) * k) / nx, z: max.z })
    for (let k = 0; k <= nz; k++) out.push({ x: min.x, z: min.z + ((max.z - min.z) * k) / nz }, { x: max.x, z: min.z + ((max.z - min.z) * k) / nz })
  }
  return out
}

/** The ids of the colliders with a point nothing drawn covers. */
function undrawn(act: BreachAct): { undrawn: string[]; waiting: string[] } {
  const drawn = drawnSolids(act)
  const out: string[] = []
  for (const c of act.level.geometry.colliders) {
    if (!c.blocksMove || c.id.startsWith('site:')) continue
    // A relay's case is look's measured footprint of the box and its forks; it is drawn where the box faces as the level says.
    const relay = /^relay:(\d+):case:/.exec(c.id)
    if (relay) {
      if (!facedAsLevel(act, drawn, Number(relay[1]))) out.push(c.id)
      continue
    }
    const pts = faces(c)
    const open = pts.filter((p) => !drawn.some((e) => covers(e, p.x, p.z)))
    if (open.length > 0) out.push(c.id)
  }
  return { undrawn: out.sort(), waiting: waitingOnLook(act, drawn) }
}

describe('R126 (c): whatever blocks a walk is drawn where it stands', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`the ${name} night`, () => {
      const { undrawn: found, waiting } = undrawn(cutAt(buildReferencePark(name)).act)
      expect(found).toEqual(waiting)
    })
  }
  it('a night from a new-rules park (follower, seed 1, at the cut)', () => {
    const { undrawn: found, waiting } = undrawn(nightOf(parkAtTheCut(1, 'follower'), seedOf(1)).act)
    expect(found).toEqual(waiting)
  }, 120_000)
})
