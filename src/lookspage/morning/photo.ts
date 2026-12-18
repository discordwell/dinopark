import { night } from './night.ts'
import * as T from 'three'
import { createStage } from '../../gfx/stage.ts'
import { applyIso, createIsoCamera, stepFor, halfHeight } from '../../gfx/rigs/iso.ts'
import { createTopDownScene } from '../../game/builder/topDownScene.ts'
import { createCrowd, type Walker } from '../../game/builder/crowd.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { getAsset } from '../../assets/registry.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { cellX } from '../../core/ids.ts'
import { pennants } from '../../assets/looks/brochure/ui/pennants.ts'
import { icons } from '../../assets/looks/brochure/ui/icons.ts'
import { createEntityLayer } from '../../game/render/entities.ts'
import {
  batchPack,
  shadowPass,
  guestOutfits,
  gateSign,
  brokenSign,
  spaceSigns,
  yardPieces,
  lanePiece,
} from '../../assets/looks/brochure/index.ts'
import { layout, time, site } from '../back/layout.ts'
import { survey } from './park.ts'
import type { View } from './views.ts'

declare global {
  interface Window {
    morningPrint: { calls: number; triangles: number }
  }
}

const signs = [
  [6, 'gallimimus', 'Rook', 3],
  [3, 'velociraptor', 'Hazel', 0],
  [1, 'dilophosaurus', 'Lupin', 1],
  [0, 'stegosaurus', 'Juniper', 2],
  [4, 'triceratops', 'Bramble', 1],
  [5, 'diplodocus', 'Tansy', 2],
] as const

export function expose(view: View) {
  if (view.startsWith('night-')) return night(view)
  if (view === 'palette') {
    document.body.style.cssText = 'display:grid;place-content:center;gap:64px;height:100vh;background:#fff5d5'
    for (const size of [168, 40, 28]) {
      const row = document.createElement('div')
      row.style.cssText = 'display:flex;justify-content:center;gap:32px'
      row.innerHTML = [icons.lab, icons.yard, icons.turn, icons.platform, ...Object.values(pennants)].join('')
      for (const svg of row.children) svg.setAttribute('width', String(size))
      document.body.append(row)
    }
    return { calls: 0, triangles: 0 }
  }
  const sheet = view === 'gates' || view === 'opening'
  const plots = view.startsWith('plots-') ? Number(view.slice(-1)) : 0
  const mixed = sheet || view === 'six'
  const after = !mixed && !plots && !view.startsWith('before')
  const h = plots
    ? 113
    : view.endsWith('wide')
      ? 273
      : view.endsWith('far')
        ? 200
        : view === 'gates' || view === 'wire' || view === 'moat'
          ? 12
          : view === 'station'
            ? 18
            : view === 'six'
              ? 135
              : halfHeight(PLAN_LOOK.firstFrame.step)
  const target = plots
    ? { x: 648, z: 240 }
    : view === 'station'
      ? { x: 261, z: 155 }
      : view === 'wire'
        ? { x: 238, z: 174 }
        : view === 'moat'
          ? { x: 528, z: 348 }
          : h === 40
            ? { x: 233, z: 165 }
            : { x: 350, z: 238 }
  const { entities, guests, meadow } = mixed ? layout('park') : survey(after)
  // For the parcel study give the last six columns to the project.
  if (plots) {
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i]!
      if (e.at.x >= 576 || e.key.startsWith('terrain:24:')) entities.splice(i, 1)
    }
    meadow.clear = meadow.clear.filter((c) => cellX(c) < 24)
  }
  // The isolated viewing deck has no public connection.
  if (mixed) {
    const spur = entities.findIndex((e) => e.asset === 'ground.path' && e.at.x === 324 && e.at.z === 204)
    if (spur >= 0) entities.splice(spur, 1)
    const junction = entities.findIndex((e) => e.asset === 'ground.path' && e.at.x === 324 && e.at.z === 228)
    if (junction >= 0)
      entities[junction] = { ...entities[junction]!, variant: entities[junction]!.variant! & ~1 }
    // Leave Lupin without a keeper connection. Put the sheds where
    // guests can see them beside Juniper and Tansy's viewing decks.
    for (const x of [420, 444, 468]) {
      const slot = entities.findIndex(
        (e) => e.asset === 'ground.service-road' && e.at.x === x && e.at.z === 108,
      )
      if (slot < 0) throw Error('Missing lane')
      if (x === 444) entities.splice(slot, 1)
      else entities[slot] = lanePiece({ x, z: 108 }, x === 420 ? 8 : 2)
    }
    for (const x of [276, 444]) {
      const at = { x, z: 252 }
      entities.push(...yardPieces(at, 1, 'builder').pieces)
      meadow.keepFree.push({ ...at, r: 15 })
    }
  }
  const boards = signs.map(([id, species, name, stars]) => {
    const gate = entities.find((e) => e.key === 'pen:' + id + ':gate')!
    entities[entities.indexOf(gate)] = { ...gate, variant: 1801 + id }
    const board = getAsset(
      'prop.sign.gate',
      assetSpec('prop.sign.gate').size,
      after && (id === 6 || id === 5)
        ? brokenSign(species, name, id === 6 ? null : 'bowl')
        : gateSign(species, name, mixed ? stars : id === 5 ? 1 : 3, !mixed || id !== 4),
      'builder',
    )
    board.root.position.copy(gate.at)
    board.root.position.y += 5.15
    board.root.rotation.y = gate.facing
    return board.root
  })
  const stage = createStage()
  const scene = createTopDownScene(
    {
      stage,
      overlay: document.createElement('div'),
      act() {
        throw Error('still')
      },
      setUi() {},
      hold() {},
      console() {},
    },
    site,
  )
  const step = stepFor(h)
  const r = (halfHeight(step + 1) * 1.6) / Math.SQRT2
  const opening = { min: { x: target.x - r, z: target.z + r }, max: { x: target.x + r, z: target.z - r } }
  const frame = {
    entities: entities.filter((e) => e.asset !== 'fence.service' && e.asset !== 'person.keeper'),
    dressed: true,
    pens: [],
    guests,
    marks: [],
    meadow,
    opening,
    arriving: entities.some((e) => e.key === 'building:visitorCenter'),
  }
  scene.frame(0, frame)
  if (h === 273) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Minus' }))
  scene.frame(time, frame)
  // The new rails take the same 240 m patches as pen fences. Keep a
  // separate crowd under the canopy so hats never grow through its roof.
  const additions = new T.Group()
  stage.scene.add(additions)
  const rails = entities.filter((e) => e.asset === 'fence.service')
  createEntityLayer(additions, {
    shareStill: true,
    instanced: new Set(['fence.service']),
    patchMetres: 240,
  }).sync(rails)
  createEntityLayer(additions, { packs: { 'person.keeper': batchPack } }).sync(
    entities.filter((e) => e.asset === 'person.keeper'),
  )
  const stopped: Walker[] = []
  for (const e of entities)
    if (e.asset === 'platform.viewing' && (!mixed || !e.key.startsWith('pen:3:'))) {
      for (const along of [-4.9, -2.31, 2.28]) {
        const x = along * e.scale,
          z = 1.27 * e.scale
        stopped.push({
          variant: stopped.length % guestOutfits,
          facing: e.facing,
          x: e.at.x + x * Math.cos(e.facing) + z * Math.sin(e.facing),
          z: e.at.z + z * Math.cos(e.facing) - x * Math.sin(e.facing),
          y: e.at.y + 2.83 * e.scale,
          clip: along < 0 ? 'idle' : 'wave',
        })
      }
    }
  createCrowd(additions, 'person.guest', guestOutfits, stopped.length).draw(stopped, time, 1.46)
  if (additions.children.length) stage.scene.add(shadowPass([additions]).mesh)
  const camera = createIsoCamera()
  applyIso(camera, { target, step }, 1.6)
  stage.useCamera(camera)
  stage.scene.add(...boards)
  for (let i = 0; i < plots; i++) {
    const plot = getAsset('prop.plot', assetSpec('prop.plot').size, 13 + 10 * i, 'builder')
    plot.root.position.set(612 + 72 * (i % 2), 0, 348 - 72 * Math.floor(i / 2))
    stage.scene.add(plot.root)
  }
  spaceSigns(boards, h, 900)
  if (sheet) {
    // Four native crops. Keep the CSS canvas height and spacing pass
    // intact. Only pan the 1440 by 900 camera between exposures.
    const out = document.createElement('canvas')
    out.width = 1440
    out.height = 900
    const c = out.getContext('2d')!
    for (const [i, index] of [1, 2, 3, 4].entries()) {
      const { x, z } = boards[index]!.position
      const pan = h === 12 ? -8 : -5
      // Keep the offending shed in the same crop as the striped flag.
      const side = index === 3 && view === 'opening' ? 14 : 0
      applyIso(camera, { step, target: { x: x + pan + side, z: z + pan - side } }, 1.6)
      stage.render()
      c.drawImage(
        stage.renderer.domElement,
        360,
        225,
        720,
        450,
        (i % 2) * 720,
        Math.floor(i / 2) * 450,
        720,
        450,
      )
    }
    c.fillStyle = '#123849'
    c.fillRect(718, 0, 4, 900)
    c.fillRect(0, 448, 1440, 4)
    stage.renderer.domElement.replaceWith(out)
  } else stage.render()
  const { calls, triangles } = stage.renderer.info.render
  return { calls, triangles }
}
