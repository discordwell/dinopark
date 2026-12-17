import type { OperationsAct } from '../../contract/game.ts'
import type { EntityView, GuestView } from '../../contract/view.ts'
import { newGame, advanceGame } from '../../core/game.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { startSeedAct } from '../../core/acts/seed.ts'
import { parkEntities } from '../../core/view/builderView.ts'
import { SITE } from '../../core/data/scale.ts'
import { seedOf } from '../../core/ids.ts'
import { consoleView } from '../../core/view/consoleView.ts'
import type { PlanFrame } from '../../game/builder/topDownScene.ts'
import type { Site } from '../../game/builder/wayIn.ts'

export type Park = { site: Site; frame: PlanFrame; seed: number }
export function secondDay(): OperationsAct {
  let s = newGame(seedOf(1))
  for (let i = 0; i < 30000; i++) {
    if (s.act === 'operations' && s.ops.day === 2 && s.ops.phase.phase === 'day' && s.ops.phase.tickInDay >= 60)
      return s
    const next = advanceGame(s, scriptedInput(s, 'thrillSeeker'))
    if (!next.ok) throw Error('Refused ' + s.act)
    s = next.state
  }
  throw Error('No second day')
}

export function morning(): Park {
  const { park, risk } = startSeedAct(seedOf(1))
  return {
    site: { ...SITE, cellWorldMetres: 24 },
    seed: park.mapSeed,
    frame: { entities: parkEntities(park, risk), pens: [], marks: [] },
  }
}

export function reserve(day: OperationsAct): Park {
  const { site, entities, pens, guests, commandCenters } = consoleView(day, [])
  return {
    site: { ...site, cellWorldMetres: 24 },
    seed: day.park.mapSeed,
    frame: { entities, pens, guests, commandCenters, arriving: true, marks: [] },
  }
}

// Catalogue's builder-park, translated by (+144,+96) into plan coordinates.
// Turn the hall south on the last row to meet the current arrival pieces.
export function miniature(): Park {
  const entities: EntityView[] = [],
    guests: GuestView[] = []
  function put(asset: EntityView['asset'], x: number, z: number, variant = 0, opts: Partial<EntityView> = {}, y = 0) {
    entities.push({
      asset,
      key: String(entities.length),
      at: { x: x + 144, y, z: z + 96 },
      facing: 0,
      variant,
      tint: 'none',
      length: null,
      clip: null,
      clipTime: 1.14,
      scale: 1,
      ...opts,
    })
  }
  put('ground.park', 0, 0, 0, { length: 288, scale: 192 / 640 })
  put('building.visitor-center', -72, 72, 0, { key: 'building:visitorCenter', scale: 1.14 })
  for (const [x, z, cells, id] of [
    [-72, -24, 2, 7],
    [12, -36, 3, 12],
    [84, -12, 1, 3],
  ] as const) {
    const half = 12 * cells
    put('ground.pen', x, z, id, { length: 2 * half, scale: half / 16 }, 0.017)
    put('animal.apex', x, z, 0, { facing: 0.9, clip: 'walk', scale: [0, 1.12, 1.48, 2.07][cells] })
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3 * cells; k++) {
        const facing = (j * Math.PI) / 2,
          u = k * 8 - half + 4,
          gate = !j && k === 1
        put(
          gate ? 'gate.pen' : 'fence.electric',
          x + Math.cos(facing) * u + Math.sin(facing) * half,
          z + Math.cos(facing) * half - Math.sin(facing) * u,
          gate ? id : 0,
          { facing, clip: gate ? 'closed' : 'on' },
        )
      }
  }
  const path = (x: number, z: number, v: number) => put('ground.path', x, z, v, {}, 0.021)
  path(-60, 36, 5)
  path(-60, 60, 1)
  for (let x = -108; x <= 108; x += 24) {
    path(x, 12, x === -108 ? 3 : x === 108 ? 9 : [-84, -12, 84].includes(x) ? 11 : x === -60 ? 14 : 10)
    path(x, -84, x === -108 ? 6 : x === 108 ? 12 : 10)
    for (const z of [17.4, -78.6]) put('prop.lamp', x, z, 0, { clip: 'on' })
  }
  for (const x of [-108, 108]) for (let z = -60; z <= -12; z += 24) path(x, z, 5)
  const trees = [
    [-96, -48],
    [-88, -37],
    [-90, -22],
    [-60, -40],
    [-38, -41],
    [-32, -49],
    [-42, -29],
    [-14, -60],
    [34, -58],
    [40, -44],
    [55, -26],
    [64, -32],
    [59, -52],
    [76, -47],
    [89, -31],
    [98, -60],
    [-115, 34],
    [-101, 45],
    [-91, 61],
    [-44, 78],
    [-48, 50],
    [-27, 30],
    [-20, 33],
    [6, 31],
    [17, 29],
    [56, 34],
    [77, 25],
    [102, 37],
    [110, 46],
    [121, 29],
  ] as const
  trees.forEach(([x, z], i) => {
    put([0, 3].includes(i % 5) ? 'plant.areca' : 'plant.sea-almond', x, z, i % 5 === 1 ? 2 : i % 2, {
      facing: i * 1.61,
    })
    put('plant.rosette', x + 0.87, z + 0.46, i % 4)
  })
  for (let i = 0; i < 40; i++) {
    const s = i * 15.45
    const [x, z, facing] =
      s < 216
        ? [s - 108, 12, Math.PI / 2]
        : s < 312
          ? [108, 228 - s, Math.PI]
          : s < 528
            ? [420 - s, -84, -Math.PI / 2]
            : [-108, s - 612, 0]
    guests.push({ x: x! + 144, z: z! + 96, facing: facing!, variant: i % 4 })
  }
  // Same old clumped outside planting, scaled to this shorter boundary.
  for (let i = 0; i < 90; i++) {
    const x = ((i * 137) % 386) - 193,
      z = ((i * 197) % 305) - 152
    if ((Math.abs(x) < 156 && Math.abs(z) < 108) || (Math.abs(x + 72) < 25 && z > 96)) continue
    for (let j = 0; j < 3; j++)
      put(j ? 'plant.sea-almond' : 'plant.areca', x + j * 3, z + 6 * Math.sin(i + j), j % 2, {
        key: 'surround:' + i + ':' + j,
      })
  }
  return {
    site: { width: 12, height: 8, cellWorldMetres: 24 },
    seed: 1,
    frame: { entities, guests, pens: [], marks: [], arriving: true },
  }
}
