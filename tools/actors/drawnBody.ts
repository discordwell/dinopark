// The night's animals as its screen draws them, without a screen: the same view, entity layer, actors and look (src/game/fp/fpScreen.ts), and
// where each one's skin is in the world. For asking of a drawn animal what the rules say of it (true-shot.ts).
import * as T from 'three'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { createActors } from '../../src/game/fp/actors.ts'
import { makeHorror } from '../../src/game/horror/index.ts'
import { createEntityLayer } from '../../src/game/render/entities.ts'

/** Corners in the world, three numbers each, three corners a triangle. */
export type Skin = Float64Array

export interface DrawnNight {
  /** Draws one frame of `act` with `key` its only animal, the screen's clock at `seconds`; frames follow one another as on the screen. Returns its view. */
  frame(act: BreachAct, key: string | ((e: EntityView) => boolean), seconds: number, happened?: readonly GameEvent[]): FirstPersonView
  /** The same of a view that is made already: his last two seconds are (src/core/view/takenView.ts). */
  show(view: FirstPersonView, key: string | ((e: EntityView) => boolean), seconds: number): void
  /** What the last frame drew, and where it was seen from. */
  readonly root: T.Object3D
  readonly camera: T.PerspectiveCamera
  /** R423: where the last frame has the dark places of the rounds that went into it, in the world. */
  marks(): readonly T.Vector3[]
  /** The skin of what the last frame drew, null where it drew nothing of it. */
  skin(): Skin | null
  /** Each of those the last frame drew, by its key: where it stands and its skin. */
  bodies(): readonly { readonly key: string; readonly root: T.Object3D; readonly parts: readonly { readonly leg: boolean; readonly corners: Skin }[] }[]
  /** The skin of each the last frame drew that has one of its own, by its key. */
  skins(): readonly { readonly key: string; readonly asset: string; readonly mesh: T.SkinnedMesh }[]
  /** The same a part at a time, its legs told from the rest. `of`: of what hangs on that alone. */
  parts(of?: T.Object3D): readonly { readonly leg: boolean; readonly corners: Skin }[]
  dispose(): void
}

export function drawnNight(first: BreachAct): DrawnNight {
  const scenery = breachScenery(first.level, first.park, first.risk)
  const camera = new T.PerspectiveCamera(52, 1.6, 0.09, 60)
  const [root, moving] = [new T.Group(), new T.Group()]
  root.add(moving)
  const horror = makeHorror({ camera, root, viewport: new T.Vector2(320, 200), still: [], scenery: scenery.land === undefined ? {} : { land: scenery.land } })
  const own = new Set<T.Object3D>()
  root.traverse((o) => void own.add(o))
  const land = scenery.land === undefined ? undefined : groundOf(scenery.land)
  const actors = createActors(scenery.animals, horror, land === undefined ? undefined : (x, z) => surfaceAt(land, x, z))
  const layer = createEntityLayer(moving, { look: 'breach', placed: (e, instance, ...more) => { stands.set(e.key, instance.root); assets.set(e.key, e.asset); actors.placed(e, instance, ...more) } })
  const stands = new Map<string, T.Object3D>(), assets = new Map<string, string>()
  let last = NaN
  return {
    marks() {
      const out: T.Vector3[] = [], p = new T.Vector3()
      root.traverseVisible((o) => {
        // On a skull it is a bead of its own.
        if (o.name === 'mark') out.push(o.getWorldPosition(new T.Vector3()))
        const mesh = o as T.SkinnedMesh, wounds = mesh.isSkinnedMesh ? ((mesh.material as T.ShaderMaterial).uniforms?.wounds?.value as readonly T.Vector4[] | undefined) : undefined
        for (const w of wounds ?? []) {
          if (w.w <= 0) continue
          // On the hide it is told by its place on the skin as it was cut: on the face of it that is nearest, and that place of the face as it stands now.
          const { position } = mesh.geometry.attributes as { position: T.BufferAttribute }, index = mesh.geometry.index!, at = new T.Vector3(w.x, w.y, w.z), face = new T.Triangle(), shares = new T.Vector3()
          let [near, least]: [readonly number[], number] = [[0, 0, 0], Infinity]
          for (let i = 0; i < index.count; i += 3) {
            const of = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
            face.setFromAttributeAndIndices(position, of[0]!, of[1]!, of[2]!).closestPointToPoint(at, p)
            const d = p.distanceToSquared(at)
            if (d < least && face.getBarycoord(p, shares) !== null) [near, least] = [[...of, ...shares.toArray()], d]
          }
          const now = new T.Vector3()
          for (const k of [0, 1, 2]) now.addScaledVector(mesh.applyBoneTransform(near[k]!, p.fromBufferAttribute(position, near[k]!)).applyMatrix4(mesh.matrixWorld), near[k + 3]!)
          out.push(now)
        }
      })
      return out
    },
    frame(act, key, seconds, happened = []) {
      const view = breachView(act, happened)
      this.show(view, key, seconds)
      return view
    },
    root: moving.parent!,
    camera,
    show(view, key, seconds) {
      const { at, yaw, pitch } = view.camera
      camera.position.set(at.x, at.y, at.z)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      camera.updateMatrixWorld(true)
      actors.begin(view, seconds)
      stands.clear()
      layer.sync(view.entities.filter((e) => (typeof key === 'string' ? e.key === key : key(e))), Number.isNaN(last) ? 0 : seconds - last)
      last = seconds
      root.updateMatrixWorld(true)
    },
    skin() {
      const all = this.parts()
      const out = new Float64Array(all.reduce((n, p) => n + p.corners.length, 0))
      let k = 0
      for (const { corners } of all) {
        out.set(corners, k)
        k += corners.length
      }
      return out.length === 0 ? null : out
    },
    // The night's own beasts are hung in a group of their own, each told by whose it is (src/game/horror/index.ts); the rest are where the day has them.
    bodies() {
      const loose = new Map<unknown, T.Object3D[]>()
      root.traverseVisible((o) => { if (o.userData.of !== undefined) loose.set(o.userData.of, [...(loose.get(o.userData.of) ?? []), o]) })
      return [...stands].map(([key, o]) => ({ key, root: o, parts: (loose.get(o) ?? [o]).filter((q) => q.parent !== null).flatMap((q) => this.parts(q)) })).filter((b) => b.parts.length > 0)
    },
    skins() {
      const out: { key: string; asset: string; mesh: T.SkinnedMesh }[] = [], of = new Map([...stands].map(([key, o]) => [o, key]))
      root.traverseVisible((o) => { const key = of.get(o.userData.of as T.Object3D); if ((o as T.SkinnedMesh).isSkinnedMesh && key !== undefined) out.push({ key, asset: assets.get(key)!, mesh: o as T.SkinnedMesh }) })
      return out
    },
    parts(of = root) {
      const out: { leg: boolean; corners: Skin }[] = []
      const p = new T.Vector3()
      const im = new T.Matrix4()
      of.traverseVisible((o) => {
        const mesh = o as T.Mesh
        if (!mesh.isMesh || own.has(o)) return
        const { position, skinIndex } = mesh.geometry.attributes
        if (position === undefined) return
        const index = mesh.geometry.index
        const skinned = (mesh as T.SkinnedMesh).isSkinnedMesh ? (mesh as T.SkinnedMesh) : null
        // The day's legs are drawn by instances; in a skin of its own the last twelve bones are a large one's legs, those from the ninth a hunter's.
        const many = (mesh as T.InstancedMesh).isInstancedMesh ? (mesh as T.InstancedMesh) : null
        const bones = skinned?.skeleton.bones.length ?? 0
        const first = bones === 21 ? 9 : bones - 12
        const corners = Array.from({ length: position.count }, (_, i) => {
          p.fromBufferAttribute(position, i)
          if (skinned) skinned.applyBoneTransform(i, p)
          return p.clone()
        })
        const [body, legs]: [number[], number[]] = [[], []]
        for (let k = 0; k < (many ? many.count : 1); k++) {
          if (many) many.getMatrixAt(k, im)
          else im.identity()
          im.premultiply(mesh.matrixWorld)
          const world = corners.map((c) => p.copy(c).applyMatrix4(im).toArray())
          for (let i = 0; i < (index ? index.count : position.count); i += 3) {
            const three = [0, 1, 2].map((j) => (index ? index.getX(i + j) : i + j))
            const leg = many !== null || (skinned !== null && skinIndex !== undefined && skinIndex.getX(three[0]!) >= first)
            for (const c of three) (leg ? legs : body).push(...world[c]!)
          }
        }
        for (const [leg, of] of [[false, body], [true, legs]] as const) if (of.length > 0) out.push({ leg, corners: Float64Array.from(of) })
      })
      return out
    },
    dispose() {
      layer.dispose()
      horror.dispose()
    },
  }
}

/** The body's outline as an eye sees it, on a grid of `cell` metres where its middle is, `margin` metres wider than it all round. */
export interface Outline {
  readonly wide: number
  readonly high: number
  readonly drawn: Uint8Array
  /** Metres from the eye to the nearest skin in each drawn cell, along the look. */
  readonly deep: Float32Array
  /** Metres from the eye to the plane the grid's metres are measured on. */
  readonly metres: number
  /** The direction a cell's middle lies in from the eye, not of length 1. */
  way(i: number, j: number): { readonly x: number; readonly y: number; readonly z: number }
}

export function outlineOf(skin: Skin, eye: { readonly x: number; readonly y: number; readonly z: number }, cell: number, margin: number): Outline {
  const middle = new T.Vector3()
  for (let i = 0; i < skin.length; i += 3) middle.add(new T.Vector3(skin[i], skin[i + 1], skin[i + 2]))
  middle.multiplyScalar(3 / skin.length).sub(new T.Vector3(eye.x, eye.y, eye.z))
  const metres = middle.length()
  const ahead = middle.clone().multiplyScalar(1 / metres)
  const right = new T.Vector3().crossVectors(ahead, new T.Vector3(0, 1, 0)).normalize()
  const up = new T.Vector3().crossVectors(right, ahead)
  // Each corner on the plane through its middle, square to the look; what lies behind the eye is left out.
  const flat = new Float64Array((skin.length / 3) * 2)
  const depth = new Float64Array(skin.length / 3)
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  const p = new T.Vector3()
  for (let i = 0, k = 0; i < skin.length; i += 3, k += 2) {
    p.set(skin[i]! - eye.x, skin[i + 1]! - eye.y, skin[i + 2]! - eye.z)
    const deep = (depth[i / 3] = p.dot(ahead))
    if (deep < 0.15) {
      flat[k] = NaN
      continue
    }
    const [x, y] = [(p.dot(right) * metres) / deep, (p.dot(up) * metres) / deep]
    flat[k] = x
    flat[k + 1] = y
    ;[x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)]
  }
  // No wider than an eye sees: what of it stands beside the eye would else be laid out over a field.
  const most = 1.4 * metres
  ;[x0, x1, y0, y1] = [Math.max(-most, x0 - margin), Math.min(most, x1 + margin), Math.max(-most, y0 - margin), Math.min(most, y1 + margin)]
  const [wide, high] = [Math.ceil((x1 - x0) / cell), Math.ceil((y1 - y0) / cell)]
  const drawn = new Uint8Array(wide * high)
  const near = new Float32Array(wide * high).fill(Infinity)
  for (let k = 0; k < flat.length; k += 6) {
    const [ax, ay, bx, by, cx, cy] = [flat[k]!, flat[k + 1]!, flat[k + 2]!, flat[k + 3]!, flat[k + 4]!, flat[k + 5]!]
    if (Number.isNaN(ax + bx + cx)) continue
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (Math.abs(area) < 1e-12) continue
    const [i0, i1] = [Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / cell)), Math.min(wide - 1, Math.floor((Math.max(ax, bx, cx) - x0) / cell))]
    const [j0, j1] = [Math.max(0, Math.floor((Math.min(ay, by, cy) - y0) / cell)), Math.min(high - 1, Math.floor((Math.max(ay, by, cy) - y0) / cell))]
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const [x, y] = [x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell]
        const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area
        const v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area
        if (u < 0 || v < 0 || u + v > 1) continue
        const at = j * wide + i
        drawn[at] = 1
        near[at] = Math.min(near[at]!, u * depth[k / 2]! + v * depth[k / 2 + 1]! + (1 - u - v) * depth[k / 2 + 2]!)
      }
  }
  return {
    wide, high, drawn, deep: near, metres,
    way(i, j) {
      const [x, y] = [x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell]
      return { x: ahead.x * metres + right.x * x + up.x * y, y: ahead.y * metres + right.y * x + up.y * y, z: ahead.z * metres + right.z * x + up.z * y }
    },
  }
}
