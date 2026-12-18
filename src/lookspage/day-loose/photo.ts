import { Group } from 'three'
import { createEntityLayer } from '../../game/render/entities.ts'
import {
  escapeBay,
  loosePieces,
  type DayOrder,
  escapeWalks,
  scatterGuests,
  shadowPass,
  batchPack,
  commandGlow,
  commandReach,
  exhibitPieces,
  groundFields,
  lookStock,
  serviceApproaches,
} from '../../assets/looks/brochure/index.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import { cellAt, penId } from '../../core/ids.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { SPECIES } from '../../core/data/species.ts'
import { mountOverlay } from '../../game/builder/panels.ts'
import { createTopDownScene, type PlanFrame } from '../../game/builder/topDownScene.ts'
import { createStage } from '../../gfx/stage.ts'
import { halfHeight, stepFor } from '../../gfx/rigs/iso.ts'
import { morning } from '../land/parks.ts'
import { residents, type Resident } from '../exhibits/views.ts'

declare global {
  interface Window {
    looseCount: { triangles: number; calls: number; probes?: number; leaks?: number }
  }
}

const at = (x: number, z: number, y = 0) => ({ x, y, z })
const outside = at(324, 252)
const station = at(204, 276)
const centres = [at(252, 204), at(108, 204)]
const walk = Array.from({ length: 21 }, (_, i) => at(132 + i * 24, 252, 0.04))
const time = 1.14

// A comparison survey. Keep the hall, lab, river, coast, paving and cameras
// from the game. Swap one enclosure against the same long, busy walk.
function survey(species: Resident, occupied: number, bay: boolean) {
  const { site, frame } = morning()
  const entities = frame.entities.filter(
    (e) => e.asset === 'ground.park' || e.asset === 'ground.water' || e.key.startsWith('building:'),
  )
  const pens: PenPlan[] = [],
    guests: GuestView[] = []
  function put(asset: AssetName, x: number, z: number, more: Partial<EntityView> = {}, y = 0) {
    entities.push({
      asset,
      at: at(x, z, y),
      key: String(entities.length),
      facing: 0,
      clip: null,
      clipTime: time,
      scale: 1,
      length: null,
      tint: 'none',
      ...more,
    })
  }
  function enclosure(s: Resident, id: number, x: number, z: number, south: boolean, gate: number) {
    const span = 24 * (s === 'compy' ? 3 : SPECIES[s].builder.side)
    const gz = z,
      edge = south ? z - span : z
    const tier = s === 'tyrannosaurus' ? 3 : s === 'dilophosaurus' ? 2 : 1
    const key = 'pen:' + id
    const pen: PenPlan = {
      pen: penId(id),
      species: s === 'compy' ? 'gallimimus' : s,
      x,
      z: edge,
      span,
      tier,
      animal: key + ':animal',
      watched: false,
      defectFound: false,
      hungry: false,
      unseen: false,
      feeding: null,
      weekChance: 0,
      breakoutCostM: 0,
    }
    if (s === 'compy') entities.push(...exhibitPieces(s, pen, id))
    else pens.push(pen)
    if (id !== 2 && s !== 'compy')
      put(SPECIES[s].asset, x + span / 2, edge + span / 2, { key: pen.animal, clip: 'idle' })
    const fence = tier === 3 ? 'fence.heavy' : tier === 2 ? 'fence.electric' : 'fence.wire'
    const facing = south ? 0 : Math.PI
    put('gate.pen', gate, gz, { key: key + ':gate', variant: id + 1, facing, clip: 'closed' })
    for (const [start, end] of [
      [x, gate - 4],
      [gate + 4, x + span],
    ] as const)
      put(fence, (start + end) / 2, gz, { key: key + ':fence:south:' + start, facing, length: end - start })
    put(fence, x + span / 2, edge + (south ? 0 : span), { facing: facing + Math.PI, length: span })
    for (const dir of [-1, 1])
      put(fence, x + ((dir + 1) * span) / 2, edge + span / 2, { facing: (dir * Math.PI) / 2, length: span })
    return pen
  }
  const pen = enclosure(species, 2, 288, 240, true, bay ? 300 : 324)
  enclosure('stegosaurus', 0, 432, 240, true, 468)
  enclosure('gallimimus', 3, 552, 240, true, 588)
  enclosure('diplodocus', 4, 240, 288, false, 276)
  enclosure('dilophosaurus', 5, 384, 288, false, 420)
  enclosure('tyrannosaurus', 6, 480, 288, false, 540)
  for (let x = 132; x <= 612; x += 24) {
    put('ground.path', x, 252, { variant: x === 204 ? 14 : 10 }, 0.04)
    if (x < 288 || x > 360) put('prop.lamp', x + 7, 246.6, { clip: 'on' })
    if (x % 48 === 12 && x !== 204) put('plant.areca', x + 4, 263, { variant: x % 3 })
  }
  for (let i = 0; i < 98; i++) {
    const x = 135 + i * 4.83,
      dir = i % 2 ? 1 : -1
    guests.push({
      x,
      z: 252 + dir * 1.69 + Math.sin(i * 3.75) * 0.62,
      facing: (dir * Math.PI) / 2,
      variant: (i * 7) % 12,
    })
  }
  for (let i = 0; i < 2; i++) {
    const c = centres[i]!
    put('building.bunker', c.x, c.z, { clip: 'closed', scale: 1.29, variant: i === occupied ? 1 : 0 })
    put('ground.service-road', c.x, 228, {}, 0.03)
  }
  put('station.security', station.x + 1.44, station.z, { variant: 12, scale: 2.41 })
  put('prop.jeep', station.x - 8.16, station.z, { key: 'jeep:1', scale: 2.41 })
  for (let x = 228; x <= 588; x += 24) put('ground.path', x, 276, { variant: 10 }, 0.04)
  for (const x of [276, 420, 540]) put('platform.viewing', x, 284)
  for (let i = 0; i < 72; i++)
    put('plant.sea-almond', (i % 2 ? 165 : 669) + Math.sin(i) * 22, 136 + ((i * 23) % 263), {
      variant: 3 + (i % 3),
    })
  const meadow = {
    seed: 1,
    walks: [{ key: 'main', points: walk }],
    keepFree: [
      { x: 324, z: 246, r: 13 },
      { x: 204, z: 252, r: 12 },
    ],
    clear: Array.from({ length: 600 }, (_, i) => cellAt(i % 30, Math.floor(i / 30))!).filter((c) => {
      const x = c % 30,
        z = Math.floor(c / 30)
      return z >= 5 && z < 18 && (x < 4 || x >= 26 || (x >= 5 && x <= 7) || (x >= 9 && x <= 11 && z < 8))
    }),
  }
  return { site, pen, entities: serviceApproaches(entities), guests, pens, meadow }
}

export function expose(view: string, control: boolean) {
  const species = residents.find((s) => view.startsWith(s + '-')) ?? 'velociraptor'
  const wide = view.startsWith('river')
  const watched = view === 'watched'
  const centre = centres[watched ? 0 : 1]!
  const { site, pen, entities, guests, pens, meadow } = survey(species, watched ? 0 : 1, view === 'bay')
  const stage = createStage()
  const overlay = document.createElement('div')
  document.body.append(overlay)
  mountOverlay(overlay)
  const scene = createTopDownScene(
    {
      stage,
      overlay,
      act() {
        throw Error('Still')
      },
      setUi() {},
      hold() {},
      console() {},
    },
    site,
  )
  const glow = commandGlow()
  glow.position.set(centre.x, 0.09, centre.z)
  stage.scene.add(glow)
  lookStock('builder').setGround(groundFields(site.width, site.height, entities))
  const paired = watched || view === 'unwatched'
  const h = halfHeight(
    stepFor(
      wide
        ? 273
        : paired
          ? 90
          : ['gate', 'bay', 'scatter'].includes(view)
            ? 27
            : Number(view.split('-')[1]) || 40,
    ),
  )
  const aim = wide
    ? at(360, 240)
    : paired
      ? at(222, 233)
      : view === 'leaving'
        ? at(208, 264)
        : view === 'crossing'
          ? at(267, 249)
          : outside
  // Pin both extents so fitIso's lean cannot pan off the alarm.
  const { top, bottom } = PLAN_LOOK.openingRoom
  const opening = [-1, 1].flatMap((s) =>
    [-1, 1].map((d) => {
      const depth = (s * (1 - top - bottom) - (bottom - top)) * Math.SQRT2 * h,
        right = (d * h * 1.6) / Math.SQRT2
      return at(aim.x + depth + right, aim.z + depth - right)
    }),
  )
  const frame: PlanFrame = { entities, pens, guests, marks: [], opening, meadow, arriving: true }
  // Initialise the flag batch first. topDownScene skips drawPeople on the
  // frame that rebuilds the flags. There is still only one GPU exposure.
  scene.frame(0, frame)
  if (view === 'river-legacy') {
    if (control) {
      // Isolate the day depth difference in the builder's ac17c7b.
      const stock = lookStock('builder').stock
      stock.vertexShader = stock.vertexShader.replace(
        'gl_Position.z-=.19*projectionMatrix[2][2];',
        'gl_Position.z+=.000002*gl_Position.w;',
      )
      stock.needsUpdate = true
    }
    scene.frame(time, frame)
  } else if (control) {
    const { asset, name } =
      species === 'compy' ? { asset: 'animal.compy' as const, name: 'Compy' } : SPECIES[species]
    const loose: EntityView = {
      key: pen.animal + ':loose',
      asset,
      at: outside,
      clip: 'idle',
      clipTime: 0,
      scale: 1,
      length: null,
      facing: 0,
      tint: 'dim',
    }
    const alarm: EntityView = {
      ...loose,
      key: 'alarm:0',
      asset: 'marker.incident',
      at: at(324, 252, 8),
      clip: null,
      tint: 'highlight',
    }
    const team: EntityView = { ...alarm, key: 'team:0', asset: 'marker.team', at: at(276, 252, 8) }
    scene.frame(time, {
      ...frame,
      entities: [...entities, loose, alarm, ...(wide ? [team] : [])],
      marks: [{ cell: cellAt(13, 10)!, colour: 0xff3b3b, opacity: 0.7 }],
      labels: [
        {
          x: 324,
          z: 252,
          y: assetSpec(asset).size[1],
          text: name + ' loose',
          kind: 'alarm',
          lift: PLAN_LOOK.labelLift,
        },
      ],
    })
  } else {
    const route = [station, ...Array.from({ length: 6 }, (_, i) => at(204 + 24 * i, 252))]
    const finish: Record<string, number> = { stun: 0.32, home: 1.93, injured: 0.58, lethal: 0.91 }
    const age = finish[view]
    const progress =
      age !== undefined
        ? 6
        : paired
          ? 0.43
          : wide
            ? 4
            : ({ leaving: 1.21, crossing: 3.2, arriving: 5.92 } as Record<string, number>)[view]
    const order: DayOrder | undefined =
      progress === undefined
        ? undefined
        : {
            route,
            progress,
            seconds: progress + (age ?? 0),
            rounds: view === 'lethal' ? 'lethal' : 'stun',
            member: view === 'lethal' ? null : 1,
            early: watched ? { center: centre, cells: 3 } : undefined,
            result: age === undefined ? undefined : { seconds: age, injured: view === 'injured' },
          }
    const { exit, pieces } = escapeBay(entities, pen, outside)
    const seconds =
      view === 'scatter'
        ? 1.23
        : view === 'gate'
          ? 0.53
          : view === 'bay'
            ? 0.87
            : order
              ? 1.14 + order.seconds
              : time
    const alarm = loosePieces({ key: 'alarm:0', species, exit, at: outside, halfHeight: h, seconds, order })
    const fleeing = scatterGuests(
      guests,
      escapeWalks(meadow.walks),
      outside,
      seconds,
      alarm.pieces.find((e) => e.asset === 'prop.jeep')?.at,
    )
    // The current Walker type restricts clip to idle/wave. Its runtime
    // already accepts any guest clip. Widen Walker in the renderer lane.
    scene.frame(time, {
      ...frame,
      entities: order ? pieces.filter((e) => e.key !== 'jeep:1') : pieces,
      guests: fleeing as GuestView[],
    })
    const actors = new Group()
    stage.scene.add(actors)
    createEntityLayer(actors, { packs: { 'animal.gallimimus': batchPack, 'animal.compy': batchPack } }).sync(
      alarm.pieces,
    )
    const shade = shadowPass([actors])
    stage.scene.add(shade.mesh)
    if (paired) {
      const rule = commandReach(
        { ...centre, span: 24, watchMetres: 108 },
        (x, z, r) => {
          if (
            x < r ||
            z < r ||
            x > 720 - r ||
            z > 480 - r ||
            z < 121 ||
            Math.abs(z - 252) < 10 + r ||
            Math.abs(z - 276) < 10 + r
          )
            return false
          if (pens.some((p) => x > p.x - r && x < p.x + p.span + r && z > p.z - r && z < p.z + p.span + r))
            return false
          return !entities.some(
            (e) =>
              (e.asset.startsWith('building.') ||
                e.asset.startsWith('plant.') ||
                e.asset.startsWith('station.') ||
                e.asset === 'ground.service-road') &&
              Math.hypot(e.at.x - x, e.at.z - z) < 14 + r,
          )
        },
        watched ? [pen] : [],
      )
      if (rule) stage.scene.add(rule)
    }
  }
  stage.render()
  const { triangles, calls } = stage.renderer.info.render
  window.looseCount = { triangles, calls }
  if (wide) {
    // One read of the existing buffer. Look between seams as well as at
    // cell centres. The paler lawn cuts intrude into the deep channel.
    const gl = stage.renderer.getContext()
    const w = gl.drawingBufferWidth,
      height = gl.drawingBufferHeight
    const pixels = new Uint8Array(w * height * 4)
    gl.readPixels(0, 0, w, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let probes = 0,
      leaks = 0
    for (const e of entities)
      if (e.asset === 'ground.water') {
        // A bend sweeps a 12 m radius about its inside corner. The tile
        // centre is almost 5 m outboard of the channel centre on that arc.
        const mask = (e.variant ?? 0) & 15
        const arc = [3, 6, 12, 9].includes(mask) ? 12 * (1 - Math.SQRT1_2) : 0
        const x = e.at.x + (mask & 2 ? arc : -arc)
        const z = e.at.z + (mask & 4 ? arc : -arc)
        for (const dx of [-3, 0, 3])
          for (const dz of [-3, 0, 3]) {
            const p = scene.toScreen(x + dx, z + dz)
            if (!p) continue
            const i =
              4 *
              (Math.floor((p.x * w) / innerWidth) +
                w * (height - 1 - Math.floor((p.y * height) / innerHeight)))
            probes++
            if (pixels[i]! > pixels[i + 2]!) leaks++
          }
      }
    Object.assign(window.looseCount, { probes, leaks })
  }
}
