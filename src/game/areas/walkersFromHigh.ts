/**
 * The guests as the island has them from high up (fromHigh.ts): a few small figures in the day's colours that go along the walks of each zone, one for every so many who are in it. Nobody in particular:
 * who is who is seen from near. Without them six of six who looked at the map said that the park was deserted (2026-12-31).
 */
import { DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, type BufferGeometry, type ShaderMaterial } from 'three'
import { HighCut, type P } from '../../assets/looks/brochure/areas/high/cut.ts'
import type { HeartId } from '../../core/data/areas.ts'

/** One figure for so many guests, and at the most in a zone and on the island; metres a second they go, as fast as it takes to be seen to. */
const ONE_FOR = 3, MOST = 26, ALL = 220, PACE = 5.5
/** Squares on the way of one before it turns round, and metres it keeps from the middle of the walk. */
const STEPS = 18, ASIDE = 2.6
const INKS = [[237, 64, 52], [255, 185, 40], [46, 196, 199], [255, 255, 255], [255, 121, 58], [122, 75, 224]] as const

interface Way { readonly line: readonly P[]; readonly long: number; readonly phase: number; readonly side: number }
/** A figure: a coat and a head, cut out. White is where its own colour goes. */
function pawn(): BufferGeometry {
  const m = new HighCut(), round = (r: number, u: number, n = 8): P[] => Array.from({ length: n }, (_, i): P => [r * Math.sin((2 * Math.PI * i) / n), u + r * Math.cos((2 * Math.PI * i) / n)])
  m.stands('#123849', [[-3.5, -0.4], [3.5, -0.4], [3.1, 7.6], [-3.1, 7.6]], 0, 0)
  m.stands('#123849', round(3.3, 9.4), 0, 0)
  m.stands('#ffffff', [[-2.3, 0.7], [2.3, 0.7], [2, 7], [-2, 7]], 0, 0, 0.3)
  m.stands('#ffdcb4', round(2.2, 9.5), 0, 0, 0.3)
  return m.finish().solid
}

export interface WalkersFromHigh {
  readonly mesh: InstancedMesh
  /** The walks of a zone as they are now, in the island's metres; none: it is gone. */
  zone(id: HeartId, walks: readonly (readonly [P, P])[] | null): void
  /** `time`: seconds of the island's life; `guests`: how many are in each. */
  frame(time: number, guests: ReadonlyMap<HeartId, number>): void
  dispose(): void
}
export function createWalkersFromHigh(ink: (more: { vertexShader: string; side: typeof DoubleSide }) => ShaderMaterial): WalkersFromHigh {
  const material = ink({
    side: DoubleSide,
    vertexShader: 'attribute vec4 ink; attribute vec3 coat; uniform float rise; varying vec4 v; void main() { v = vec4(ink.r > 0.99 && ink.b > 0.99 ? coat : ink.rgb, 1.0); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * mix(1.0, 1.45, rise), 1.0); }',
  })
  const mesh = new InstancedMesh(pawn(), material, ALL), coats = new Float32Array(ALL * 3), m = new Matrix4(), ways = new Map<HeartId, readonly Way[]>()
  for (let i = 0; i < ALL; i++) coats.set(INKS[(i * 5 + (i >> 2)) % INKS.length]!.map((c) => c / 255), i * 3)
  mesh.geometry.setAttribute('coat', new InstancedBufferAttribute(coats, 3))
  mesh.frustumCulled = false
  mesh.count = 0
  return {
    mesh,
    zone(id, walks) {
      if (!walks?.length) { ways.delete(id); return }
      const key = (p: P): string => `${Math.round(p[0])},${Math.round(p[1])}`, next = new Map<string, P[]>(), at = new Map<string, P>()
      for (const [a, b] of walks) for (const [p, q] of [[a, b], [b, a]] as const) { at.set(key(p), p); const l = next.get(key(p)); if (l) l.push(q); else next.set(key(p), [q]) }
      const places = [...at.keys()]
      let n = 0
      const luck = (): number => { const v = Math.sin(++n * 12.9898 + places.length) * 43758.5453; return v - Math.floor(v) }
      ways.set(id, Array.from({ length: MOST }, (_, i) => {
        let from = '', here = places[Math.floor(((i + 0.5) / MOST) * places.length)]!
        const line: P[] = [at.get(here)!]
        // On and not back, where the walk goes on.
        for (let k = 0; k < STEPS; k++) { const all = next.get(here)!, on = all.filter((q) => key(q) !== from), to = (on.length ? on : all)[Math.floor(luck() * (on.length || all.length))]!; from = here; here = key(to); line.push(to) }
        return { line, long: line.reduce((s, p, j) => (j ? s + Math.hypot(p[0] - line[j - 1]![0], p[1] - line[j - 1]![1]) : 0), 0), phase: luck() * 4000, side: (luck() < 0.5 ? -1 : 1) * ASIDE }
      }))
    },
    frame(time, guests) {
      let n = 0
      for (const [id, all] of ways) for (let i = 0; i < Math.min(all.length, Math.ceil((guests.get(id) ?? 0) / ONE_FOR)) && n < ALL; i++) {
        const { line, long, phase, side } = all[i]!, d = (time * PACE + phase) % (2 * long)
        let left = d < long ? d : 2 * long - d, j = 1
        while (j < line.length - 1) { const l = Math.hypot(line[j]![0] - line[j - 1]![0], line[j]![1] - line[j - 1]![1]); if (left <= l) break; left -= l; j++ }
        const [a, b] = [line[j - 1]!, line[j]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(1, left / l)
        m.makeTranslation(a[0] + (b[0] - a[0]) * k + side * 0.7, 3.9, a[1] + (b[1] - a[1]) * k + side * 0.7)
        mesh.setMatrixAt(n++, m)
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); mesh.dispose(); mesh.removeFromParent() },
  }
}
