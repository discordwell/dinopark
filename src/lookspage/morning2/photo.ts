import { createSigns } from '../../game/builder/signs.ts'
import type { Object3D } from 'three'
import { batchWays, spaceSigns, memorialPieces, brokenRun } from '../../assets/looks/brochure/index.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { createStage, type Stage } from '../../gfx/stage.ts'
import { openingIso, SCREEN_RIGHT } from '../../gfx/rigs/iso.ts'
import { playGame } from '../../core/frontback/play.ts'
import { act } from '../../core/frontback/actions.ts'
import { morningAfter } from '../../core/frontback/morning.ts'
import { reading } from '../../core/frontback/hand.ts'
import { W, H, type FbPark } from '../../core/frontback/park.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { FB_IDLE, fbFrame } from '../../core/view/fbView.ts'
import { fbEntities, fbGuests, fbMeadow, fbOpening, fbPenPlans, occupiedGlow, penEntities } from '../../game/builder/fbScene.ts'
import { mountFbScreen, type FbHandlers } from '../../game/builder/fbScreen.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import type { EntityView } from '../../contract/view.ts'
import type { View } from './views.ts'

// Start from a player's actual cut. Move two yards out of reach to leave
// work for tomorrow. Turn Rook's gate in from the edge of the frame.
function park(whole: boolean) {
  const cut = playGame(12, 'follower').cut!
  let p = morningAfter(cut, {
    ending: 'contain',
    broken: whole ? [] : cut.pens.filter(p => p.id !== 6 && p.id !== 17).map(p => p.id),
    fallen: whole ? [] : [{ name: 'Marsh', building: 14 }],
  })
  for (const [id, corner] of [[8, 3], [19, 12], [6, 391]] as const) {
    const r = act({ ...p, cashM: 500 }, { type: 'move', id, corner, turn: 'east' })
    if (!r.ok) throw Error('Survey move failed for ' + id)
    p = r.park
  }
  const broken = reading(p).pens.filter(r => r.broken)
  if (p.pens.length !== 12 || broken.length !== (whole ? 0 : 10) ||
      broken.filter(r => r.seen && r.kept).length !== (whole ? 0 : 3)) throw Error('Survey changed')
  return p
}

function damagedSide(pen: FbPark['pens'][number]) {
  const side = pen.turn === 'north' || pen.turn === 'south' ? 'east' : 'south'
  return penEntities(pen).find(e => e.key === 'pen:' + pen.id + ':fence:' + side)!
}

// Supply the builder's two new placements until fbScene does it.
function plan(p: FbPark, far: boolean) {
  const entities = fbEntities(p).filter(e => e.asset !== 'prop.wreath' && e.asset !== 'prop.half-mast')
  for (const r of reading(p).pens) {
    if (!r.broken) continue
    const run = damagedSide(r.pen)
    const key = run.key
    const first = entities.findIndex(e => e.key.startsWith(key + ':'))
    if (first < 0) throw Error('Missing repair at ' + key)
    let end = first
    while (entities[end]?.key.startsWith(key + ':')) end++
    entities.splice(first, end - first, ...brokenRun(run, r.seen && r.kept))
  }
  for (const b of p.buildings) {
    const names = p.fallen.filter(f => f.building === b.id).map(f => f.name)
    const key = 'building:' + (b.kind === 'lab' ? 'lab' : b.id)
    if (names.length) entities.push(...memorialPieces(entities.find(e => e.key === key)!, names))
  }
  return entities.map(e => far && e.asset === 'fence.wire' ? { ...e, variant: 81, key: e.key + ':far' } : e)
}

function palette() {
  document.body.style.cssText = 'display:grid;place-content:center;gap:42px;height:100vh;background:#b2db77;color:#123849'
  const tiles = [
    [icons.yard, 'Keeper yard', '$6.0M'], [icons.station, 'Station', '$8.0M'],
    [icons.bunker, 'Control room', '$4.0M'], [icons.strongpoint, 'Shelter', '$6.0M'],
    [icons.plot, 'Mammoth ground', '$0.5M'],
  ]
  for (const size of [36, 28]) {
    const row = document.createElement('div')
    row.style.cssText = 'display:flex;gap:4px;padding:8px;background:#fff5d5;border:2px solid #123849;border-radius:10px'
    for (const [icon, name, price] of tiles) {
      const b = document.createElement('div')
      b.style.cssText = 'display:flex;align-items:center;gap:6px;width:184px;padding:4px 6px;border:1px solid #12384930;border-radius:6px;background:#fffaf0;font:bold 14px system-ui'
      b.innerHTML = icon + '<div>' + name + '<br><span style="color:#67828a;font-size:12px">' + price + '</span></div>'
      b.querySelector('svg')!.style.cssText = 'flex:none;width:' + size + 'px;height:' + size + 'px'
      row.append(b)
    }
    document.body.append(row)
  }
  return { calls: 0, triangles: 0 }
}

// Take the real panels from a single idle builder frame. Retire its
// scene before mounting the survey so there is only one day print.
function panels(stage: Stage, park: FbPark) {
  const overlay = document.createElement('div')
  overlay.style.cssText = 'position:fixed;inset:0'
  document.body.append(overlay)
  const screen = mountFbScreen({ stage: { ...stage, render() {} }, overlay, signs: createSigns() }, {} as FbHandlers)
  screen.draw({
    park, frame: fbFrame(park, FB_IDLE), held: null, turn: 'south', phase: { kind: 'build' },
    inspecting: null, naming: null, guests: [],
    running: { panels: [], keepers: [], life: 0, arriving: false, gain: () => 0, poses: new Map(), cashM: park.cashM, crossed: [] },
  }, 0)
  const copy = overlay.cloneNode(true) as HTMLElement
  overlay.replaceWith(copy)
  screen.dispose()
  copy.querySelectorAll('.fb-name').forEach(b => b.remove())
  const plot = copy.querySelector('[data-action="stake"] svg')
  if (plot) plot.outerHTML = icons.plot
  return copy.querySelector('.fb-pal')!.getBoundingClientRect().right
}

export function expose(view: View) {
  if (view === 'palette') return palette()
  const p = park(view.startsWith('whole'))
  const stage = createStage()
  const left = view === 'panels' ? panels(stage, p) : 0
  const fit = left > 0 && !new URLSearchParams(location.search).has('unfitted')
  const scene = createTopDownScene(
    { stage, overlay: document.createElement('div') },
    { width: W, height: H, cellWorldMetres: CELL_WORLD_METRES },
  )
  const room = occupiedGlow(p)
  const far = !/-(gate|rail|crew|near)$/.test(view)
  const entities = plan(p, far)
  const frame = {
    entities, dressed: true, marks: [],
    pens: fbPenPlans(p), meadow: fbMeadow(p), opening: fbOpening(p),
    guests: fbGuests(p, 6),
    commandCenters: [{ ...room, corner: room.corner as never, occupied: true, watchMetres: 0 }],
  }
  scene.frame(0, frame)
  if (view.endsWith('-wide') || fit) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }))
  scene.frame(1.14, frame)
  if (fit) {
    const { target } = openingIso(frame.opening, innerWidth / innerHeight, {
      x: W * CELL_WORLD_METRES / 2, z: H * CELL_WORLD_METRES / 2,
    })
    const nudge = left * scene.metresPerPixel() / 2
    scene.glide(target.x - SCREEN_RIGHT.x * nudge, target.z - SCREEN_RIGHT.z * nudge, Infinity, 0.001)
    scene.frame(0.001, frame)
  }
  const signs: Object3D[] = []
  stage.scene.traverse(o => {
    if (o.name === 'prop.sign.gate' || o.name === 'prop.sign.scene') signs.push(o)
  })
  if (far) batchWays(stage.scene)
  let calls = 0, triangles = 0
  function shoot(target?: EntityView['at'], lift = 0) {
    if (target) {
      scene.glide(target.x - lift, target.z - lift, far ? 7 : 0, 0.001)
      scene.frame(0.001, frame)
    }
    const half = scene.metresPerPixel() * innerHeight / 2
    const expected = !far ? 12 : view.endsWith('-wide') || fit ? 273 : 200
    if (Math.abs(half - expected) > 0.01) throw Error('Changed camera at ' + view + ', got ' + half)
    spaceSigns(signs, half, innerHeight)
    stage.render()
    calls = Math.max(calls, stage.renderer.info.render.calls)
    triangles = Math.max(triangles, stage.renderer.info.render.triangles)
  }
  const stations = view.startsWith('station')
  if (view.endsWith('-gate') || stations) {
    // Contact prints, one render at a time. Crop without resampling.
    const sheet = document.createElement('canvas')
    sheet.width = 1280
    sheet.height = 800
    const c = sheet.getContext('2d')!
    const row = stations ? 2 : 3
    const w = stations ? 640 : 426, h = stations ? 800 : 200
    c.fillStyle = '#123849'
    c.fillRect(0, 0, sheet.width, sheet.height)
    const targets = stations ? ['building:14', 'building:18'] : p.pens.map(q => 'pen:' + q.id + ':sign')
    for (const [i, key] of targets.entries()) {
      const { at } = entities.find(e => e.key === key)!
      if (stations) shoot({ ...at, z: at.z + 18 }, 7)
      else shoot(at, 9.5)
      // Keep the same roof from appearing twice across the join.
      const shift = stations && far ? (i ? 200 : -200) : 0
      c.drawImage(stage.renderer.domElement, 641 + shift - w / 2, 401 - h / 2, w - 2, h - 2,
        (i % row) * w + 1, Math.floor(i / row) * h + 1, w - 2, h - 2)
    }
    stage.renderer.domElement.replaceWith(sheet)
  } else if (!far) {
    const pen = p.pens.find(q => q.id === (view.endsWith('-rail') ? 9 : 2))!
    const gap = brokenRun(damagedSide(pen), false).find(e => e.asset === 'prop.repair')!
    shoot(gap.at, 2.4)
  } else shoot()
  return { calls, triangles }
}
