import type { Object3D } from 'three'
import {
  lanePieces,
  salePieces,
  spaceSigns,
  suburbPiece,
  towerMarks,
  towerVariant,
} from '../../assets/looks/brochure/index.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import { W, cellOf, sideOf, type FbPen } from '../../core/frontback/park.ts'
import { penId } from '../../core/ids.ts'
import { buildingEntities, fbPenEnds, gateSignEntity, penEntities, penSquare } from '../../game/builder/fbScene.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { createStage } from '../../gfx/stage.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'
import type { View } from './views.ts'

const width = 26,
  height = 16,
  gate = 12
const c = (i: number, j: number, y = 0) => ({ x: 24 * i + 12, y, z: 24 * j + 12 })
const spots = ['plain', ...towerMarks, 'five'] as const
const sites = [
  ['velociraptor', 'Fig', 6, 1, 'south'],
  ['stegosaurus', 'Juno', 11, 1, 'south'],
  ['triceratops', 'Otto', 16, 1, 'south'],
  ['gallimimus', 'Hazel', 6, 10, 'north'],
  ['diplodocus', 'Bramble', 15, 9, 'north'],
] as const

// Eight staged marks share one real plan. These are art samples, not a
// prediction of which bonuses five pens would qualify for.
function park(view: View) {
  const control = view === 'control' || view === 'edge'
  const entities: EntityView[] = []
  const guests: GuestView[] = []
  const pens: PenPlan[] = []
  const put = (asset: EntityView['asset'], at: EntityView['at'], more: Partial<EntityView> = {}) =>
    entities.push({
      asset,
      at,
      key: 'prop:' + entities.length,
      clip: null,
      variant: 0,
      length: null,
      scale: 1,
      facing: 0,
      tint: 'none',
      clipTime: 0,
      ...more,
    })
  put('ground.park', c(width / 2 - 0.5, height / 2 - 0.5), { length: width * 24, scale: (height * 24) / 640 })
  if (view !== 'control') entities.push(suburbPiece(width, height, gate))
  if (!control)
    for (const i of [0, width - 5])
      entities.push(...salePieces(i, 0, 5, height, view === 'bought' ? 'bought' : 'sale'))
  for (const [id, [kind, x, z]] of (
    [
      ['visitorCenter', gate, 14],
      ['lab', 18, 14],
      ['yard', 9, 1],
    ] as const
  ).entries())
    entities.push(
      ...buildingEntities({
        id,
        kind,
        corner: cellOf(x, z),
        turn: kind === 'yard' ? 'north' : 'south',
        armoury: false,
      }),
    )

  const path = new Map<number, number>()
  function walk(i: number, j: number, mask = 0) {
    const k = cellOf(i, j)
    path.set(k, (path.get(k) ?? 0) | mask)
  }
  const lanes = []
  const ends = []
  for (const [id, [species, name, x, z, turn]] of sites.entries()) {
    const p: Pick<FbPen, 'species' | 'turn' | 'name' | 'corner' | 'id' | 'fence'> = {
      id,
      name,
      species,
      corner: cellOf(x, z),
      turn,
      fence: 'wire',
    }
    const { back, front } = fbPenEnds(p)
    const parts = penEntities(p).filter((e) => e.asset !== 'platform.viewing')
    entities.push(...parts, gateSignEntity(p, 3, null))
    pens.push({
      ...penSquare(p),
      pen: penId(id),
      species,
      animal: 'pen:' + id + ':animal',
      watched: false,
      unseen: false,
      hungry: false,
      defectFound: false,
      tier: 1,
      feeding: null,
      weekChance: 0,
      breakoutCostM: 0,
    })
    const i = x + Math.floor((sideOf(species) - 1) / 2),
      j = Math.floor(front.cell.z / 24)
    for (let k = Math.min(7, j); k <= Math.max(7, j); k++) walk(i, k, k === j ? front.bit : 0)
    ends.push(back)
  }
  for (let i = 7; i <= 17; i++) lanes.push(c(i, 0))
  for (let i = 7; i <= 17; i++) lanes.push(c(i, i >= 14 ? 14 : 13))
  lanes.push(c(14, 13))
  ends.push({ cell: c(17, 14), gate: c(17.5, 14), bit: 2 }, { cell: c(9, 0), gate: c(9, 0.5), bit: 4 })
  entities.push(...lanePieces(lanes, ends, [c(12, 13)], 'builder'))
  for (let i = 5; i <= 20; i++) walk(i, 7)
  for (let j = 7; j <= 13; j++) walk(12, j)
  for (const [key, port] of path) {
    const i = key % W,
      j = Math.floor(key / W)
    const mask = [key - W, key + 1, key + W, key - 1].reduce((sum, k, b) => sum | (path.has(k) ? 1 << b : 0), port)
    put('ground.path', c(i, j, 0.04), { variant: mask })
    for (let k = 0; k < 3; k++) {
      const p = c(i, j),
        along = k === 2 ? -7.6 : 7.2 + k * 2.47
      const east = j === 7,
        off = 1.16 * Math.cos(23 * i + j + k)
      guests.push({
        x: p.x + (east ? along : off),
        z: p.z + (east ? off : along),
        variant: (i + j * 3 + k * 5) % 12,
        facing: (east ? Math.PI / 2 : 0) + (k ? Math.PI : 0),
      })
    }
  }
  for (const [k, mark] of spots.entries()) {
    const at = c(5 + k * 2, 7, 0.04)
    if (control || mark === 'plain') put('platform.viewing', at, { scale: 1.46 })
    else
      put('platform.tower', at, {
        clip: 'idle',
        scale: 1.46,
        variant: mark === 'five' ? towerVariant('grazer', 5) : towerVariant(mark, 3, mark === 'jurassic'),
      })
    put('prop.lamp', c(5.76 + k * 2, 6.64), { clip: 'on' })
    put('plant.areca', c(5.93 + k * 2, 7.43), { variant: k % 3 })
  }
  for (const [i, j] of [
    [9, 5],
    [10, 4],
    [5, 11],
    [10, 9],
    [19, 6],
    [14, 12],
    [6, 14],
    [16, 6],
    [11, 12],
    [20, 12],
    [13, 9],
    [8, 5],
  ] as const) {
    put('plant.sea-almond', c(i, j), { variant: i % 3, scale: 1.55 })
    put('plant.heliconia', c(i + 0.32, j + 0.14), { variant: j % 3 })
  }
  for (const [i, j] of [
    [11, 10],
    [13, 11],
    [10, 6],
    [9, 8],
    [18, 8],
    [6, 6],
  ] as const) {
    put('prop.parasol', c(i, j), { scale: 1.52 })
    put('prop.bench', c(i + 0.25, j + 0.1), { scale: 1.6 })
  }
  return { entities, guests, pens, dressed: true, arriving: true, marks: [] }
}

export function photograph(view: View) {
  const stage = createStage()
  const scene = createTopDownScene(
    { stage, overlay: document.createElement('div') },
    { width, height, cellWorldMetres: 24 },
  )
  const first = view === 'opening'
  const frame = { ...park(view), wayIn: first, opening: first ? { min: c(5, 1), max: c(20, 15) } : undefined }
  const index = spots.findIndex((key) => key === view)
  const step = index >= 0 ? 0 : first || view === 'street' ? 3 : view === 'walk' ? 5 : view === 'field' ? 4 : 8
  scene.frame(0, frame)
  if (step === 8) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }))
  else if (!first) {
    const rise = index === 0 ? 0.24 : view === 'five' ? 0.495 : 0.36
    const target =
      index >= 0
        ? c(5 + 2 * index - rise, 7 - rise)
        : view === 'walk'
          ? c(12.5, 7)
          : view === 'field'
            ? c(2, 7)
            : c(14, 0.2)
    scene.glide(target.x, target.z, step, 0.001)
  }
  scene.frame(1.14, frame)
  const signs: Object3D[] = []
  stage.scene.traverse((o) => {
    // wayIn still supplies the old coast. Only draw its gate and approach.
    if (o.name === 'ground.coast') o.visible = false
    if (['prop.sign.gate', 'platform.tower', 'prop.sign.sale'].includes(o.name)) signs.push(o)
  })
  const half = (scene.metresPerPixel() * innerHeight) / 2
  if (Math.abs(half - halfHeight(step)) > 0.01) throw Error('Unexpected camera ' + half)
  spaceSigns(signs, half, innerHeight)
  stage.render()
  const { calls, triangles } = stage.renderer.info.render
  return { calls, triangles }
}
