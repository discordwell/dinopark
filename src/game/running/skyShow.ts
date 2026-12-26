/**
 * Rockets over his pens and rides on the evening of the town's last day (R382): each goes up from the ground where he pointed, opens over it white
 * and then in one colour with a pale heart, draws its sparks out and lets them hang and fall; and for a moment its colour lies on the ground under
 * it. In the scene and not on the page over it, so that the photograph of the evening has them. All of them are one set of points and one of discs.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Points, PointsMaterial, SRGBColorSpace, type Scene } from 'three'
import { COMFORT } from '../../core/view/comfort.ts'
import { LIT_UP } from './dusk.ts'

export interface SkyShow {
  /** One goes up from a place on the ground: a little beside it and as high as it comes, or from there and `high` metres up. */
  launch(x: number, z: number, high?: number): void
  /** `half`: half the view's height in metres, by which they are drawn larger from afar. */
  frame(seconds: number, half: number): void
  /** How many went up and how many opened in this frame, for the sound, and where the last of each did. */
  sent(): { readonly n: number; readonly x: number; readonly z: number }
  opened(): { readonly n: number; readonly x: number; readonly z: number }
  /** None is up. */
  empty(): boolean
  dispose(): void
}

/** At once in the sky, sparks of each, how many places of each spark are drawn (where it is, and where it just was), and points of its tail. */
const MOST = 22, SPARKS = 108, TRAIL = 3, TAIL = 9, EACH = SPARKS * TRAIL + TAIL
/** Seconds up, open, and in all; metres to where it opens, and of its ball close in. */
export const RISES = 0.9
const OPEN = 2.7, UP = 34, BALL = 19
const INKS = ['#ffb928', '#ff6fa3', '#35d0d6', '#a7e25a', '#ff793a', '#b592ef'] as const

interface Rocket { readonly x: number; readonly z: number; readonly ink: Color; readonly high: number; readonly ball: number; readonly twist: number; t: number }

/** Directions spread evenly over a ball. */
const DIRS: readonly (readonly [number, number, number])[] = Array.from({ length: SPARKS }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / SPARKS, r = Math.sqrt(1 - y * y), a = i * 2.39996
  return [Math.cos(a) * r, y, Math.sin(a) * r]
})

function soft(stops: readonly (readonly [number, string])[]): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')
  if (g) {
    const fade = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    for (const [at, ink] of stops) fade.addColorStop(at, ink)
    g.fillStyle = fade
    g.fillRect(0, 0, 32, 32)
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

export function createSkyShow(scene: Scene): SkyShow {
  const geometry = new BufferGeometry(), place = new BufferAttribute(new Float32Array(MOST * EACH * 3), 3), colour = new BufferAttribute(new Float32Array(MOST * EACH * 3), 3)
  geometry.setAttribute('position', place)
  geometry.setAttribute('color', colour)
  const dot = soft([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]), pool = soft([[0, 'rgba(255,255,255,.9)'], [0.4, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']])
  const ink = new PointsMaterial({ map: dot, size: 8, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, toneMapped: false })
  const points = new Points(geometry, ink), lit = new MeshBasicMaterial({ map: pool, depthTest: false, ...LIT_UP }), disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2)
  const ground = new InstancedMesh(disc, lit, MOST), matrix = new Matrix4(), c = new Color(), white = new Color('#fff6df'), pale = new Color('#ffe9b0')
  // The glare in the middle of each as it opens.
  const glares = new BufferGeometry(), glareAt = new BufferAttribute(new Float32Array(MOST * 3), 3), glareInk = new BufferAttribute(new Float32Array(MOST * 3), 3)
  glares.setAttribute('position', glareAt)
  glares.setAttribute('color', glareInk)
  const glare = new PointsMaterial({ map: pool, size: 150, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, toneMapped: false }), hearts = new Points(glares, glare)
  for (const o of [points, ground, hearts]) { o.frustumCulled = false; o.visible = false; scene.add(o) }
  ground.renderOrder = 9001
  hearts.renderOrder = 9002
  points.renderOrder = 9003
  const up: Rocket[] = []
  let count = 0, going = { n: 0, x: 0, z: 0 }, sent = going, opened = going
  return {
    launch(x, z, high) {
      if (up.length >= MOST) return
      const n = count++
      // Not one on the other: each a little beside the place, higher or lower.
      const a = n * 2.4, r = high === undefined ? 5 + ((n * 7) % 9) : 0
      up.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, ink: new Color(INKS[n % INKS.length]!), high: high ?? UP * (0.85 + ((n * 13) % 10) * 0.035), ball: BALL * (0.8 + ((n * 5) % 7) * 0.07), twist: n * 0.7, t: 0 })
      going = { n: going.n + 1, x, z }
    },
    empty: () => up.length === 0,
    sent: () => sent,
    opened: () => opened,
    frame(seconds, half) {
      sent = going
      going = { n: 0, x: 0, z: 0 }
      opened = { n: 0, x: 0, z: 0 }
      const at = place.array as Float32Array, tint = colour.array as Float32Array, wide = Math.min(3.2, Math.max(1, half / 34)), calm = COMFORT.flash < 1
      let n = 0, pools = 0, shine = 0
      // Of more than two open at once each lights the ground the less: ten of them turned the sand and who stood on it white, on the photograph too.
      const share = 0.7 / Math.max(1, up.filter((r) => r.t > RISES && r.t < RISES + OPEN * 0.6).length / 1.3)
      for (let k = up.length - 1; k >= 0; k--) {
        const r = up[k]!, was = r.t
        r.t += seconds * (calm ? 0.6 : 1)
        if (was < RISES && r.t >= RISES) opened = { n: opened.n + 1, x: r.x, z: r.z }
        if (r.t > RISES + OPEN) up.splice(k, 1)
      }
      const put = (x: number, y: number, z: number, of: Color, bright: number): void => { at[n * 3] = x; at[n * 3 + 1] = y; at[n * 3 + 2] = z; tint[n * 3] = of.r * bright; tint[n * 3 + 1] = of.g * bright; tint[n * 3 + 2] = of.b * bright; n++ }
      for (const r of up) {
        const high = r.high * (0.7 + wide * 0.3)
        if (r.t < RISES) {
          for (let i = 0; i < TAIL; i++) { const u = Math.max(0, r.t - i * 0.03) / RISES; put(r.x, high * (1 - (1 - u) * (1 - u)), r.z, pale, 1 - i * 0.105) }
          continue
        }
        const age = r.t - RISES, u = age / OPEN, full = r.ball * wide, s = Math.sin(r.twist), o = Math.cos(r.twist)
        // Whole for near half its time; then it goes out, and some of it before the rest.
        const bright = u < 0.42 ? 1 : (1 - (u - 0.42) / 0.58) ** 1.5
        c.copy(white).lerp(r.ink, Math.min(1, u / 0.16))
        const [cr, cg, cb] = [c.r, c.g, c.b]
        DIRS.forEach(([dx, dy, dz], i) => {
          const heart = i % 4 === 0, reach = full * (heart ? 0.45 : 0.92 + ((i * 7) % 5) * 0.03), on = u < 0.5 || (i * 7 + Math.floor(r.t * 13)) % 3 !== 0 ? bright : bright * 0.2
          for (let q = 0; q < TRAIL; q++) {
            // Where it is, and where it was a moment ago: a streak while it flies.
            const v = Math.max(0, age - q * 0.075) / OPEN, m = reach * (1 - Math.exp(-5 * v)), falls = 13 * v * v * wide
            if (heart) put(r.x + (dx * o - dz * s) * m, high + dy * m - falls, r.z + (dx * s + dz * o) * m, pale, on * (0.62 - q * 0.22))
            else put(r.x + (dx * o - dz * s) * m, high + dy * m - falls, r.z + (dx * s + dz * o) * m, c.setRGB(cr, cg, cb), on * (1 - q * 0.36))
          }
        })
        if (!calm && u < 0.4) { const b = (1 - u / 0.4) ** 2; glareAt.setXYZ(shine, r.x, high, r.z); c.copy(r.ink).lerp(white, 0.4); glareInk.setXYZ(shine++, c.r * b * 0.6, c.g * b * 0.6, c.b * b * 0.6) }
        if (!calm && u < 0.75) { const b = full * 1.7 + 8; ground.setMatrixAt(pools, matrix.makeScale(b, 1, b).setPosition(r.x, 0.8, r.z)); ground.setColorAt(pools++, c.copy(r.ink).multiplyScalar(share * (1 - u / 0.75) ** 1.3)) }
      }
      hearts.visible = shine > 0
      if (shine) { glares.setDrawRange(0, shine); glareAt.needsUpdate = glareInk.needsUpdate = true; glare.size = Math.max(70, Math.min(210, 6600 / half)) }
      points.visible = n > 0
      ground.visible = pools > 0
      ground.count = pools
      // As large on a large screen as on a small one.
      if (n) { geometry.setDrawRange(0, n); place.needsUpdate = colour.needsUpdate = true; ink.size = Math.max(8, Math.min(10.5, 460 / half)) * Math.max(1, innerHeight / 860) }
      if (pools) { ground.instanceMatrix.needsUpdate = true; if (ground.instanceColor) ground.instanceColor.needsUpdate = true }
    },
    dispose() {
      points.removeFromParent()
      ground.removeFromParent()
      hearts.removeFromParent()
      ground.dispose()
      for (const x of [geometry, glares, glare, disc, ink, lit, dot, pool]) x.dispose()
    },
  }
}
