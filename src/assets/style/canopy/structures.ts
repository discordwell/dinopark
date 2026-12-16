import * as T from 'three'
import { canvasTexture } from '../../kit.ts'
import { batch, block, clay, fixture, joint, part, rod, type Vec } from './forms.ts'
import { disposeTree } from '../../kit.ts'
import type { AssetDef } from '../../../contract/assets.ts'

const steel = '#254d50', iron = '#233e40', mint = '#67bfa9', cream = '#e5d6af', foot = '#adac93', ochre = '#ffb63b'
// Owned by one fixture so disposing a fence or station cannot affect its neighbours.
const finishes = new WeakMap<object, Map<string, T.MeshStandardMaterial>>()
function finish(owner: object, key: string, make: () => T.MeshStandardMaterial) {
  const collection = finishes.get(owner) ?? new Map<string, T.MeshStandardMaterial>()
  const existing = collection.get(key)
  if (existing) return existing
  const material = make()
  collection.set(key, material)
  finishes.set(owner, collection)
  return material
}
function sign(g: T.Group, w: number, h: number, pos: Vec, title: string, sub: string, flip = false) {
  const mat = finish(g, title + sub, () => {
    const tex = canvasTexture(512, 128, (c) => {
      c.fillStyle = '#123e43'
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = '#ffb841'
      c.fillRect(0, 0, 14, 128)
      c.fillStyle = '#f9e8be'
      c.font = 'bold 64px sans-serif'
      c.fillText(title, 32, 71, 451)
      c.fillStyle = '#9bd6be'
      c.font = 'bold 22px monospace'
      c.fillText(sub, 34, 111, 448)
    })
    return new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: .36,
      roughness: .5,
    })
  })
  const mesh = part(g, mat, new T.PlaneGeometry(w, h), '#ffffff', pos)
  if (flip) mesh.rotation.y = Math.PI
}
function lamp(g: T.Group, m: T.Material, pos: Vec, wide: number) {
  block(g, m, iron, pos, [wide + .13, .18, .25], .035)
  const glow = finish(
    m,
    'glow',
    () => new T.MeshStandardMaterial({ color: '#ffac58', emissive: '#ff7b30', emissiveIntensity: 1.8 }),
  )
  block(g, glow, '#ffffff', [pos[0], pos[1] + .025, pos[2]], [wide, .103, .265], .033)
}
function beacon(g: T.Group, m: T.Material, pos: Vec) {
  const [x, y, z] = pos
  block(g, m, iron, [x, y, z], [.43, .14, .41], .025)
  const red = finish(
    m,
    'red',
    () => new T.MeshStandardMaterial({ color: '#e53220', emissive: '#ff271a', emissiveIntensity: 1.5 }),
  )
  rod(g, red, '#ffffff', [x, y + .07, z], [x, y + .30, z], .145, .111, 12)
  block(g, m, iron, [x, y + .32, z], [.25, .049, .25], .02)
}
function fence(heavy: boolean) {
  return fixture(heavy ? 'fence.heavy' : 'fence.light', [8, heavy ? 3.65 : 1.55, heavy ? 1.25 : .4], (g, m) => {
    const h = heavy ? 3.55 : 1.48
    for (const x of [-3.82, 0]) {
      if (heavy) {
        block(g, m, foot, [x, .3, 0], [.79, .6, 1.16], .08)
        block(g, m, steel, [x, 1.78, 0], [.45, 3, .53], .047)
        rod(g, m, steel, [x, .49, -.47], [x, 2.45, -.06], .22, .17, 5)
        block(g, m, mint, [x, h - .08, 0], [.53, .19, .61], .035)
        block(g, m, ochre, [x, 2.76, 0], [.47, .13, .555])
      } else rod(g, m, steel, [x, 0, 0], [x, h, 0], .098, .096)
    }
    if (heavy) {
      block(g, m, foot, [0, .24, 0], [8, .48, .55], .035)
      for (const y of [.91, 1.72, 2.55, 3.32]) {
        block(g, m, y > 3 ? mint : steel, [0, y, 0], [8, y > 3 ? .17 : .22, .22], .034)
      }
      for (let x = -3; x < 4; x += 1) block(g, m, iron, [x, 1.81, 0], [.07, 2.94, .09])
    } else for (const y of [.5, 1, 1.4]) rod(g, m, mint, [-4, y, 0], [4, y, 0], .045, .045, 6)
  })
}
export const heavy = fence(true), light = fence(false)
export const gate: AssetDef = {
  name: 'gate.sluice',
  size: [8.12, 5.93, 1.65],
  make() {
    const g = new T.Group(), m = clay(), slider = joint(g)
    for (const x of [-3.58, 3.58]) {
      beacon(g, m, [x, 5.58, 0])
      block(g, m, cream, [x, 2.48, 0], [1.03, 4.96, 1.34], .12)
      block(g, m, steel, [x, 1.14, 0], [1.11, 2.13, 1.48], .08)
      // Sill markings remain visible from inside the throat of the open sluice.
      const inner = x - Math.sign(x) * .567
      for (let j = 0; j < 3; j++) {
        const stripe = block(g, m, j === 0 ? mint : ochre, [inner, 1.02 + j * .31, .03], [.035, .098, 1.27])
        stripe.rotation.x = -.20
      }
      block(g, m, iron, [inner, 2.53, .03], [.11, .50, .63], .035)
      const indicator = finish(
        m,
        'indicator',
        () => new T.MeshStandardMaterial({ color: '#ff7043', emissive: '#ff4620', emissiveIntensity: 1.25 }),
      )
      block(g, indicator, '#ffffff', [inner - Math.sign(x) * .060, 2.54, .03], [.015, .11, .43])
      for (const z of [-.69, .69]) {
        block(g, m, iron, [x, 3.72, z], [.61, 1.48, .10], .035)
        for (let j = 0; j < 4; j++) {
          const dash = block(g, m, ochre, [x, 3.23 + j * .31, z * 1.09], [.42, .12, .065])
          dash.rotation.z = -.38
        }
        lamp(g, m, [x, 4.67, z], .63)
      }
    }
    block(g, m, steel, [0, 5.03, 0], [8, .77, 1.31], .08)
    block(g, m, ochre, [0, 5.48, 0], [8.12, .14, 1.44], .035)
    sign(g, 4.2, .95, [0, 5.01, .667], 'C A L D E R A', 'RESTRICTED ACCESS  /  07')
    sign(g, 4.2, .95, [0, 5.01, -.667], 'C A L D E R A', 'RESTRICTED ACCESS  /  07', true)
    block(slider, m, steel, [0, 1.60, 0], [6.3, 3.2, .32], .07)
    for (let i = -3; i <= 3; i++) block(slider, m, mint, [i * .87, 1.6, .002], [.12, 3.1, .37])
    block(slider, m, ochre, [0, 2.32, 0], [6.26, .15, .38])
    batch(g)
    return {
      root: g,
      clips: ['open', 'closed'],
      setPose(clip, t) {
        slider.position.x = clip === 'open' ? 6.3 * Math.min(1, Math.max(0, t)) : 0
      },
      dispose: () => disposeTree(g),
    }
  },
}
export const deck = fixture('platform.overlook', [10.6, 5.0, 4.85], (g, m) => {
  for (const x of [-3.53, 3.53]) {
    for (const z of [-1.85, 1.85]) {
      block(g, m, foot, [x, .89, z], [.49, 1.78, .49], .08)
      block(g, m, steel, [x, 2.76, z], [.16, 3.48, .19], .032)
    }
  }
  block(g, m, steel, [0, 1.52, 0], [8.25, .37, 4.56], .08)
  for (let i = 0; i < 23; i++) block(g, m, i % 3 ? '#c79f6b' : '#bd9059', [-3.86 + i * .35, 1.76, 0], [.335, .14, 4.39])
  for (const z of [-2.1, 2.1]) {
    for (const y of [2.18, 2.72]) block(g, m, y > 2.5 ? cream : mint, [0, y, z], [8.06, .093, .094])
    for (let x = -3.9; x < 4; x += 1.3) block(g, m, steel, [x, 2.24, z], [.083, .99, .083])
  }
  for (const x of [-4, 4]) block(g, m, cream, [x, 2.72, 0], [.105, .103, 4.24])
  // Upswept outer eaves leave a clear slot for viewing through the fence.
  for (let i = 0; i < 16; i++) {
    const x = -4.04 + i * .538
    const roof = block(g, m, i % 4 === 0 ? '#b5d9b2' : i % 4 === 1 ? '#62bca6' : '#2c9e94', [x, 4.63, .14], [
      .55,
      .17,
      4.83,
    ], .035)
    roof.rotation.x = -.10
  }
  block(g, m, ochre, [0, 4.94, 2.54], [8.65, .12, .12])
  const lectern = joint(g, 1.34, 2.69, -2.06)
  lectern.rotation.x = -.50
  lectern.rotation.y = -.12
  block(lectern, m, steel, [0, 0, -.028], [1.03, .37, .075], .035)
  sign(lectern, .99, .33, [0, 0, .015], 'GILTJAW', '07   /   OBSERVE FROM THE RAIL')
  for (let i = 0; i < 6; i++) block(g, m, cream, [4.25 + i * .35, .14 * (6 - i), .1], [.42, .28 * (6 - i), 1.55])
})
export const station = fixture('building.security', [6.8, 3.95, 5], (g, m) => {
  block(g, m, foot, [0, .24, 0], [6.85, .48, 5.12], .11)
  block(g, m, cream, [0, 1.72, 0], [6.28, 3.18, 4.54], .22)
  block(g, m, steel, [0, 3.32, 0], [6.79, .40, 4.94], .12)
  block(g, m, mint, [0, 3.55, 0], [6.57, .12, 4.76], .045)
  for (const x of [-2.85, 2.85]) block(g, m, '#a9a68b', [x, 1.51, 2.2], [.51, 2.97, .44], .06)
  block(g, m, iron, [1.61, 1.45, 2.28], [1.28, 2.65, .13], .045)
  block(g, m, mint, [1.61, 1.89, 2.37], [.81, .69, .08], .035)
  block(g, m, steel, [-.96, 1.95, 2.29], [2.55, .87, .16], .05)
  for (const x of [-1.8, -1.02, -.24]) block(g, m, '#59968d', [x, 1.98, 2.39], [.68, .54, .065])
  sign(g, 3.17, .72, [-.81, 2.83, 2.35], 'RANGER', 'SECURITY STATION  /  07')
  sign(g, 3.6, .85, [.0, 2.14, -2.285], 'RANGER', 'SECURITY STATION  /  07', true)
  for (const x of [-2.55, 2.55]) lamp(g, m, [x, 2.91, 2.47], .38)
  const roofTag = joint(g, 1.88, 3.624, .03)
  roofTag.rotation.x = -Math.PI / 2
  sign(roofTag, 1.59, .95, [0, 0, 0], '07', 'RANGER')
  beacon(g, m, [-2.60, 3.65, 1.59])
  for (const x of [-1.81, .04]) {
    block(g, m, steel, [x, 3.73, -.4], [1.54, .34, 1.43], .085)
    for (let i = 0; i < 6; i++) block(g, m, foot, [x - .55 + i * .21, 3.918, -.4], [.09, .058, 1.11])
  }
})
