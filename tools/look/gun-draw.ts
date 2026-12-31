// Run by gun.ts beside this, whose options these are.
import { Group } from 'three'
import type { Press } from '../../src/assets/looks/brochure/ink.ts'
import { createRevolver } from '../../src/assets/looks/brochure/ownhands/revolver.ts'
import { createRifle, RIFLE } from '../../src/assets/looks/brochure/ownhands/rifle.ts'
import { createHands } from '../../src/assets/looks/brochure/ownhands/rig.ts'
import { REST } from '../../src/lookspage/own-hands/states.ts'
import type { OwnHands } from '../../src/contract/ownHands.ts'
import { picture, sheet } from './cut-view.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const press = { night: true, stock: undefined } as unknown as Press, which = opt('gun', 'rifle') as 'rifle' | 'revolver', only = opt('only', 'sides,eye').split(','), W = Number(opt('width', '480')), H = Math.round((W * 9) / 16)
const pictures: Uint8Array[] = []
let count = 0
if (only.includes('sides')) {
  const gun = new Group()
  if (which === 'rifle') {
    const r = createRifle(press)
    r.show(7, 12)
    r.magazine.position.set(...RIFLE.well)
    gun.add(r.gun, r.magazine)
  } else {
    const r = createRevolver(press)
    r.show(['live', 'live', 'spent', 'live', 'empty', 'live'])
    gun.add(r.gun)
  }
  gun.traverse((o) => { const g = (o as { geometry?: { getAttribute(n: string): { count: number } } }).geometry; if (g !== undefined) count += g.getAttribute('position').count / 3 })
  const mid: readonly [number, number, number] = which === 'rifle' ? [0, 0.03, -0.2] : [0, 0.01, -0.1], far = which === 'rifle' ? 1.15 : 0.5
  for (const way of [[-1, 0.25, 0.1], [1, 0.25, 0.1], [-0.45, 0.55, 0.9], [0.15, 0.25, 1], [0.5, 0.3, -0.9], [-0.4, -0.7, 0.4]] as const) {
    const long = Math.hypot(...way), eye = [0, 1, 2].map((k) => mid[k]! + (way[k]! / long) * far) as [number, number, number]
    pictures.push(picture([gun], { eye, at: mid, fov: 40, width: W, height: H, light: 'night', lamps: [[eye[0] - 0.5, eye[1] + 0.6, eye[2] + 0.2, 0.9], [eye[0] + 0.6, eye[1] + 0.1, eye[2], 0.3]], round: true }))
  }
}
if (only.includes('eye')) {
  const rig = createHands(press), states: Partial<OwnHands>[] = which === 'rifle' ? [{ gun: 'rifle' }, { gun: 'rifle', raised: 1 }, { gun: 'rifle', open: 1, magazine: { out: 1, rounds: 7, holds: 12 } }] : [{}, { raised: 1 }, { open: 1, palm: 2 }]
  for (const s of states) {
    rig.pose({ ...REST, ...s })
    rig.pose({ ...REST, ...s }, 5)
    const g = new Group()
    g.add(rig.root)
    const [w, h] = [320, 180], one = picture([g], { eye: [0, 0, 0], at: [0, 0, -1], fov: 52, width: w, height: h, light: 'night', lamps: [[-0.6, 0.6, 0.4, 0.8], [0.5, 0.4, -0.3, 0.3]], round: true }), big = new Uint8Array(W * H * 3)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) big[(y * W + x) * 3 + k] = one[(Math.min(h - 1, Math.floor((y * h) / H)) * w + Math.min(w - 1, Math.floor((x * w) / W))) * 3 + k]!
    pictures.push(big)
  }
}
sheet(args[0]!, pictures, W, H, 3)
if (count > 0) console.log(`${count} triangles`)
