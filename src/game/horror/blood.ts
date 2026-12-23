/**
 * What a round does to a body, past the body's own flinch (pose.ts) and the dark wet place it leaves on the hide
 * (hide.ts): a few drops that fall where they are knocked, and where they fall they stay, near black, a trail a hurt
 * animal leaves a drop at a time. No spray, no red.
 */
import * as T from 'three'

const DROPS = 40
const STAINS = 160
const INK: readonly [number, number, number] = [0.075, 0.012, 0.01]

interface Drop { at: T.Vector3; v: T.Vector3; until: number; floor: number }

export function createBlood(material: T.ShaderMaterial): { readonly object: T.Object3D; burst(at: T.Vector3, away: T.Vector3, floor: number, seed: number, now: number): void; drip(at: T.Vector3, floor: number, seed: number, now: number): void; frame(now: number): void; dispose(): void } {
  const object = new T.Group()
  const flat = (points: readonly (readonly [number, number, number])[], index: readonly number[]): T.BufferGeometry => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(points.flatMap(() => [0, 1, 0]), 3))
    g.setAttribute('flesh', new T.Float32BufferAttribute(points.flatMap(() => [...INK, 1.5]), 4))
    g.setAttribute('mark', new T.Float32BufferAttribute(points.map(() => 0), 1))
    g.setIndex([...index])
    return g
  }
  const drop = flat([[-0.5, 0, 0], [0.5, 0, 0], [0, 1.6, 0], [0, 0, -0.5], [0, 0, 0.5]], [0, 1, 2, 1, 0, 2, 3, 4, 2, 4, 3, 2])
  const rim = Array.from({ length: 7 }, (_, i): [number, number, number] => {
    const a = (i / 7) * Math.PI * 2
    const r = 0.5 * (0.62 + 0.38 * Math.sin(i * 2.7 + 0.6))
    return [Math.sin(a) * r, 0, Math.cos(a) * r]
  })
  const stain = flat([[0, 0, 0], ...rim], rim.flatMap((_, i) => [0, 1 + i, 1 + ((i + 1) % rim.length)]))
  const drops = new T.InstancedMesh(drop, material, DROPS)
  const stains = new T.InstancedMesh(stain, material, STAINS)
  for (const mesh of [drops, stains]) {
    mesh.frustumCulled = false
    mesh.count = 0
    object.add(mesh)
  }
  const falling: Drop[] = []
  let laid = 0
  let last = 0
  const m = new T.Matrix4()
  const q = new T.Quaternion()
  const s = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const lay = (at: T.Vector3, floor: number, size: number, turn: number): void => {
    m.compose(s.set(at.x, floor + 0.012 + (laid % 7) * 0.0012, at.z).clone(), q.setFromAxisAngle(up, turn), new T.Vector3(size, 1, size))
    stains.setMatrixAt(laid % STAINS, m)
    laid++
    stains.count = Math.min(STAINS, laid)
    stains.instanceMatrix.needsUpdate = true
  }
  const roll = (seed: number, i: number): number => {
    const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453
    return x - Math.floor(x)
  }
  return {
    object,
    burst(at, away, floor, seed, now) {
      for (let i = 0; i < 9 && falling.length < DROPS; i++) {
        const v = away.clone().multiplyScalar(0.8 + 2.4 * roll(seed, i)).add(new T.Vector3((roll(seed, i + 20) - 0.5) * 1.6, 0.4 + 1.5 * roll(seed, i + 40), (roll(seed, i + 60) - 0.5) * 1.6))
        falling.push({ at: at.clone(), v, until: now + 2, floor })
      }
    },
    drip(at, floor, seed, now) {
      if (falling.length < DROPS) falling.push({ at: at.clone(), v: new T.Vector3((roll(seed, 1) - 0.5) * 0.3, 0, (roll(seed, 2) - 0.5) * 0.3), until: now + 2, floor })
    },
    frame(now) {
      const dt = Math.min(0.1, Math.max(0, now - last))
      last = now
      let n = 0
      for (let i = falling.length - 1; i >= 0; i--) {
        const d = falling[i]!
        d.v.y -= 9.8 * dt
        d.at.addScaledVector(d.v, dt)
        if (d.at.y <= d.floor || now > d.until) {
          if (d.at.y <= d.floor) lay(d.at, d.floor, 0.05 + 0.16 * roll(d.at.x * 3.1, i), d.at.z * 7)
          falling.splice(i, 1)
          continue
        }
        m.compose(d.at, q.identity(), s.set(0.02, 0.022, 0.02))
        drops.setMatrixAt(n++, m)
      }
      drops.count = n
      drops.instanceMatrix.needsUpdate = true
    },
    dispose() {
      object.removeFromParent()
      drop.dispose()
      stain.dispose()
      drops.dispose()
      stains.dispose()
    },
  }
}
