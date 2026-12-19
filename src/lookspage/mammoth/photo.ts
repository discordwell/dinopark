import type { Object3D } from 'three'
import { batchWays, gateSign, lanePiece, spaceSigns, steppeFence, steppeHerd, steppePieces } from '../../assets/looks/brochure/index.ts'
import { mammothSeal } from '../../assets/looks/brochure/ui/landing.ts'
import { dater, seal, stationery } from '../../assets/looks/brochure/ui/letters.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { mammothIcon } from '../../assets/looks/brochure/ui/mammoth.ts'
import type { EntityView } from '../../contract/view.ts'
import { playGame } from '../../core/frontback/play.ts'
import { morningAfter } from '../../core/frontback/morning.ts'
import { act } from '../../core/frontback/actions.ts'
import { W, H, KIND, cellOf, draftOf, squareCells, type FbPark } from '../../core/frontback/park.ts'
import { CELL_WORLD_METRES as cell } from '../../core/data/scale.ts'
import { fbEntities, fbGuests, fbMeadow, fbOpening, fbPenPlans, occupiedGlow, plotEntity } from '../../game/builder/fbScene.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { halfHeight } from '../../gfx/rigs/iso.ts'
import { createStage } from '../../gfx/stage.ts'
import type { View } from './views.ts'

// A second nine-pen save has a straight bank long enough for both
// legs of an L. Re-stake just the survey for these short-ground studies.
// These illustrate the footprints, not the decision to close a site.
function shorter(count: number) {
  const cut = playGame(63, 'follower').cut!
  const bare = draftOf(morningAfter(cut, { ending: 'contain', broken: [], fallen: [] }))
  for (const plot of bare.plots) {
    for (const c of squareCells(plot.corner, 3)!) {
      bare.kind[c] = KIND.free
      bare.owner[c] = -1
    }
  }
  bare.plots = []
  let park: FbPark = bare
  for (const [i, j] of ([[21, 4], [24, 4], [27, 4], [27, 7], [27, 10]] as const).slice(0, count)) {
    const next = act(park, { type: 'stake', corner: cellOf(i, j) })
    if (!next.ok) throw Error('Changed short survey')
    park = next.park
  }
  return park
}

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

const centre = { x: 25.5 * cell - 2.5, z: 9.5 * cell - 5 }
const pen = 'pen:29:'
const sign = pen + 'sign'

function piece(id: string, asset: EntityView['asset'], x: number, z: number, extra: Partial<EntityView> = {}): EntityView {
  return { key: pen + id, asset, at: { x, y: 0, z }, facing: 0, scale: 1, length: null, clip: null, clipTime: 0, tint: 'none', ...extra }
}

// The two routes supply the outside cells. The kit only cuts openings
// on exposed edges, leaving the rest of each 24 m run in place.
function enclosure(park: FbPark, half: number) {
  const centres = park.plots.map(p => plotEntity(p).at)
  const full = centres.length === 7
  const order = full ? [2, 4, 3, 0, 1, 5, 6] : centres.length === 1 ? [0] :
    centres.length === 3 ? [2, 0, 1] : [2, 0, 1, 3, 4]
  const plots = order.map(i => centres[i]!)
  const front = full ? { x: 22.5 * cell, z: 11 * cell } : { x: 21 * cell, z: 5.5 * cell }
  const back = full ? { x: 21 * cell, z: 7.5 * cell } : { x: 22.5 * cell, z: 7 * cell }
  const facing = full ? 0 : -Math.PI / 2
  const pieces = [
    ...steppePieces(plots, 29),
    ...steppeFence(plots, 29, half, [front, back]),
    ...steppeHerd(plots, 29, half),
    piece('gate', 'gate.pen', front.x, front.z, { clip: 'closed', variant: 1830, facing }),
    piece('sign', 'prop.sign.gate', front.x, front.z, {
      at: { ...front, y: 5.15 }, facing, clip: 'idle', variant: gateSign('mammoth', 'Maple', full ? 3 : 1, !full),
    }),
    piece('deck', 'platform.viewing', front.x, front.z, {
      at: { x: front.x - (full ? 0 : 12), y: 0.04, z: front.z + (full ? 12 : 0) },
      facing: facing + Math.PI, scale: 1.46,
    }),
    piece('back', 'gate.keeper', back.x, back.z, { variant: 1, clip: 'closed', facing: full ? -Math.PI / 2 : 0 }),
  ]
  if (!full) return pieces
  // Staged connection to the existing walk. Its crossing uses the
  // existing keeper underpass. Both gates face their actual outside cell.
  for (const [i, j, variant] of [[22, 11, 3], [23, 11, 12], [23, 12, 5], [23, 13, 5],
    [23, 14, 5], [23, 15, 5]] as const) {
    pieces.push(piece('approach:' + j + ':' + i, 'ground.path', 0, 0,
      { at: { x: (i + 0.5) * cell, y: 0.04, z: (j + 0.5) * cell }, variant }))
  }
  return pieces
}

// Stand-in figures and wording for fit only. The game supplies its own.
function ribbon() {
  const bar = document.createElement('div')
  bar.style.cssText = 'position:absolute;top:8px;left:50%;transform:translateX(-50%);width:586px;height:52px;box-shadow:1px 4px #03263355;color:#123849;font:15px Arial,sans-serif'
  bar.innerHTML = stationery('underwriters', true) +
    '<div style="position:absolute;left:13px;top:8px;width:36px;height:36px">' + mammothIcon + '</div>' +
    '<strong style="position:absolute;left:60px;top:6px;font:700 16px Georgia">The Ice Age</strong>' +
    '<span style="position:absolute;left:60px;top:27px">Mark out their ground.</span>' +
    '<div style="position:absolute;left:351px;top:8px;width:36px;height:36px">' + icons.plot + '</div>' +
    '<b style="position:absolute;left:393px;top:16px;font-size:18px">2 parts left</b>' +
    '<div style="position:absolute;left:517px;top:3px;width:59px;height:45px;text-align:center">' +
    dater('underwriters') + '<b style="position:absolute;inset:4px 0;color:#fff5d5;font-size:8px">LAND</b>' +
    '<b style="position:absolute;inset:19px 0;font:800 21px Georgia">18</b></div>'
  document.body.append(bar)
}

function strip(card: boolean) {
  document.body.style.cssText = 'display:grid;place-items:center;height:100vh;background:#a9c8e8'
  const bar = document.createElement('div')
  bar.style.cssText = 'display:flex;padding:8px 18px;gap:16px;background:#fff5d5;border:2px solid #123849;border-radius:9px;box-shadow:0 5px #12384945'
  bar.innerHTML = card ? seal('tourism') + mammothSeal + seal('underwriters') : icons.plot + mammothIcon
  document.body.append(bar)
  for (const svg of bar.querySelectorAll('svg')) svg.style.cssText = card ? 'width:93px;height:93px' : 'width:36px;height:36px'
  return { calls: 0, triangles: 0 }
}

export function expose(view: View) {
  if (view === 'icon' || view === 'seal') return strip(view === 'seal')
  const short = view === 'elbow' || view === 'ribbon' ? 5 : view === 'trio' ? 3 : view === 'solo' ? 1 : 0
  const p = short ? shorter(short) : survey()
  const room = occupiedGlow(p)
  const step = view === 'landed' || view === 'staked' ? 8 :
    view === 'herd' || view === 'plots' || short === 5 ? 5 : short === 3 ? 4.33 : short === 1 ? 3 : view === 'ice' ? 2 : 0
  const before = ['staked', 'plots', 'string', 'ribbon'].includes(view)
  const marked = new Set(p.plots.flatMap(q => squareCells(q.corner, q.side)!))
  const entities = fbEntities(p).flatMap((e): EntityView[] => {
    if (e.key.startsWith('terrain:') && marked.has(Number(e.key.split(':')[1]))) return []
    // Keep the survey print on its own draw hook in the live scene.
    if (e.asset === 'prop.plot') return before ? [{ ...e, clip: 'idle' }] : []
    if (step === 8 && e.asset === 'fence.wire') return [{ ...e, key: e.key + ':far', variant: 81 }]
    if (!before) {
      const i = e.at.x / cell - 0.5, j = e.at.z / cell - 0.5
      if (short) {
        if (e.asset === 'ground.path' && i === 20 && j === 5) return [{ ...e, variant: (e.variant ?? 0) | 2 }]
        if (e.key.startsWith('walk:' + cellOf(20, 5) + ':')) return []
        return [e]
      }
      if (e.asset === 'ground.path' && i === 23 && j === 16) return [{ ...e, variant: (e.variant ?? 0) | 1 }]
      if (e.key.startsWith('walk:' + cellOf(23, 16) + ':')) return []
      if (e.asset === 'ground.service-road' && i === 20 && j === 7) return [lanePiece(e.at, 14, 'builder')]
      if (e.asset === 'ground.service-road' && i === 23 && j === 13) return [{ ...e, variant: 53 }]
      if (e.asset === 'fence.service' && (i === 23 && Math.abs(j - 13) < 0.5)) return []
    }
    return [e]
  })
  if (!before) entities.push(...enclosure(p, halfHeight(step)))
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
  else if (short === 5) shoot(26.92 * cell, 6.68 * cell)
  else if (short === 3) shoot(25.5 * cell, 5.5 * cell)
  else if (short === 1) shoot(22.5 * cell, 5.5 * cell)
  else if (step === 5) shoot(26.04 * cell, 8.02 * cell)
  else if (view === 'ice') shoot(25.5 * cell, 6.5 * cell)
  else shoot(centre.x - 5.3, centre.z - 5.3)
  if (view === 'ribbon') ribbon()
  return { calls, triangles }
}
