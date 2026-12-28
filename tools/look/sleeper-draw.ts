// Run by sleeper.ts beside this.
import { Bone, BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { Actor, BreachState } from '../../src/contract/breach.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { SKULLS, type TwoLegged } from '../../src/core/data/nightBodies.ts'
import { BONE, SPINE, cutBody } from '../../src/game/horror/body.ts'
import { lieAsleep, SLEEPERS, type Sleeper } from '../../src/game/horror/sleeper.ts'
import { FRILL, RAPTOR, RUNNER } from '../../src/game/horror/species.ts'
import { drawnNight } from '../actors/drawnBody.ts'
import { openStage } from '../actors/trueShot.ts'
import { picture, sheet } from './cut-view.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const kind = opt('kind', 'velociraptor') as TwoLegged, asset = `animal.${kind}`, from = opt('from', '')
if (from !== '') {
  const theirs = Object.values((await import(/* @vite-ignore */ `/src/game/horror/${from}.ts`)) as Record<string, Record<string, Sleeper>>).find((x) => typeof x === 'object' && x !== null && asset in x)
  if (theirs === undefined) throw new Error(`${from}.ts has no sleeper for ${asset}`)
  Object.assign(SLEEPERS, theirs)
}
// `--up`: with its head lifted.
if (args.includes('--up')) SLEEPERS[asset] = { ...SLEEPERS[asset]!, ...SLEEPERS[asset]!.up }
const n2 = (x: number): string => (Math.abs(x) < 0.005 ? '0.00' : x.toFixed(2))

// ---- as the night draws it, on level ground
const stage = openStage(), { act, at } = stage, b = act.breach, pack = act.level.packs[0]!.id, tick = 4000 as BreachState['tick'], you = { x: at.x, z: at.z + 6 }
const body = { id: 0, kind, at, feet: groundAt(act.level, at), facing: 0, ...(kind === 'gallimimus' ? { mode: 'home', timer: 0, rounds: -1, pack: null, penned: 'lies' } : { mode: 'prowl', timer: 1, rounds: 1, pack, prowl: { does: 'sleeps', since: 1000 } }), pen: null, cause: null } as unknown as Actor
const night = drawnNight(act), now = { ...act, breach: { ...b, phase: 'crossing', tick, opening: null, actors: [body], attention: [], prowl: [{ pack, knows: 'unaware', since: tick, sure: 0, along: 0 }], player: { ...b.player, at: you, feet: groundAt(act.level, you), yaw: 0 } } } as typeof act
for (let t = 0; t < 50; t++) night.frame({ ...now, breach: { ...now.breach, tick: ((tick as number) + t) as typeof tick } }, 'actor:0', t / TICK_HZ)
const g = groundAt(act.level, at), parts = night.bodies().find((x) => x.key === 'actor:0')!.parts, meshes: Mesh[] = []
let [low, high] = [Infinity, -Infinity]
const lows: string[] = []
for (const { corners, leg } of parts) {
  let least: readonly [number, number, number] = [0, Infinity, 0]
  const place = new Float32Array(corners.length), paint = new Float32Array((corners.length / 3) * 4)
  for (let i = 0; i < corners.length; i += 3) {
    // Its front (north) to +Z, as its own frame has it.
    place[i] = -(corners[i]! - at.x); place[i + 1] = corners[i + 1]! - g; place[i + 2] = -(corners[i + 2]! - at.z)
    low = Math.min(low, place[i + 1]!); high = Math.max(high, place[i + 1]!)
    if (place[i + 1]! < least[1]) least = [place[i]!, place[i + 1]!, place[i + 2]!]
    paint.set(leg ? [0.62, 0.5, 0.36, 0] : [0.55, 0.62, 0.6, 0], (i / 3) * 4)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(place, 3)); geometry.setAttribute('paint', new BufferAttribute(paint, 4))
  meshes.push(new Mesh(geometry, new MeshBasicMaterial()))
  lows.push(`${leg ? 'legs' : `piece of ${corners.length / 9} triangles`} ${n2(least[1])} at ${n2(least[0])}, ${n2(least[2])}`)
}
const floor = new BufferGeometry()
floor.setAttribute('position', new BufferAttribute(new Float32Array([-9, 0, -9, -9, 0, 9, 9, 0, 9, -9, 0, -9, 9, 0, 9, 9, 0, -9]), 3))
floor.setAttribute('paint', new BufferAttribute(new Float32Array(Array.from({ length: 6 }, () => [0.3, 0.28, 0.22, 0]).flat()), 4))
const things = [...meshes, new Mesh(floor, new MeshBasicMaterial())], size = kind === 'dilophosaurus' ? 1.75 : kind === 'gallimimus' ? 1.6 : 1, w = Number(opt('width', '480')), h = Math.round((w * 5) / 8)
const views = [[[2 * size, 1.65, 2.6 * size], [0, 0.2, 0], 46], [[3.4 * size, 0.7, 0.2], [0, 0.25, 0], 42], [[-1.4 * size, 1.2, -2.8 * size], [0, 0.2, 0], 46], [[0.001, 4 * size, 0], [0, 0, 0.001], 42]] as const
sheet(args[0]!, views.map(([eye, to, fov]) => picture(things, { eye, at: to, fov, light: 'day', width: w, height: h })), w, h, 2)

// ---- what is in the ground, over it, and in itself; by the bones
const build = kind === 'dilophosaurus' ? FRILL : kind === 'gallimimus' ? RUNNER : RAPTOR, cut = cutBody(build), bones = Array.from({ length: 21 }, () => new Bone()), s = SLEEPERS[asset]!
lieAsleep(cut, bones, s, 1, 0, () => 0)
const spot = (bone: number, x: number, y: number, z: number): Vector3 => new Vector3(x, y, z).applyMatrix4(bones[bone]!.matrixWorld), joint = (bone: number): Vector3 => spot(bone, cut.bind[bone]!.x, cut.bind[bone]!.y, cut.bind[bone]!.z)
// A ring of the skin goes with the two bones it lies between (body.ts).
const rings = build.spine.map(([z, y, wide, tall], i) => {
  let n = build.at.findIndex((r) => i <= r)
  if (n < 0) n = build.at.length - 1
  const t = n === 0 ? 1 : (i - build.at[n - 1]!) / (build.at[n]! - build.at[n - 1]!), share = Math.min(1, Math.max(0, t * t * (3 - 2 * t))), of = (k: number): Vector3 => spot(SPINE[k]!, 0, y, z)
  return { p: of(Math.max(0, n - 1)).lerp(of(n), share), wide, tall }
})
const S = SKULLS[kind], head = joint(BONE.head), snout = spot(BONE.head, 0, cut.bind[BONE.head]!.y + S.up, cut.bind[BONE.head]!.z + S.reach * 0.9), { thick, toes } = build.leg
console.log(`skin:   lowest ${n2(low)} (0: on the ground; below: in it), highest ${n2(high)} m; the lowest of each piece (trunk, tail, neck and arms are one; the skull and its jaw their own): ${lows.join('; ')}`)
rings.forEach((r, i) => console.log(`ring ${String(i).padStart(2)}: ${[r.p.x, r.p.y, r.p.z].map(n2).join(', ')}  its belly ${n2(r.p.y - r.tall)} over the ground${i < 5 ? ' (tail)' : i > 10 ? ' (neck)' : ''}`))
console.log(`head:   hinge ${head.toArray().map(n2).join(', ')}, snout ${snout.toArray().map(n2).join(', ')}; the tail's end is ${n2(rings[0]!.p.distanceTo(snout))} m from its snout, ${n2(rings[0]!.p.distanceTo(head))} from the back of its skull`)
for (const [name, bone] of [['left', BONE.thighL], ['right', BONE.thighR]] as const) console.log(`${name} leg: hip ${joint(bone).toArray().map(n2).join(', ')}  knee ${joint(bone + 1).toArray().map(n2).join(', ')}  ankle ${joint(bone + 2).toArray().map(n2).join(', ')}  toes ${joint(bone + 3).toArray().map(n2).join(', ')}`)
// Its tail and head through its trunk or one another: two lengths of it nearer than they are thick.
const chain = [...rings.map((r) => ({ p: r.p, r: (r.wide + r.tall) / 2 })), { p: snout, r: S.high * 0.6 }]
for (let i = 0; i + 1 < chain.length; i++) for (let k = i + 4; k + 1 < chain.length; k++) {
  let near = Infinity, room = 0
  for (let u = 0; u <= 1; u += 0.1) for (let x = 0; x <= 1; x += 0.1) { const d = chain[i]!.p.clone().lerp(chain[i + 1]!.p, u).distanceTo(chain[k]!.p.clone().lerp(chain[k + 1]!.p, x)); if (d < near) { near = d; room = chain[i]!.r * (1 - u) + chain[i + 1]!.r * u + chain[k]!.r * (1 - x) + chain[k + 1]!.r * x } }
  if (near < room * 0.85) console.log(`in itself: length ${i} to ${i + 1} is ${n2(room - near)} m in length ${k} to ${k + 1}`)
}
if (args.includes('--body')) {
  const r2 = (x: number): number => Math.round(x * 100) / 100 + 0, bars: (string | number)[][] = []
  const bar = (part: string, a: Vector3, to: Vector3, ra: number, rb: number, flat: number): void => { bars.push([part, ...[...a.toArray(), ...to.toArray(), ra, rb, flat].map(r2)]) }
  rings.slice(1).forEach((r, i) => { const a = rings[i]!; bar(i < 5 ? 'tail' : 'trunk', a.p, r.p, a.tall, r.tall, (a.wide + r.wide) / (a.tall + r.tall)) })
  bar('trunk', head, snout, S.high, S.high * 0.8, S.wide / S.high)
  for (const [side, bone] of [['left', BONE.thighL], ['right', BONE.thighR]] as const) {
    const [hip, knee, ankle, toe] = [joint(bone), joint(bone + 1), joint(bone + 2), joint(bone + 3)], end = spot(bone + 3, 0, 0.05 * thick, toes)
    bar('trunk', hip, knee, 1.15 * thick, 0.5 * thick, 0.6); bar(side, knee, ankle, 0.5 * thick, 0.3 * thick, 0.8); bar(side, ankle, toe, 0.25 * thick, 0.22 * thick, 1); bar(side, toe, end, 0.25 * thick, 0.1 * thick, 1.8)
  }
  console.log(`  ${kind}: [\n${bars.map((x) => `    ${JSON.stringify(x).replace(/"/g, "'").replace(/,/g, ', ')},`).join('\n')}\n  ],`)
}
night.dispose()
