/**
 * Rockets over his pens and rides on the evening of the town's last day (R382): each goes up from the ground where he pointed, opens over it in one
 * colour with a pale heart, hangs, and falls; and for a moment its colour lies on the ground under it. In the scene and not on the page over it, so
 * that the photograph of the evening has them. All of them are one set of points and one of discs.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Points, PointsMaterial, SRGBColorSpace, type Scene } from 'three'
import { COMFORT } from '../../core/view/comfort.ts'

export interface SkyShow {
  /** One goes up from a place on the ground. */
  launch(x: number, z: number): void
  /** `half`: half the view's height in metres, by which they are drawn larger from afar. */
  frame(seconds: number, half: number): void
  /** How many opened in this frame, for the sound, and where the last of them did. */
  opened(): { readonly n: number; readonly x: number; readonly z: number }
  /** None is up. */
  empty(): boolean
  dispose(): void
}

/** At once in the sky, sparks of each, and points of its tail. */
const MOST = 18, SPARKS = 96, TAIL = 6, EACH = SPARKS * 2 + TAIL
/** Seconds up, open, and in all; metres to where it opens, and of its ball close in. */
const RISES = 0.8, OPEN = 2.1, UP = 34, BALL = 19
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
  const points = new Points(geometry, ink), lit = new MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, toneMapped: false, opacity: 0.6 }), disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2)
  const ground = new InstancedMesh(disc, lit, MOST), matrix = new Matrix4(), c = new Color()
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
  let sent = 0, opened = { n: 0, x: 0, z: 0 }
  return {
    launch(x, z) {
      if (up.length >= MOST) return
      const n = sent++
      // Not one on the other: each a little beside the place, higher or lower.
      const a = n * 2.4, r = 5 + ((n * 7) % 9)
      up.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, ink: new Color(INKS[n % INKS.length]!), high: UP * (0.85 + ((n * 13) % 10) * 0.035), ball: BALL * (0.8 + ((n * 5) % 7) * 0.07), twist: n * 0.7, t: 0 })
    },
    empty: () => up.length === 0,
    opened: () => opened,
    frame(seconds, half) {
      opened = { n: 0, x: 0, z: 0 }
      const at = place.array as Float32Array, tint = colour.array as Float32Array, wide = Math.min(2.6, Math.max(1, half / 42)), calm = COMFORT.flash < 1
      let n = 0, pools = 0, shine = 0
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
          for (let i = 0; i < TAIL; i++) { const u = Math.max(0, r.t - i * 0.035) / RISES; put(r.x, high * (1 - (1 - u) * (1 - u)), r.z, c.set('#ffe9b0'), 0.9 - i * 0.16) }
          continue
        }
        const u = (r.t - RISES) / OPEN, ball = r.ball * wide * (1 - Math.exp(-4.2 * u)), falls = 9 * u * u * wide, bright = u < 0.12 ? 1 : (1 - (u - 0.12) / 0.88) ** 1.4
        DIRS.forEach(([dx, dy, dz], i) => {
          const heart = i % 3 === 0, m = ball * (heart ? 0.5 : 1), s = Math.sin(r.twist), o = Math.cos(r.twist)
          // Some twinkle out before the rest.
          const on = u < 0.55 || (i * 7 + Math.floor(r.t * 14)) % 4 !== 0 ? bright : bright * 0.25
          put(r.x + (dx * o - dz * s) * m, high + dy * m - falls, r.z + (dx * s + dz * o) * m, heart ? c.set('#ffe9b0') : r.ink, on * (heart ? 0.6 : 0.95))
          // And where it was a moment ago: a streak from afar.
          if (!heart && u < 0.6) put(r.x + (dx * o - dz * s) * m * 0.86, high + dy * m * 0.86 - falls * 0.7, r.z + (dx * s + dz * o) * m * 0.86, r.ink, on * 0.45)
        })
        if (!calm && u < 0.5) { const b = (1 - u / 0.5) ** 2; glareAt.setXYZ(shine, r.x, high, r.z); c.copy(r.ink).lerp(new Color('#fff3cf'), 0.4); glareInk.setXYZ(shine++, c.r * b * 0.6, c.g * b * 0.6, c.b * b * 0.6) }
        if (!calm && u < 0.7) { ground.setMatrixAt(pools, matrix.makeScale(ball * 2.1 + 8, 1, ball * 2.1 + 8).setPosition(r.x, 0.8, r.z)); ground.setColorAt(pools++, c.copy(r.ink).multiplyScalar(1 - u / 0.7)) }
      }
      hearts.visible = shine > 0
      if (shine) { glares.setDrawRange(0, shine); glareAt.needsUpdate = glareInk.needsUpdate = true; glare.size = Math.max(70, Math.min(190, 6000 / half)) }
      points.visible = n > 0
      ground.visible = pools > 0
      ground.count = pools
      if (n) { geometry.setDrawRange(0, n); place.needsUpdate = colour.needsUpdate = true; ink.size = Math.max(6, Math.min(10, 380 / half)) }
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
