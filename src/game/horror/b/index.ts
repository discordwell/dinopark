/**
 * The second direction of the night's look: what frightens is what you cannot see the whole of. Darkness is the ground of
 * every frame; light falls in one place at a time and shows a wet back, a held head, the end of a tail going out of it.
 */
import * as T from 'three'
import { animalGaze, coatInk, type Coat, type Light } from '../../../assets/looks/brochure/index.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import type { EntityView, FirstPersonView } from '../../../contract/view.ts'
import { EYES } from '../../../core/data/look.ts'
import type { HorrorLook, MakeHorror } from '../look.ts'
import { createBlood } from './blood.ts'
import { BONES, cutBody, type Body, type Build } from './body.ts'
import { createEyes, type EyePair } from './eyes.ts'
import { hide, type HideUniforms } from './hide.ts'
import { heldFor, pose, seedOf, type Held, type Puppet } from './pose.ts'
import { createRain } from './rain.ts'
import { createShade } from './shade.ts'
import { FRILL, GILTJAW, PREY, RAPTOR } from './species.ts'
import { AIR, EYESHINE, airAt, grade, warmTheOne } from './air.ts'

const BUILDS: Readonly<Record<string, Build>> = {
  'animal.velociraptor': RAPTOR,
  'animal.dilophosaurus': FRILL,
  'animal.apex': GILTJAW,
  'animal.gallimimus': PREY,
}
/** Past the fog nothing of a body is drawn (the light's own `far`). */
const SEEN = AIR.outside.fog.far + 3

/** Where the raptor waits on the control room's desk: metres up, toward you, along it, and its body's turn from facing you. */
const PERCH = { height: 0.92, near: 0.1, along: -0.35, turn: 1.15 } as const

interface Drawn {
  readonly body: Body
  readonly mesh: T.SkinnedMesh
  readonly bones: readonly T.Bone[]
  readonly own: HideUniforms
  readonly material: T.ShaderMaterial
}

export const makeB: MakeHorror = ({ camera, root, viewport, still }) => {
  const world = new T.Group()
  world.name = 'horror'
  root.add(world)
  const eyes = createEyes(viewport)
  const rain = createRain()
  const stainHide = hide(0x000000)
  const blood = createBlood(stainHide.material)
  const shade = createShade()
  world.add(eyes.object, rain.object, blood.object, shade.object)

  const cut = new Map<string, Body>()
  const drawn = new WeakMap<AssetInstance, Drawn>()
  const all: Drawn[] = []
  const held = new Map<string, Held>()
  const worn = new Map<string, { material: T.ShaderMaterial; own: HideUniforms }>()
  const wounds = new Map<string, T.Vector4[]>()
  let pairs: EyePair[] = []
  let view: FirstPersonView | null = null
  let now = 0
  let looking: ReadonlySet<string> = new Set()
  let struck: ReadonlySet<string> = new Set()
  const met = new Set<string>()
  const dripped = new Map<string, T.Vector3>()
  const ahead = new T.Vector3()
  const p = new T.Vector3()
  const inverse = new T.Matrix4()
  /** Where the body is drawn: the day's place for it, turned the way it goes. */
  const frame = new T.Object3D()
  const desk = still.find((e) => e.asset === 'bunker.console')
  const im = new T.Matrix4()

  const bodyOf = (instance: AssetInstance, asset: string): Drawn => {
    let d = drawn.get(instance)
    if (d) return d
    let body = cut.get(asset)
    if (!body) cut.set(asset, (body = cutBody(BUILDS[asset]!)))
    const { material, own } = hide(body.build.mark.ink)
    const bones = Array.from({ length: BONES }, () => new T.Bone())
    const mesh = new T.SkinnedMesh(body.geometry, material)
    // Each bone's matrix is the whole of its way from the cut to the frame, in the animal's own space (pose.ts).
    mesh.bindMode = T.DetachedBindMode
    mesh.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4())
    mesh.matrixAutoUpdate = false
    mesh.frustumCulled = false
    mesh.visible = false
    world.add(mesh)
    drawn.set(instance, (d = { body, mesh, bones, own, material }))
    all.push(d)
    return d
  }

  /** The day's rig as it stands posed, in its root's own frame. */
  const puppetOf = (instance: AssetInstance, asset: string, build: Build): Puppet => {
    const r = instance.root
    r.updateMatrixWorld(true)
    inverse.copy(r.matrixWorld).invert()
    const skull = (r.getObjectByName('skull') ?? r.getObjectByName('head'))!
    const bird = skull.name === 'head'
    const trunk = bird ? skull.parent!.parent! : skull.parent!
    const local = (o: T.Object3D, x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(inverse)
    const turn = (o: T.Object3D) => {
      const q = new T.Quaternion()
      const own = im.multiplyMatrices(inverse, o.matrixWorld)
      own.decompose(new T.Vector3(), q, new T.Vector3())
      return q
    }
    let mid: T.Vector3
    if (bird) mid = local(skull, 0, 0.02, 0.1)
    else {
      const gaze = animalGaze(asset as keyof typeof EYES.assets, r)
      mid = gaze.left.clone().add(gaze.right).multiplyScalar(0.5).applyMatrix4(inverse)
    }
    const jaw = r.getObjectByName('mandible') ?? (bird ? null : skull.children.find((c) => (c as T.Mesh).isMesh))
    const legs: T.InstancedMesh[] = []
    r.traverse((o) => void ((o as T.InstancedMesh).isInstancedMesh && legs.push(o as T.InstancedMesh)))
    const last = legs[2]
    const feet = [1, 0].map((i) => {
      if (!last) return new T.Vector3((i ? 1 : -1) * build.hipX, 0, 0)
      last.getMatrixAt(i, im)
      const drop = asset === 'animal.apex' ? 0.62 : bird ? 0.6 : 0.16
      return new T.Vector3(0, -drop, drop * 0.7).applyMatrix4(im).applyMatrix4(last.matrixWorld).applyMatrix4(inverse)
    })
    // The kit's sides run right to left (-1, 1).
    if (feet[0]!.x < feet[1]!.x) feet.reverse()
    return { hip: asset === 'animal.apex' ? local(trunk, 0, 3.26, 0) : local(trunk, 0, 0, 0), trunk: turn(trunk), eyes: mid, skull: turn(skull), gape: jaw?.rotation.x ?? 0, feet: [feet[0]!, feet[1]!] }
  }

  /** The coat the player gave it by day, as a lamp shows it at night; none, its kind's own mark. */
  const dye = (key: string): number | null => {
    const name = view?.coats?.[key]
    return name !== undefined && Object.hasOwn(coatInk, name) ? parseInt(coatInk[name as Coat].slice(1), 16) : null
  }
  const wearNight = (e: EntityView, instance: AssetInstance): void => {
    const ink = dye(e.key)
    const name = String(ink)
    let w = worn.get(name)
    if (!w) {
      worn.set(name, (w = hide(ink ?? 0, true)))
      w.own.markInk.value.multiplyScalar(0.6)
      w.own.dyed.value = ink === null ? 0 : 1
    }
    instance.root.traverse((o) => {
      const mesh = o as T.Mesh
      if (mesh.isMesh && mesh.geometry.getAttribute('paint')) mesh.material = w!.material
    })
  }

  /** A round's place on the hide, from where you stood when it met it. */
  const wound = (e: EntityView, instance: AssetInstance, d: Drawn): void => {
    const list = wounds.get(e.key) ?? []
    wounds.set(e.key, list)
    const { build } = d.body
    const k = build.hip / 0.88
    const seed = seedOf(`${e.key}${list.length}`)
    const to = p.copy(camera.position).applyMatrix4(inverse.copy(instance.root.matrixWorld).invert())
    const flank = Math.abs(to.x) > 0.45 * Math.abs(to.z)
    const side = Math.sign(to.x) || 1
    const z = flank ? (0.12 + 0.44 * seed) * k : to.z > 0 ? 0.62 * k : -0.24 * k
    const at = new T.Vector4(side * (flank ? 0.14 : 0.06) * k, (-0.1 + 0.16 * seed) * k, z, (0.075 + 0.02 * seed) * k)
    if (list.length < 3) list.push(at)
    else list[2] = at
    const h = held.get(e.key)
    if (h) h.hit = { at: now, side, far: to.length() }
    const from = new T.Vector3(at.x, at.y + build.hip, at.z).applyMatrix4(instance.root.matrixWorld)
    const away = from.clone().sub(camera.position).setY(0).normalize()
    blood.burst(from, away, instance.root.position.y, seed, now)
  }

  const look: HorrorLook = {
    entities: (list) => list.filter((e) => e.asset !== 'fx.blood'),
    begin(v, seconds) {
      view = v
      now = seconds
      looking = new Set(v.glints.map((g) => g.key))
      struck = new Set(v.struck ?? [])
      for (const key of met) if (!struck.has(key)) met.delete(key)
      pairs = []
      shade.clear()
      for (const d of all) d.mesh.visible = false
      camera.getWorldDirection(ahead)
    },
    animal(e, instance) {
      const r = instance.root
      const build = BUILDS[e.asset]
      if (!build) return void wearNight(e, instance)
      const d = bodyOf(instance, e.asset)
      let h = held.get(e.key)
      if (!h) held.set(e.key, (h = heldFor(e.key)))
      r.visible = true
      const puppet = puppetOf(instance, e.asset, build)
      r.visible = false
      stand(e, r, h)
      if (struck.has(e.key) && !met.has(e.key)) {
        met.add(e.key)
        wound(e, instance, d)
      }
      const looks = looking.has(e.key) || e.key === 'opening:raptor'
      pose(d.body, d.bones, h, e, puppet, frame, camera.position, looks, now)
      d.mesh.matrix.copy(frame.matrixWorld)
      d.mesh.matrixWorld.copy(frame.matrixWorld)
      const ink = dye(e.key)
      if (ink === null) d.own.markInk.value.setHex(build.mark.ink, T.LinearSRGBColorSpace)
      else d.own.markInk.value.setHex(ink, T.LinearSRGBColorSpace).multiplyScalar(0.62)
      const metres = r.position.distanceTo(camera.position)
      d.mesh.visible = metres < SEEN + 2 * build.hip
      if (d.mesh.visible) shade.under(frame.position, h.heading, build.hip * r.scale.y)
      const marks = wounds.get(e.key)
      for (let i = 0; i < 3; i++) {
        const w = d.own.wounds.value[i]!
        const m = marks?.[i]
        if (!m) w.set(0, 0, 0, 0)
        else w.copy(m)
      }
      if (e.clip === null && marks) wounds.delete(e.key)
      // A hurt one leaves a drop where it goes.
      if (marks && marks.length > 0 && e.clip !== 'death' && metres < SEEN) {
        const was = dripped.get(e.key)
        if (!was || was.distanceTo(r.position) > 0.9) {
          dripped.set(e.key, r.position.clone())
          const m = marks[marks.length - 1]!
          blood.drip(new T.Vector3(m.x, build.hip * 0.7, m.z).applyMatrix4(r.matrixWorld), r.position.y, seedOf(`${e.key}${Math.round(r.position.x * 7)}`), now)
        }
      }
      if (e.clip !== 'death' && e.clip !== 'sleep' && e.clip !== 'dartFall') shine(d, h, frame, metres)
    },
    struck: () => true,
    gazes: () => [],
    lamps(lights, at) {
      return airAt(at).lamps(lights as readonly Light[], camera.position)
    },
    light: (base, at) => ({ ...base, ...airAt(at).light }),
    frame({ interior }) {
      warmTheOne()
      eyes.set(pairs)
      rain.object.visible = view?.rain === true && !interior
      blood.frame(now)
    },
    grade,
    dispose() {
      world.removeFromParent()
      eyes.dispose()
      rain.dispose()
      blood.dispose()
      shade.dispose()
      stainHide.material.dispose()
      for (const d of all) {
        d.material.dispose()
        d.mesh.skeleton.dispose()
      }
      for (const b of cut.values()) b.geometry.dispose()
      for (const w of worn.values()) w.material.dispose()
    },
  }

  /**
   * Its place and the way its body lies. What walks across your front goes the way it goes, its head turned on you; it does
   * not slide sideways facing you. The raptor held off in the control room waits up on the desk, against the screens.
   */
  function stand(e: EntityView, r: T.Object3D, h: Held): void {
    const dt = h.last < 0 ? 0 : Math.max(0, now - h.last)
    const speed = Math.hypot(h.velocity.x, h.velocity.z) / (r.scale.y || 1)
    let want = r.rotation.y
    if (speed > 0.9 && h.follow === 0 && e.clip !== 'leap' && e.clip !== 'attack') {
      const way = Math.atan2(h.velocity.x, h.velocity.z)
      const off = Math.atan2(Math.sin(way - want), Math.cos(way - want))
      // One that backs off from you keeps its front to you.
      if (Math.abs(off) < 2.2) want += off * Math.min(1, (speed - 0.9) / 0.8)
    }
    if (Number.isNaN(h.heading) || h.last < 0 || dt > 0.6) h.heading = want
    else {
      const off = Math.atan2(Math.sin(want - h.heading), Math.cos(want - h.heading))
      h.heading += off * (1 - Math.exp(-dt * (h.follow > 0 ? 24 : 7)))
    }
    frame.position.copy(r.position)
    frame.rotation.set(r.rotation.x, h.heading, r.rotation.z, 'YXZ')
    frame.scale.copy(r.scale)
    if (e.key === 'opening:raptor' && desk) {
      const waits = view?.opening?.beat === 'dome' && e.clip !== 'run'
      h.perch = Math.min(1, Math.max(0, h.perch + (waits ? (h.last < 0 ? 1 : dt / 0.2) : -dt / 0.28)))
      const k = h.perch * h.perch * (3 - 2 * h.perch)
      const [s, c] = [Math.sin(desk.facing), Math.cos(desk.facing)]
      const up = p.set(desk.at.x + s * PERCH.near + c * PERCH.along, desk.at.y + PERCH.height, desk.at.z + c * PERCH.near - s * PERCH.along)
      // It lies along the desk, its side to you; only its head has turned.
      frame.rotation.y = h.heading + Math.atan2(Math.sin(desk.facing + PERCH.turn - h.heading), Math.cos(desk.facing + PERCH.turn - h.heading)) * k
      if (e.clip === 'leap') up.y = Math.max(up.y, r.position.y)
      frame.position.lerp(up, k)
    }
    frame.updateMatrixWorld(true)
  }

  /** Its eyes, if they are on you and your light is on them. */
  function shine(d: Drawn, h: Held, r: T.Object3D, metres: number): void {
    if (metres > EYESHINE.metres) return
    const { build, bind } = d.body
    const head = d.bones[8]!.matrixWorld
    const at = (side: number) => new T.Vector3(side * (build.eye[0] + build.eye[3] * 0.4), bind[8]!.y + build.eye[1], bind[8]!.z + build.eye[2]).applyMatrix4(head).applyMatrix4(r.matrixWorld)
    const left = at(1)
    const right = at(-1)
    const toYou = p.copy(camera.position).sub(left).normalize()
    const front = new T.Vector3(0, 0, 1).transformDirection(head).transformDirection(r.matrixWorld)
    const facing = front.dot(toYou)
    if (facing < 0.35) return
    const blink = (now / (5.5 + 5 * h.seed) + h.seed * 9) % 1
    if (blink < 0.13 / (5.5 + 5 * h.seed)) return
    const beam = Math.max(0, -toYou.dot(ahead))
    const spread = Math.exp(-(1 - beam) * EYESHINE.spread)
    const light = EYESHINE.least + (1 - EYESHINE.least) * spread
    const far = 1 - 0.72 * Math.min(1, Math.max(0, (metres - 8) / (EYESHINE.metres - 8)))
    pairs.push({ left, right, light: light * far * Math.min(1, (facing - 0.35) / 0.3), ink: build === GILTJAW ? EYESHINE.big : EYESHINE.ink, size: build.eye[3] * 1.6 })
  }
  return look
}
