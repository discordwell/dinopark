// How his left hand has hold of a round as he loads (src/assets/looks/brochure/ownhands/grip.ts), measured on the skin as it is drawn, and drawn near. Run by grip.ts beside this.
import { Group, Matrix4, type Object3D, Quaternion, Vector3 } from 'three'
import type { OwnHands } from '../../src/contract/ownHands.ts'
import { lookStock } from '../../src/assets/looks/brochure/index.ts'
import { GRIP, heldRound, RIM_TO_MIDDLE, type Grip } from '../../src/assets/looks/brochure/ownhands/grip.ts'
import { at, deepest, pressOf, rest, touchOf } from '../../src/assets/looks/brochure/ownhands/measure.ts'
import { ROUND } from '../../src/assets/looks/brochure/ownhands/loading.ts'
import { createHands } from '../../src/assets/looks/brochure/ownhands/rig.ts'
import { REST } from '../../src/lookspage/own-hands/states.ts'
import { picture, sheet } from './cut-view.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const named = opt('hand', '')
/** `--hand gripAstra`: the module of that name in ownhands/, its first export that is a Grip; else the one in use. */
const grip: Grip = named === '' ? GRIP : (Object.values((await import(/* @vite-ignore */ `/src/assets/looks/brochure/ownhands/${named}.ts`)) as Record<string, Grip>).find((x) => typeof x === 'object' && 'hold' in x) ?? GRIP)
const press = lookStock('breach'), rig = createHands(press, grip)

const mm = (metres: number): string => (metres * 1000).toFixed(1)
/** The hand bent as `pose`, a round in it. */
const { hand } = rig.leftHand
hand.write(grip.hold)
const round = heldRound(grip)
const [thumb, index] = (['thumb', 'index'] as const).map((d) => touchOf(hand, d, round, 0.0012, 0.02)) as [ReturnType<typeof touchOf>, ReturnType<typeof touchOf>]
const apart = Math.abs(((((thumb.side - index.side) * 180) / Math.PI + 540) % 360) - 180)
console.log(`holds:   thumb ${mm(thumb.gap)} mm off the brass, ${mm(thumb.behind)} mm under the back of the rim; forefinger ${mm(index.gap)} mm off it, ${mm(index.behind)} mm under; ${apart.toFixed(0)} degrees apart about the round (180: opposite)`)
for (const d of ['middle', 'ring', 'little'] as const) { const t = touchOf(hand, d, round, -0.004, 0.047); console.log(`         ${d} finger ${mm(t.gap)} mm from that round`) }
hand.write(grip.press)
const pushed = new Matrix4().compose(grip.ball.clone().addScaledVector(grip.pushes.clone().normalize(), RIM_TO_MIDDLE), new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), grip.pushes.clone().normalize()), new Vector3(1, 1, 1))
console.log(`pushes:  the ball of the thumb ${mm(pressOf(hand, pushed))} mm off the back of the rim (below 0: into it); forefinger ${mm(touchOf(hand, 'index', pushed, -0.002, 0.02).gap)} mm off the brass`)
/** Through the gun, at every share of a round and of the turn after it, and with the cylinder held, shown and shut. */
const shares = Array.from({ length: 41 }, (_, i) => i / 40), all = {
  'a round': shares.map((share) => at({ ...rest, palm: 6, loading: { of: 'round', share } }, false, undefined, grip)), 'the turn after it': shares.slice(1).map((turn) => at({ ...rest, palm: 5, turn }, true, undefined, grip)),
  'the rest of it': [at(rest, false, undefined, grip), at({ ...rest, palm: 6 }, false, undefined, grip), ...shares.map((share) => at({ ...rest, palm: share > 0.42 ? 6 : 0, loading: { of: 'cases', share } }, false, undefined, grip))],
}
for (const [name, of] of Object.entries(all)) { const w = deepest(hand, of); console.log(`gun:     ${name}: at the deepest ${mm(w.metres)} mm in it, ${w.what}`) }
console.log(`drawn in ${hand.mesh.geometry.getAttribute('position').count / 3} triangles`)

/** The four: takes one out of the palm; holds it by the rim; at the mouth of its chamber, in two thirds; the thumb pushes it home. */
const AT = { takes: ROUND.picked * 0.55, holds: (ROUND.picked + ROUND.over) / 2, mouth: ROUND.in, pushes: (ROUND.thumb + 1) / 2 }
const state = (share: number): OwnHands => ({ ...REST, open: 1, palm: 4, chambers: ['empty', 'empty', 'empty', 'empty', 'live', 'live'], loading: { of: 'round', share } })
const [w, h] = [Number(opt('width', '480')), Math.round((Number(opt('width', '480')) * 9) / 16)]
const near: Uint8Array[] = [], seen: Uint8Array[] = []
for (const share of Object.values(AT)) {
  rig.pose(state(share))
  const g = new Group(), kept: Object3D | null = rig.root.parent
  g.add(rig.root)
  const lamps = [[0.5, 0.6, 0.5, 1.1], [-0.8, 0.5, -0.2, 0.5]] as const
  near.push(picture([g], { eye: [0, 0, 0], at: [-0.075, -0.05, -0.2], fov: Number(opt('fov', '26')), width: w, height: h, light: 'night', lamps }))
  seen.push(picture([g], { eye: [0, 0, 0], at: [0, 0, -1], fov: 52, width: w, height: h, light: 'night', lamps }))
  if (kept !== null) kept.add(rig.root)
}
sheet(args[0]!, [...near, ...seen], w, h, 4)
