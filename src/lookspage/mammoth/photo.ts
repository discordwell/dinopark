import type { Object3D } from 'three'
import { batchWays, gateSign, lanePiece, mammothDisplay, spaceSigns, steppePieces } from '../../assets/looks/brochure/index.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { mammothIcon } from '../../assets/looks/brochure/ui/mammoth.ts'
import type { EntityView } from '../../contract/view.ts'
import { playGame } from '../../core/frontback/play.ts'
import { morningAfter } from '../../core/frontback/morning.ts'
import { act } from '../../core/frontback/actions.ts'
import { W, H, cellOf, squareCells, type FbPark } from '../../core/frontback/park.ts'
import { CELL_WORLD_METRES as cell } from '../../core/data/scale.ts'
import { fbEntities, fbGuests, fbMeadow, fbOpening, fbPenPlans, occupiedGlow, plotEntity } from '../../game/builder/fbScene.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'
import { createStage } from '../../gfx/stage.ts'
import type { View } from './views.ts'

function survey() {
  const cut = playGame(111, 'follower').cut!
  let park = morningAfter(cut, { ending: 'contain', broken: [], fallen: [] })
  for (const [i, j] of [[21, 5], [21, 8], [27, 10]] as const) {
    const next = act(park, { type: 'stake', corner: cellOf(i, j) })
    if (!next.ok) throw Error('Changed survey')
    park = next.park
  }
  if (park.plots.length !== 7 || park.pens.length !== 9) throw Error('Changed park')
  return park
}

const centre = { x: 24.5 * cell, z: 8.8 * cell }
const pen = 'pen:29:'
const sign = pen + 'sign'

function piece(id: string, asset: EntityView['asset'], x: number, z: number, extra: Partial<EntityView> = {}): EntityView {
  return { key: pen + id, asset, at: { x, y: 0, z }, facing: 0, scale: 1, length: null, clip: null, clipTime: 0, tint: 'none', ...extra }
}

// The nine existing pens come straight from the builder. Trace only the
// outer boundary of the seven offset plots. All distances below in cells.
function enclosure(park: FbPark, half: number) {
  const centres = park.plots.map(p => plotEntity(p).at)
  const pieces = steppePieces([2, 4, 5, 0, 3, 1, 6].map(i => centres[i]!), 29)
  const far = half >= 135
  function rail(x: number, z: number, turns: number, cells: number, opening?: number) {
    const facing = turns * Math.PI / 2
    const run = (a: number, b: number) => {
      const d = (a + b) / 2
      pieces.push(piece('rail:' + pieces.length, 'fence.wire',
        x * cell + Math.cos(facing) * d, z * cell - Math.sin(facing) * d,
        { length: b - a, facing, variant: far ? 81 : 0 }))
    }
    if (opening === undefined) run(0, cells * cell)
    else {
      run(0, opening * cell - 4)
      run(opening * cell + 4, cells * cell)
    }
  }
  rail(21, 11, 0, 6, 1.5)
  rail(27, 11, -1, 2)
  rail(27, 13, 0, 3)
  rail(30, 13, 1, 9)
  rail(30, 4, 2, 3)
  rail(27, 4, -1, 1)
  rail(27, 5, 2, 6)
  rail(21, 5, -1, 6, 2.5)
  const x = 22.5 * cell, z = 11 * cell
  pieces.push(
    piece('gate', 'gate.pen', x, z, { clip: 'closed', variant: 1830 }),
    piece('sign', 'prop.sign.gate', x, z, {
      at: { x, y: 5.15, z }, clip: 'idle', variant: gateSign('mammoth', 'Maple', 3, false),
    }),
    piece('deck', 'platform.viewing', x, z, {
      at: { x, y: 0.04, z: z + 12 }, facing: Math.PI, scale: 1.46,
    }),
    piece('back', 'gate.keeper', 21 * cell, 7.5 * cell, { variant: 1, clip: 'closed', facing: -Math.PI / 2 }),
  )
  // Staged connection to the existing walk. Its crossing uses the
  // existing keeper underpass. Both gates face their actual outside cell.
  for (const [i, j, variant] of [[22, 11, 3], [23, 11, 12], [23, 12, 5], [23, 13, 5],
    [23, 14, 5], [23, 15, 5]] as const) {
    pieces.push(piece('approach:' + j + ':' + i, 'ground.path', 0, 0,
      { at: { x: (i + 0.5) * cell, y: 0.04, z: (j + 0.5) * cell }, variant }))
  }
  return pieces
}

// Face across the plan, close enough for the calf to follow the trunk.
// Keep their common centre fixed when the map exaggerates the pair.
function herd(half: number) {
  const d = mammothDisplay(half, false)
  const at = (across: number, down: number) => ({
    x: centre.x + (across + down) * d.scale * Math.SQRT1_2,
    z: centre.z + (down - across) * d.scale * Math.SQRT1_2,
  })
  const marks = [
    [at(-1.72, -0.6), 1.94, 'idle', 0.31],
    [at(2.67, 1.98), -0.56, 'idle', 0.93],
    [{ x: 22.42 * cell, z: 7.69 * cell }, 1.69, 'walk', 1.3],
    [{ x: 28.45 * cell, z: 5.66 * cell }, -0.38, 'idle', 2.86],
    [{ x: 28.24 * cell, z: 8.87 * cell }, -0.28, 'eat', 1.12],
    [{ x: 28.64 * cell, z: 11.58 * cell }, 2.14, 'walk', 3.2],
  ] as const
  return marks.map(([p, facing, clip, seconds], i) => {
    const { scale, variant, walkRate } = mammothDisplay(half, i === 1)
    return piece('animal:' + i, 'animal.mammoth', p.x, p.z,
      { scale, variant, facing, clip, clipTime: clip === 'walk' ? seconds * walkRate : seconds })
  })
}

function strip() {
  document.body.style.cssText = 'display:grid;place-items:center;height:100vh;background:#a9c8e8'
  const bar = document.createElement('div')
  bar.style.cssText = 'display:flex;padding:8px 18px;gap:16px;background:#fff5d5;border:2px solid #123849;border-radius:9px;box-shadow:0 5px #12384945'
  bar.innerHTML = icons.plot + mammothIcon
  document.body.append(bar)
  for (const svg of bar.querySelectorAll('svg')) svg.style.cssText = 'width:36px;height:36px'
  return { calls: 0, triangles: 0 }
}

export function expose(view: View) {
  if (view === 'icon') return strip()
  const p = survey()
  const room = occupiedGlow(p)
  const step = view === 'landed' || view === 'staked' ? 8 :
    view === 'herd' || view === 'plots' ? 5 : view === 'ice' ? 2 : 0
  const before = ['staked', 'plots', 'string'].includes(view)
  const marked = new Set(p.plots.flatMap(q => squareCells(q.corner, q.side)!))
  const entities = fbEntities(p).flatMap((e): EntityView[] => {
    if (e.key.startsWith('terrain:') && marked.has(Number(e.key.split(':')[1]))) return []
    // Keep the survey print on its own draw hook in the live scene.
    if (e.asset === 'prop.plot') return before ? [{ ...e, clip: 'idle' }] : []
    if (step === 8 && e.asset === 'fence.wire') return [{ ...e, key: e.key + ':far', variant: 81 }]
    if (!before) {
      const i = e.at.x / cell - 0.5, j = e.at.z / cell - 0.5
      if (e.asset === 'ground.path' && i === 23 && j === 16) return [{ ...e, variant: (e.variant ?? 0) | 1 }]
      if (e.key.startsWith('walk:' + cellOf(23, 16) + ':')) return []
      if (e.asset === 'ground.service-road' && i === 20 && j === 7) return [lanePiece(e.at, 14, 'builder')]
      if (e.asset === 'ground.service-road' && i === 23 && j === 13) return [{ ...e, variant: 53 }]
      if (e.asset === 'fence.service' && (i === 23 && Math.abs(j - 13) < 0.5)) return []
    }
    return [e]
  })
  if (!before) entities.push(...enclosure(p, halfHeight(step)), ...herd(halfHeight(step)))
  const meadow = fbMeadow(p)
  const walks = new Set(entities.filter(e => e.asset === 'ground.path')
    .map(e => cellOf(e.at.x / cell - 0.5, e.at.z / cell - 0.5)))
  const frame = {
    entities, dressed: true, marks: [], pens: fbPenPlans(p), opening: fbOpening(p), guests: fbGuests(p, 6),
    meadow: { ...meadow, clear: meadow.clear.filter(c => !walks.has(c)) },
    commandCenters: [{ ...room, corner: room.corner as never, occupied: true, watchMetres: 0 }],
  }
  const stage = createStage()
  const scene = createTopDownScene(
    { stage, overlay: document.createElement('div') }, { width: W, height: H, cellWorldMetres: cell },
  )
  scene.frame(0, frame)
  if (step === 8) for (let i = 0; i < 2; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }))
  scene.frame(1.14, frame)
  const signs: Object3D[] = []
  stage.scene.traverse(o => {
    if (o.name === 'prop.sign.gate' || o.name === 'prop.sign.scene') signs.push(o)
  })
  if (step === 8) batchWays(stage.scene)
  let calls = 0, triangles = 0
  function shoot(x?: number, z?: number) {
    if (x !== undefined && z !== undefined) {
      scene.glide(x, z, step, 0.001)
      scene.frame(0.001, frame)
    }
    const half = scene.metresPerPixel() * innerHeight / 2
    if (Math.abs(half - halfHeight(step)) > 0.01) throw Error('Unexpected camera ' + half)
    spaceSigns(signs, half, innerHeight)
    stage.render()
    calls = Math.max(calls, stage.renderer.info.render.calls)
    triangles = Math.max(triangles, stage.renderer.info.render.triangles)
  }
  if (view === 'gates') {
    const sheet = document.createElement('canvas')
    sheet.width = 1280
    sheet.height = 800
    const c = sheet.getContext('2d')!
    c.fillStyle = '#123849'
    c.fillRect(0, 0, sheet.width, sheet.height)
    for (const [i, key] of ['pen:2:sign', sign, 'pen:5:sign'].entries()) {
      const { at } = entities.find(e => e.key === key)!
      shoot(at.x - 7, at.z - 7)
      c.drawImage(stage.renderer.domElement, 429, 0, 422, 800, 3 + 426 * i, 0, 422, 800)
    }
    stage.renderer.domElement.replaceWith(sheet)
  } else if (step === 8) shoot()
  else if (step === 5) shoot(25.76 * cell, 8.3 * cell)
  else if (view === 'ice') shoot(25.5 * cell, 6.5 * cell)
  else shoot(centre.x - 5.3, centre.z - 5.3)
  return { calls, triangles }
}
