import type { EntityView, GuestView, PenPlan, MeadowView } from '../../contract/view.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Look } from '../../contract/assets.ts'
import { cellAt, penId } from '../../core/ids.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'
import { SPECIES } from '../../core/data/species.ts'
import {
  exhibitPieces,
  penEnds,
  penDisplay,
  lanePieces,
  yardPieces,
} from '../../assets/looks/brochure/index.ts'
import { roam } from '../../game/builder/roam.ts'
import type { View } from './views.ts'

type Point = { x: number; z: number }
type Turn = 0 | 1 | 2 | 3
const PI = Math.PI
const at = (i: number, j: number) => ({ x: 24 * i + 12, z: 24 * j + 12 })
const steps = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const
const place = (p: Point) => p.x + ',' + p.z
export const time = 0.85
export const site = { width: 30, height: 20, cellWorldMetres: 24 }

export function layout(view: View) {
  const control = view === 'control'
  const look: Look = view.startsWith('night-') ? 'breach' : 'builder'
  const day = look === 'builder'
  const entities: EntityView[] = [],
    guests: GuestView[] = []
  const used = new Set<string>()
  const fronts: ReturnType<typeof penEnds>['front'][] = []
  const backs: ReturnType<typeof penEnds>['back'][] = []
  const paths = new Map<string, Point>(),
    lanes = new Map<string, Point>()
  const runs: MeadowView['walks'][number][] = []
  let h = view === 'park' ? 154 : 273
  let target = { x: 352, z: 237 }
  function put(asset: EntityView['asset'], p: Point, more: Partial<EntityView> = {}, y = 0) {
    entities.push({
      asset,
      key: asset + ':' + entities.length,
      at: { x: p.x, z: p.z, y },
      clip: null,
      length: null,
      scale: 1,
      facing: 0,
      clipTime: time,
      tint: 'none',
      ...more,
    })
  }
  put('ground.park', { x: 360, z: 240 }, { length: 720, scale: 0.75 })
  function reserve(i: number, j: number, n = 1) {
    for (let x = i; x < i + n; x++) for (let y = j; y < j + n; y++) used.add(place(at(x, y)))
  }
  function pen(species: SpeciesId, id: number, i: number, j: number, turn: Turn, tier: 1 | 2 | 3 = 1) {
    const n = SPECIES[species].builder.side
    reserve(i, j, n)
    const x = i * 24,
      z = j * 24,
      span = n * 24
    const p: PenPlan = {
      species,
      x,
      z,
      span,
      pen: penId(id),
      tier,
      animal: 'pen:' + id + ':animal',
      watched: false,
      unseen: false,
      hungry: false,
      defectFound: false,
      feeding: null,
      weekChance: 0,
      breakoutCostM: 0,
    }
    const ends = penEnds(p, turn, look, !day && id === 4)
    const { front, back } = ends
    fronts.push(front)
    backs.push(back)
    entities.push(
      ...ends.pieces.filter((e) => !control || e.asset !== 'gate.keeper'),
      ...exhibitPieces(species, p, id),
    )
    for (let u = 4; u < span; u += 8)
      for (const [k, a] of [
        { x: x + u, z },
        { x: x + span, z: z + u },
        { x: x + u, z: z + span },
        { x, z: z + u },
      ].entries()) {
        if (place(a) === place(front.gate) || (!control && place(a) === place(back.gate))) continue
        const facing = ((2 - k) * PI) / 2
        put(tier === 1 ? 'fence.wire' : tier === 2 ? 'fence.electric' : 'fence.heavy', a, {
          facing,
          clip: !day && tier === 2 ? 'dead' : null,
        })
        if (!day && tier === 3) put('ground.moat', a, { facing })
      }
    if (day) {
      const pose = roam(p, time)
      const { variant, facing, scale, walkRate } = penDisplay(species, p, pose, h)
      put(SPECIES[species].asset, pose, {
        variant,
        facing,
        scale,
        clip: pose.clip,
        clipTime: time * walkRate,
      })
    }
    return ends
  }
  function yard(i: number, j: number, turn: Turn) {
    const centre = at(i, j)
    reserve(i, j)
    const { pieces, back } = yardPieces(centre, turn, look)
    backs.push(back)
    if (control) put('ground.service-road', centre, { variant: 16 }, 0.014)
    else entities.push(...pieces.map((e) => ({ ...e, clipTime: time })))
  }
  function line(map: Map<string, Point>, i: number, j: number, a: number, b: number, dress = false) {
    const points = []
    const n = Math.max(Math.abs(a - i), Math.abs(b - j))
    for (let k = 0; k <= n; k++) {
      const p = at(i + Math.sign(a - i) * k, j + Math.sign(b - j) * k)
      map.set(place(p), p)
      used.add(place(p))
      points.push({ ...p, y: 0.04 })
    }
    if (dress) runs.push({ points, key: 'stroll:' + runs.length })
  }
  const walk = (i: number, j: number, a: number, b: number, dress = false) => line(paths, i, j, a, b, dress)
  const track = (i: number, j: number, a: number, b: number) => line(lanes, i, j, a, b)
  const turn = ['north', 'east', 'south', 'west'].indexOf(view.replace('open-', ''))
  if (view.includes('armoury') || view === 'night-locked') {
    h = view === 'armoury-map' ? 80 : 23
    target = { x: 344, z: 224 }
    for (const i of [13, 15]) {
      reserve(i, 9)
      const p = at(i, 9)
      const variant = (day ? 12 : 3) + (i === 15 ? 24 : 0)
      put('station.security', p, {
        variant,
        clip: day ? null : view === 'night-locked' ? 'unpowered' : 'staffed',
        scale: day ? (24 * 0.86 * 0.8) / 6.85 : 1,
      })
      if (!day) put('ground.service-road', p, { variant: 16 }, 0.014)
      backs.push({ gate: { x: p.x, z: p.z + 12 }, cell: at(i, 10), bit: 1 })
    }
    track(11, 10, 17, 10)
  } else if (turn >= 0 || view === 'front' || view === 'back') {
    const t = turn < 0 ? (view === 'front' ? 2 : 0) : (turn as Turn)
    h = turn < 0 ? 14 : view.startsWith('open-') ? halfHeight(PLAN_LOOK.firstFrame.step) : 80
    const { front, back } = pen('dilophosaurus', 1, 13, 8, t as Turn)
    target = turn >= 0 ? at(14, 9) : view === 'front' ? front.cell : { x: back.gate.x, z: back.gate.z + 3 }
    const [x, z] = steps[t]!
    walk(14 + x * 2, 9 + z * 2, 14 + x * 5, 9 + z * 5, true)
    walk(14 + x * 3 - z * 3, 9 + z * 3 - x * 3, 14 + x * 3 + z * 3, 9 + z * 3 + x * 3, true)
    track(14 - x * 2, 9 - z * 2, 14 - x * 5, 9 - z * 5)
    track(14 - x * 4, 9 - z * 4, 14 - x * 4 + z * 3, 9 - z * 4 + x * 3)
    yard(14 - x * 6, 9 - z * 6, t as Turn)
  } else if (view === 'lanes') {
    h = 80
    target = at(14, 9)
    track(10, 10, 18, 10)
    track(12, 8, 12, 12)
    track(14, 10, 14, 12)
    track(14, 12, 16, 12)
    track(18, 8, 18, 10)
    walk(15, 7, 15, 11)
    walk(15, 11, 18, 11)
    yard(9, 10, 1)
    yard(18, 7, 2)
  } else {
    if (view === 'yard' || view === 'turn') {
      h = 15
      target = view === 'yard' ? at(7.84, 14.84) : at(20.89, 3.89)
    }
    if (view === 'error') {
      h = 43
      target = at(16, 9)
    }
    pen('gallimimus', 6, 7, 5, 2)
    pen('velociraptor', 3, 12, 5, 2, 2)
    pen('dilophosaurus', 1, 17, 5, 2)
    pen('stegosaurus', 0, 7, 11, 0)
    pen('triceratops', 4, 12, 11, 0)
    pen('diplodocus', 5, 17, 11, 0, 3)
    yard(8, 15, 1)
    yard(21, 4, 3)
    track(8, 4, 20, 4)
    track(16, 4, 16, 16)
    track(9, 15, 16, 15)
    track(16, 16, 19, 16)
    walk(5, 9, 21, 9, true)
    walk(5, 9, 5, 17, true)
    for (const f of fronts) {
      const p = f.cell
      walk((p.x - 12) / 24, (p.z - 12) / 24, (p.x - 12) / 24, 9)
    }
    if (day) {
      put(
        'building.visitor-center',
        { x: 144, z: 456 },
        { key: 'building:visitorCenter', scale: (48 * 0.86) / 36 },
      )
      put('building.lab', { x: 96, z: 456 }, { scale: (48 * 0.86) / 30 })
      for (const i of [3, 5]) reserve(i, 18, 2)
    }
  }
  const keepFree = [
    ...fronts.map((f) => ({ ...f.cell, r: 14 })),
    ...[...lanes.values()].map((p) => ({ ...p, r: 12 })),
  ]
  for (const [k, p] of paths) {
    let mask = 0
    for (const [i, [x, z]] of steps.entries())
      if (paths.has(place({ x: p.x + 24 * x, z: p.z + 24 * z }))) mask |= 1 << i
    for (const f of fronts) if (place(f.cell) === k) mask |= f.bit
    put('ground.path', p, { variant: mask }, day ? 0.04 : 0.01)
    const across = !!(mask & 10)
    if (!fronts.some((f) => place(f.cell) === k)) {
      for (const sign of [-1, 1]) {
        const post = { x: p.x + sign * (across ? 6 : 5.4), z: p.z + sign * (across ? 5.4 : 6) }
        put('prop.lamp', post, { clip: day ? null : 'on' })
        keepFree.push({ ...post, r: 1.25 })
      }
      if ((p.x + p.z) % 48 === 0 && !lanes.has(k) && (mask === 5 || mask === 10))
        put('plant.areca', { x: p.x + (across ? 0 : 8.5), z: p.z + (across ? 8.5 : 0) })
    }
    if (day && !fronts.some((f) => place(f.cell) === k))
      for (let j = 0; j < 3; j++) {
        const side = j % 2 ? 1.14 : -1.13,
          d = -7.3 + 7 * j
        guests.push({
          x: p.x + (across ? d : side),
          z: p.z + (across ? side : d),
          variant: guests.length % 12,
          facing: (across ? PI / 2 : 0) + (side > 0 ? PI : 0),
        })
      }
  }
  const roads = lanePieces([...lanes.values()], backs, [...paths.values()], look)
  if (control)
    for (const e of roads) {
      if (e.asset === 'ground.service-road') entities.push({ ...e, variant: 0, facing: 0 })
    }
  else entities.push(...roads)
  const clear = []
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < 30; i++) {
      const p = at(i, j)
      if (used.has(place(p))) continue
      const wood =
        (i - 4) ** 2 + (j - 5) ** 2 < 5 ||
        (i - 22) ** 2 + (j - 12) ** 2 < 5 ||
        (i - 11) ** 2 + (j - 2) ** 2 < 3
      if (i === 25) put('ground.water', p, { variant: 5 }, 0.01)
      else if (wood) {
        const key = 'terrain:' + i + ':' + j
        put('ground.forest', p, { key }, 0.01)
        for (let b = 0; b < 3; b++)
          put(
            'plant.sea-almond',
            { x: p.x + 5 * Math.cos(2 * b), z: p.z + 5 * Math.sin(2 * b) },
            { variant: (i + j + b) % 3, key: key + ':tree:' + b },
          )
      } else clear.push(cellAt(i, j)!)
    }
  return { entities, guests, meadow: { clear, walks: runs, keepFree, seed: 1 }, target, h }
}
