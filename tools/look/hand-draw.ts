// Run by hand.ts beside this, whose options these are.
import { Group, Vector3 } from 'three'
import { lookStock } from '../../src/assets/looks/brochure/index.ts'
import type { Press } from '../../src/assets/looks/brochure/ink.ts'
import type { HandPose } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import { HAND } from '../../src/assets/looks/brochure/ownhands/hand.ts'
import type { HandMesh } from '../../src/assets/looks/brochure/ownhands/skin.ts'
import { picture, sheet } from './cut-view.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const made = (await import(/* @vite-ignore */ `/src/assets/looks/brochure/ownhands/${opt('hand', 'nearHand')}.ts`)) as Record<string, unknown>
type Make = (press: Press, side: 1 | -1) => HandMesh
const createHand = (made.createHand ?? (Object.values(made).find((x) => typeof x === 'object' && x !== null && 'createHand' in x) as { createHand: Make }).createHand) as Make
const hand = createHand(lookStock('breach'), args.includes('--left') ? -1 : 1), day = args.includes('--day')
console.log(`${hand.mesh.geometry.getAttribute('position').count / 3} triangles`)

const W = Number(opt('width', '300')), only = opt('only', 'sides,poses,small').split(',')
/** Seen from `from`, the hand's own frame, its fingers up. */
const shot = (pose: HandPose, from: readonly [number, number, number], arm: Vector3 | undefined, small: boolean): Uint8Array => {
  hand.write(pose, arm)
  const g = new Group(), turn = new Group()
  turn.add(hand.mesh)
  g.add(turn)
  const eye = new Vector3(...from).normalize(), middle = new Vector3(0, 0.085, 0.01)
  const at = middle.clone().addScaledVector(eye, small ? 0.36 : 0.42), up = new Vector3(0, 1, 0), side = new Vector3().crossVectors(up, eye).normalize(), top = new Vector3().crossVectors(eye, side)
  const lamp = (x: number, y: number, z: number, power: number): [number, number, number, number] => { const p = at.clone().addScaledVector(side, x).addScaledVector(top, y).addScaledVector(eye, z); return [p.x, p.y, p.z, power] }
  const lamps = [lamp(-0.5, 0.5, 0.1, 0.75), lamp(0.8, 0.3, -0.5, 0.35)]
  if (!small) return picture([g], { eye: at.toArray(), at: middle.toArray(), fov: 30, width: W, height: W, light: day ? 'day' : 'night', lamps, round: true })
  // As many of its rows as the game's picture gives a hand so far off, each drawn four wide.
  const rows = Math.round(W / 4), one = picture([g], { eye: at.toArray(), at: middle.toArray(), fov: (Math.atan((rows / 180) * Math.tan((26 * Math.PI) / 180)) * 360) / Math.PI, width: rows, height: rows, light: 'night', lamps, round: true }), big = new Uint8Array(W * W * 3)
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) big[(y * W + x) * 3 + k] = one[(Math.min(rows - 1, Math.floor(y / 4)) * rows + Math.min(rows - 1, Math.floor(x / 4))) * 3 + k]!
  return big
}
const BACK = [-0.25, 0.1, -1] as const, PALM = [-0.2, 0.05, 1] as const, THUMB = [1, 0.15, -0.35] as const, LITTLE = [-1, 0.1, 0.3] as const, OVER = [0.15, 0.9, 0.75] as const
const bent = (way: readonly [number, number, number]): Vector3 => new Vector3(...way).normalize()
const views: { readonly row: string; readonly name: string; readonly pose: HandPose; readonly from: readonly [number, number, number]; readonly arm?: Vector3 }[] = [
  { row: 'sides', name: 'rest, back', pose: HAND.rest, from: BACK }, { row: 'sides', name: 'rest, palm', pose: HAND.rest, from: PALM }, { row: 'sides', name: 'rest, thumb side', pose: HAND.rest, from: THUMB },
  { row: 'sides', name: 'rest, little side', pose: HAND.rest, from: LITTLE }, { row: 'sides', name: 'open, back', pose: HAND.open, from: [0, 0, -1] }, { row: 'sides', name: 'open, palm', pose: HAND.open, from: [0, 0, 1] },
  { row: 'poses', name: 'fist, back', pose: HAND.fist, from: BACK, arm: bent([0, -1, -0.5]) }, { row: 'poses', name: 'fist, palm', pose: HAND.fist, from: PALM }, { row: 'poses', name: 'fist, thumb side', pose: HAND.fist, from: THUMB },
  { row: 'poses', name: 'point', pose: HAND.point, from: THUMB }, { row: 'poses', name: 'pinch', pose: HAND.pinch, from: [1, 0.2, 0.7] }, { row: 'poses', name: 'grip, from over it', pose: HAND.grip, from: OVER },
  { row: 'small', name: 'rest, back', pose: HAND.rest, from: BACK }, { row: 'small', name: 'open, back', pose: HAND.open, from: [0, 0, -1] }, { row: 'small', name: 'rest, palm', pose: HAND.rest, from: PALM },
  { row: 'small', name: 'fist, thumb side', pose: HAND.fist, from: THUMB }, { row: 'small', name: 'fist, back', pose: HAND.fist, from: BACK }, { row: 'small', name: 'cup', pose: HAND.cup, from: [0.1, 0.5, 1] },
]
const shown = views.filter((v) => only.includes(v.row))
sheet(args[0]!, shown.map((v) => shot(v.pose, v.from, v.arm, v.row === 'small')), W, W, 6)
console.log(shown.map((v, i) => `${Math.floor(i / 6) + 1}.${(i % 6) + 1} ${v.name}`).join('  '))
