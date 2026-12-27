/**
 * 2026-12-24: where a round goes, seen in the world and not on the glass (playtest far-2, three rounds: "no hit, no sign why"). It tears the rain open along
 * its way for a moment, shakes the leaves it goes through, and where it ends throws up what it went into: a fountain of wet earth, a plume of water, chips off a stone
 * or a wreck, splinters. So a miss says which way it went and how far off, and a round from the hip is seen to go to one side.
 * Everything is a function of what it is given and the frame's clock; a kind that has nothing in the air costs no draw.
 */
import * as T from 'three'
import type { RoundEnds, RoundIn } from '../../contract/breach.ts'

type Kind = RoundIn | 'hide' | 'leaves' | 'rain'
/** What each throws: how many, how large (metres), how fast up and out (metres a second), its two tones, dark and pale, how long it hangs, seconds, and what pulls it down. */
interface Throw { readonly count: number; readonly size: number; readonly up: number; readonly out: number; readonly tones: readonly [readonly [number, number, number], readonly [number, number, number]]; readonly hangs: number; readonly falls: number }
const THROWS: Readonly<Record<Kind, Throw>> = {
  earth: { count: 30, size: 0.13, up: 5, out: 1.2, tones: [[0.34, 0.29, 0.23], [0.85, 0.79, 0.67]], hangs: 0.9, falls: 9.8 },
  water: { count: 26, size: 0.08, up: 5.2, out: 0.8, tones: [[0.4, 0.46, 0.5], [0.72, 0.78, 0.8]], hangs: 1, falls: 9.8 },
  stone: { count: 22, size: 0.09, up: 2.6, out: 2.6, tones: [[0.5, 0.51, 0.52], [1, 1, 0.97]], hangs: 0.6, falls: 9.8 },
  wood: { count: 20, size: 0.1, up: 2.2, out: 2, tones: [[0.5, 0.38, 0.25], [0.95, 0.8, 0.58]], hangs: 0.7, falls: 9.8 },
  metal: { count: 16, size: 0.05, up: 2, out: 2.8, tones: [[0.6, 0.5, 0.3], [0.95, 0.85, 0.6]], hangs: 0.35, falls: 6 },
  // R423: off an animal, a puff of the day's dust out of its hide and dark in it: seen, and gone before one can wonder at it. At six metres a dot of the print is three centimetres: of crumbs of five, half of
  // them dark, nothing was to be seen on a dark leg, and little by a tail (seen on the page, 2026-12-27). So the dust is as pale as a stone's.
  hide: { count: 30, size: 0.08, up: 1.5, out: 1.7, tones: [[0.1, 0.014, 0.012], [1, 0.94, 0.82]], hangs: 0.5, falls: 5 },
  leaves: { count: 20, size: 0.14, up: 1.8, out: 1.4, tones: [[0.2, 0.32, 0.19], [0.55, 0.72, 0.46]], hangs: 1.1, falls: 4 },
  rain: { count: 0, size: 0.016, up: 0, out: 0, tones: [[0.8, 0.86, 0.9], [1, 1, 1]], hangs: 0.14, falls: 1.5 },
}
const KINDS = Object.keys(THROWS) as Kind[]
/** The night's light is a tenth of day's: the pale half of what is thrown up is this many times as pale as it would lie, and the dark half is as it is, so that it is seen before bright ground and dark. */
const PALE = 6
/** The torn rain: a dash every so many metres, from the muzzle to so far off. */
const RAIN = { every: 0.5, to: 20, long: 0.32, aside: 0.04 } as const
/** The muzzle from the eye with the gun at the hip, metres: ahead, to the right, down. At the eye it is on the line. */
const MUZZLE = [0.75, 0.16, 0.2] as const
const MOST = 72
/** No bit is born larger than this share of its way from the eye: a round through the fern beside his face threw up leaves as large as fir trees (playtest far-6, 2026-12-25). */
const NEAR = 0.035

interface Bit { readonly at: T.Vector3; readonly v: T.Vector3; readonly born: number; readonly size: T.Vector3; readonly turn: T.Quaternion; readonly axis: T.Vector3; readonly spin: number; readonly floor: number }

export interface Strikes { readonly object: T.Object3D; flown(ends: RoundEnds, seed: number, now: number, raining: boolean, raised: number): void; /** R423: off the hide of an animal, at `at`, by a round that came along `way`. */ off(at: T.Vector3, eye: T.Vector3, way: T.Vector3, seed: number, now: number): void; frame(now: number): void; dispose(): void }

export function createStrikes(material: T.ShaderMaterial): Strikes {
  const object = new T.Group()
  /** A shard, half in the dark tone and half in the pale. */
  const shard = ([dark, pale]: Throw['tones']): T.BufferGeometry => {
    const g = new T.BufferGeometry()
    const points = [[-0.5, -0.3, 0.1], [0.5, -0.2, -0.1], [0, 0.6, 0], [0.1, -0.2, 0.5], [-0.1, -0.1, -0.5]] as const
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(points.flatMap(() => [0, 1, 0]), 3))
    g.setAttribute('flesh', new T.Float32BufferAttribute(points.flatMap((_, i) => [...(i % 2 === 0 ? pale.map((c) => c * PALE) : dark), 0.6]), 4))
    g.setAttribute('mark', new T.Float32BufferAttribute(points.map(() => 0), 1))
    g.setIndex([0, 1, 2, 1, 0, 2, 3, 4, 2, 4, 3, 2])
    return g
  }
  const meshes = new Map(KINDS.map((kind) => {
    const mesh = new T.InstancedMesh(shard(THROWS[kind].tones), material, MOST)
    mesh.frustumCulled = false
    mesh.visible = false
    object.add(mesh)
    return [kind, { mesh, bits: [] as Bit[] }] as const
  }))
  const roll = (seed: number, i: number): number => {
    const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453
    return x - Math.floor(x)
  }
  const [m, q, s, up, ahead] = [new T.Matrix4(), new T.Quaternion(), new T.Vector3(), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)]
  let last = 0
  const add = (kind: Kind, bit: Bit): void => {
    const { bits } = meshes.get(kind)!
    if (bits.length >= MOST) bits.shift()
    bits.push(bit)
  }
  /** Thrown up at `at`, back the way the round came and to all sides, a tall narrow fountain in the middle of it. */
  const thrown = (kind: Kind, at: T.Vector3, eye: T.Vector3, back: T.Vector3, seed: number, now: number): void => {
    const t = THROWS[kind], most = NEAR * at.distanceTo(eye)
    for (let i = 0; i < t.count; i++) {
      const [round, high, far] = [roll(seed, i) * Math.PI * 2, 0.35 + 0.65 * roll(seed, i + 40), roll(seed, i + 80)]
      const v = new T.Vector3(Math.sin(round) * t.out * far, t.up * high, Math.cos(round) * t.out * far).addScaledVector(back, 0.35 * t.out)
      const size = Math.min(most, t.size * (0.6 + 1.1 * roll(seed, i + 120)))
      // Each lies its own way and turns about its own axis: upright, dark with a pale tip, they stood there like trees.
      const own = (n: number): T.Vector3 => new T.Vector3(roll(seed, i + n) - 0.5, roll(seed, i + n + 40) - 0.5, roll(seed, i + n + 80) - 0.5).normalize()
      add(kind, { at: at.clone(), v, born: now, size: new T.Vector3(size, size * 1.6, size), turn: new T.Quaternion().setFromAxisAngle(own(200), 2 * round), axis: own(400), spin: (roll(seed, i + 160) - 0.5) * 14, floor: kind === 'earth' || kind === 'water' ? at.y : at.y - 3 })
    }
  }
  return {
    object,
    off(at, eye, way, seed, now) {
      const back = way.clone().multiplyScalar(-1)
      thrown('hide', at.clone().addScaledVector(back, 0.03), eye, back, seed, now)
    },
    flown(ends, seed, now, raining, raised) {
      const from = new T.Vector3(ends.from.x, ends.from.y, ends.from.z)
      const at = new T.Vector3(ends.at.x, ends.at.y, ends.at.z)
      const way = at.clone().sub(from)
      const metres = way.length()
      if (metres < 1e-6) return
      way.multiplyScalar(1 / metres)
      const back = way.clone().multiplyScalar(-1).setY(0)
      if (ends.in !== null) thrown(ends.in, at, from, back, seed, now)
      if (ends.leaves !== undefined) thrown('leaves', new T.Vector3(ends.leaves.x, ends.leaves.y, ends.leaves.z), from, way.clone().setY(0).multiplyScalar(0.6), seed + 3, now)
      if (!raining) return
      // From the muzzle, which at the hip is not where the eye is: so the way it went is seen, and seen to end off the middle.
      const [out, aside, down] = MUZZLE, hip = 1 - raised
      const right = new T.Vector3().crossVectors(way, up).normalize()
      const start = from.clone().addScaledVector(way, out).addScaledVector(right, aside * hip).addScaledVector(up, -down * hip)
      const flight = at.clone().sub(start), long = flight.length()
      flight.multiplyScalar(1 / long)
      const along = new T.Quaternion().setFromUnitVectors(ahead, flight)
      for (let d = 0.3, i = 0; d < Math.min(RAIN.to, long); d += RAIN.every, i++) {
        const off = new T.Vector3((roll(seed, i) - 0.5) * RAIN.aside, (roll(seed, i + 50) - 0.5) * RAIN.aside, 0)
        // Farther off a dash is thicker, so that it does not fall between the print's rows.
        const wide = THROWS.rain.size * (0.5 + d / 7)
        add('rain', { at: start.clone().addScaledVector(flight, d).add(off), v: off.clone().multiplyScalar(9), born: now + 0.0015 * d, size: new T.Vector3(wide, wide, RAIN.long * (0.7 + 0.6 * roll(seed, i + 90))), turn: along, axis: up, spin: 0, floor: -Infinity })
      }
    },
    frame(now) {
      const dt = Math.min(0.1, Math.max(0, now - last))
      last = now
      for (const [kind, { mesh, bits }] of meshes) {
        const t = THROWS[kind]
        let n = 0
        for (let i = bits.length - 1; i >= 0; i--) {
          const b = bits[i]!
          const age = now - b.born
          if (age > t.hangs * 2 || (b.at.y < b.floor && b.v.y < 0)) {
            bits.splice(i, 1)
            continue
          }
          if (age > 0) {
            b.v.y -= t.falls * dt
            b.at.addScaledVector(b.v, dt)
          }
          const left = Math.max(0, 1 - Math.max(0, age - t.hangs * 0.5) / t.hangs)
          m.compose(b.at, b.spin === 0 ? b.turn : q.setFromAxisAngle(b.axis, b.spin * age).multiply(b.turn), s.copy(b.size).multiplyScalar(left))
          mesh.setMatrixAt(n++, m)
        }
        mesh.count = n
        mesh.visible = n > 0
        if (n > 0) mesh.instanceMatrix.needsUpdate = true
      }
    },
    dispose() {
      object.removeFromParent()
      for (const { mesh } of meshes.values()) {
        mesh.geometry.dispose()
        mesh.dispose()
      }
    },
  }
}
