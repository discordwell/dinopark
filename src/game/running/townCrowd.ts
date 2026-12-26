/**
 * The town by the way of its last day (R382), some two thousand people three deep: each of the plan's own guests held still in two poses, hands down
 * and hands up, and every one of a pose and an outfit drawn in one call. They turn to whoever goes by, and as it comes near hands go up and they
 * hop. One in three holds a small light once it is dark. They are the picture's alone and pay nothing; they cast no shadow (a pass of its own
 * for so many would cost more than all the rest of the page).
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, InstancedMesh, Points, PointsMaterial, Mesh, SRGBColorSpace, type Material, type Object3D, type Scene } from 'three'
import { guestOutfits } from '../../assets/looks/brochure/index.ts'
import { pressed, solid } from '../../assets/looks/brochure/garden/bake.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'

export interface Townsman { readonly x: number; readonly z: number }
/** Whoever goes by: where, and from how near people see it. */
export interface Passing { readonly x: number; readonly z: number; readonly near: number }
export interface TownNow {
  readonly people: readonly Townsman[]
  /** The share of them that is there, 0 to 1: whoever stands nearest came first. */
  readonly there: number
  readonly passing: readonly Passing[]
  /** How many times life size they are drawn, and how much their lights show. */
  readonly size: number
  readonly lit: number
  /** They all wave: one of the animals called, or it is the end. */
  readonly all: boolean
}
export interface TownCrowd {
  /** `null`: nobody is there. */
  frame(now: TownNow | null, seconds: number): void
  dispose(): void
}

const KEY = 'person.guest'
/** One of the plan's guests in a pose, all of it one piece: their skins are an ink of the copy in the plan's own crowd, and here in the paint. */
function stood(outfit: number, clip: 'idle' | 'wave', t: number): { readonly geometry: BufferGeometry; readonly material: Material } {
  const one = getAsset(KEY, assetSpec(KEY).size, outfit), out: ReturnType<typeof pressed> = { position: [], normal: [], paint: [], uv: [] }
  one.setPose(clip, t)
  one.root.updateMatrixWorld(true)
  let material: Material | null = null
  const parts: Mesh[] = []
  one.root.traverseVisible((o: Object3D) => { if (o instanceof Mesh) parts.push(o) })
  for (const part of parts) {
    const children = [...part.children]
    part.children.length = 0
    const p = pressed(part), skin = part.userData.skin as number | undefined
    part.children.push(...children)
    if (skin !== undefined) for (let i = 0; i < p.paint.length; i += 4) if (p.paint[i + 3] === 13) { p.paint[i] = (skin >> 16) / 255; p.paint[i + 1] = ((skin >> 8) & 255) / 255; p.paint[i + 2] = (skin & 255) / 255; p.paint[i + 3] = 0 }
    material ??= part.material as Material
    for (const k of ['position', 'normal', 'paint', 'uv'] as const) for (const v of p[k]) out[k].push(v)
  }
  const geometry = solid(out)
  one.dispose()
  return { geometry, material: material! }
}

/** Numbers of its own for each of them, 0 to 1. */
const own = (i: number, k: number): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }

export function createTownCrowd(scene: Scene): TownCrowd {
  let made: { readonly down: InstancedMesh[]; readonly up: InstancedMesh[]; readonly room: number } | null = null
  let time = 0
  const glow = document.createElement('canvas')
  glow.width = glow.height = 32
  const g = glow.getContext('2d')
  if (g) {
    const fade = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    fade.addColorStop(0, 'rgba(255,240,190,1)'); fade.addColorStop(0.28, 'rgba(255,196,96,.85)'); fade.addColorStop(1, 'rgba(255,150,40,0)')
    g.fillStyle = fade
    g.fillRect(0, 0, 32, 32)
  }
  const map = new CanvasTexture(glow)
  map.colorSpace = SRGBColorSpace
  const light = new PointsMaterial({ map, size: 9, sizeAttenuation: false, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, opacity: 0 })
  const lights = new Points(new BufferGeometry(), light)
  lights.frustumCulled = false
  lights.renderOrder = 9002
  lights.visible = false
  scene.add(lights)

  const away = (): void => {
    if (!made) return
    for (const m of [...made.down, ...made.up]) { m.removeFromParent(); m.geometry.dispose(); m.dispose() }
    made = null
  }
  const make = (n: number): NonNullable<typeof made> => {
    const room = Math.ceil(n / guestOutfits) + 1
    const of = (clip: 'idle' | 'wave', t: number): InstancedMesh[] => Array.from({ length: guestOutfits }, (_, v) => {
      const { geometry, material } = stood(v, clip, t), mesh = new InstancedMesh(geometry, material, room)
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    })
    lights.geometry.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
    return { down: of('idle', 0.2), up: of('wave', 0.35), room }
  }

  return {
    frame(now, seconds) {
      if (!now || now.there <= 0) { away(); lights.visible = false; return }
      time += seconds
      const { people, passing, size } = now, n = people.length
      if (!made || made.room < Math.ceil(n / guestOutfits) + 1) { away(); made = make(n) }
      const { down, up } = made, seat = lights.geometry.getAttribute('position') as BufferAttribute, at = seat.array as Float32Array
      const nDown = new Array<number>(guestOutfits).fill(0), nUp = new Array<number>(guestOutfits).fill(0)
      let nLights = 0
      for (let i = 0; i < n; i++) {
        // Whoever comes is there in a moment, one after another.
        const grown = Math.min(1, (now.there * 1.08 - own(i, 1)) * 14)
        if (grown <= 0) continue
        const p = people[i]!
        let near = Infinity, dx = 0, dz = 1, sees = 1
        for (const a of passing) { const x = a.x - p.x, z = a.z - p.z, d = Math.sqrt(x * x + z * z); if (d < near) { near = d; dx = x; dz = z; sees = a.near } }
        const l = Math.sqrt(dx * dx + dz * dz) || 1, glad = near < sees ? 1 - near / sees : 0, hands = glad > 0.12 ? own(i, 2) < 0.35 + glad * 0.75 : own(i, 2) < 0.06 || (now.all && (own(i, 3) + time * 0.35) % 1 < 0.6)
        const y = glad > 0.25 ? Math.abs(Math.sin(time * (5 + own(i, 4) * 3) + i)) * 0.55 * glad * size : 0
        const s = size * grown * (own(i, 5) < 0.14 ? 0.72 : 0.94 + own(i, 6) * 0.14), sin = (dx / l) * s, cos = (dz / l) * s
        const v = i % guestOutfits, mesh = (hands ? up : down)[v]!, k = hands ? nUp[v]!++ : nDown[v]!++, e = mesh.instanceMatrix.array as Float32Array, o = k * 16
        e[o] = cos; e[o + 1] = 0; e[o + 2] = -sin; e[o + 3] = 0
        e[o + 4] = 0; e[o + 5] = s; e[o + 6] = 0; e[o + 7] = 0
        e[o + 8] = sin; e[o + 9] = 0; e[o + 10] = cos; e[o + 11] = 0
        e[o + 12] = p.x; e[o + 13] = y; e[o + 14] = p.z; e[o + 15] = 1
        if (i % 3 === 0) { at[nLights * 3] = p.x; at[nLights * 3 + 1] = y + (hands ? 2.3 : 1.5) * s; at[nLights * 3 + 2] = p.z; nLights++ }
      }
      for (const [meshes, counts] of [[down, nDown], [up, nUp]] as const) meshes.forEach((m, v) => { m.count = counts[v]!; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true })
      lights.visible = now.lit > 0.02 && nLights > 0
      light.opacity = now.lit
      lights.geometry.setDrawRange(0, nLights)
      seat.needsUpdate = true
    },
    dispose() {
      away()
      lights.removeFromParent()
      lights.geometry.dispose()
      light.dispose()
      map.dispose()
    },
  }
}
