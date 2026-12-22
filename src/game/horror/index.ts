/**
 * The night's look behind `&look=horror` (R242 to R244; docs/design/round-12/night-look.md): two directions were made whole
 * and side by side, and this is the better of the two moment by moment. What frightens is an animal you cannot see the whole
 * of, that is in no hurry, and that is looking at you.
 *
 * - The air (storm.ts, rain.ts, bunting.ts): cold fog that gives a shape at 15 m and nothing at 25, one warm lamp near you,
 *   rain seen where a light falls, the day's banners as wet cloth.
 * - The hunters (body.ts, species.ts, skull.ts, hide.ts, pose.ts): new bodies, low and level, over the day's rigs.
 * - The large one (bull.ts) on its day's legs; every other animal in its day's shape and a wet dark hide (wetSkin.ts).
 * - What a round does (pose.ts, hide.ts, blood.ts); what eyes give back of your light (eyes.ts).
 */
import * as T from 'three'
import { animalGaze, coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { EYES } from '../../core/data/look.ts'
import { CHOMP } from '../../core/data/opening.ts'
import { createBlood } from './blood.ts'
import { BONE, BONES, cutBody, type Body, type Build } from './body.ts'
import { bull, seized } from './bull.ts'
import { createEyes, type EyePair } from './eyes.ts'
import { hide, type HideUniforms } from './hide.ts'
import type { HorrorLook, MakeHorror } from './look.ts'
import { heldFor, pose, seedOf, type Held, type Puppet } from './pose.ts'
import { jaws } from './skull.ts'
import { FRILL, RAPTOR } from './species.ts'
import { storm } from './storm.ts'
import { wetSkin } from './wetSkin.ts'

const BUILDS: Readonly<Record<string, Build>> = { 'animal.velociraptor': RAPTOR, 'animal.dilophosaurus': FRILL }
/** Past the fog (storm.ts, `far`) nothing of a body is drawn but what is nearer than its middle. */
const FOG_METRES = 26
/** The clips a scene stages against somebody, whose reach is the day's animal's. */
const TOUCHING = /^(save|struggle|seize)/
/** Where the raptor waits on the control room's desk: metres up, toward you, along it, and its body's turn from facing you. */
const PERCH = { height: 0.92, near: 0.1, along: -0.35, turn: 1.15 } as const
/** Eyes: seen to this many metres; how narrow the light you carry must be on them; what they show at its edge. */
const EYESHINE = { metres: 34, fromMetres: 2.6, spread: 24, least: 0.1, ink: new T.Color(0.68, 0.66, 0.36) } as const

interface Hunter {
  readonly asset: string
  /** The day's feet, both, to be read where they stand. */
  readonly foot: T.InstancedMesh | undefined
  readonly body: Body
  readonly mesh: T.SkinnedMesh
  readonly bones: readonly T.Bone[]
  readonly own: HideUniforms
  readonly material: T.ShaderMaterial
  readonly head: T.Mesh
  readonly jaw: T.Mesh
}

export const makeHorror: MakeHorror = (stage) => {
  const { camera, root, viewport, still } = stage
  const world = new T.Group()
  world.name = 'horror'
  root.add(world)
  const weather = storm(stage)
  const press = { night: true, stock: wetSkin() }
  const eyes = createEyes(viewport)
  const stainHide = hide(0x000000)
  const blood = createBlood(stainHide.material)
  world.add(eyes.object, blood.object)

  const cut = new Map<string, Body>()
  const hunters = new WeakMap<AssetInstance, Hunter>()
  const all: Hunter[] = []
  const bulls = new WeakMap<AssetInstance, ReturnType<typeof bull>>()
  const held = new Map<string, Held>()
  const wounds = new Map<string, T.Vector4[]>()
  /** When a round last met each animal, on the screen's clock. */
  const hitAt = new Map<string, number>()
  const met = new Set<string>()
  const dripped = new Map<string, T.Vector3>()
  let pairs: EyePair[] = []
  let view: FirstPersonView | null = null
  let now = 0
  let looking: ReadonlySet<string> = new Set()
  let struck: ReadonlySet<string> = new Set()

  const ahead = new T.Vector3()
  const p = new T.Vector3()
  const inverse = new T.Matrix4()
  const im = new T.Matrix4()
  const headAt = new T.Matrix4()
  /** Where the body is drawn: the day's place for it, turned the way it goes. */
  const frame = new T.Object3D()
  /** The ground under a hunter's hips, which on a fallen one is not where it stood. */
  const under = new T.Object3D()
  const desk = still.find((e) => e.asset === 'bunker.console')

  const hunterOf = (instance: AssetInstance, asset: string): Hunter => {
    let d = hunters.get(instance)
    if (d) return d
    let body = cut.get(asset)
    if (!body) cut.set(asset, (body = cutBody(BUILDS[asset]!)))
    const { material, own } = hide(body.build.mark.ink)
    const bones = Array.from({ length: BONES }, () => new T.Bone())
    const mesh = new T.SkinnedMesh(body.geometry, material)
    // Each bone's matrix is the whole of its way from the cut to the frame, in the animal's own space (pose.ts).
    mesh.bindMode = T.DetachedBindMode
    mesh.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4())
    const { head, jaw } = jaws(press, false, asset === 'animal.dilophosaurus')
    for (const o of [mesh, head]) {
      o.matrixAutoUpdate = false
      o.frustumCulled = false
      o.visible = false
      world.add(o)
    }
    // The day's legs are drawn in pairs, thigh, shin and foot.
    const pairsOf: T.InstancedMesh[] = []
    instance.root.traverse((o) => void ((o as T.InstancedMesh).isInstancedMesh && pairsOf.push(o as T.InstancedMesh)))
    hunters.set(instance, (d = { asset, body, mesh, bones, own, material, head, jaw, foot: pairsOf[2] }))
    all.push(d)
    return d
  }

  /** The day's rig as it stands posed, in its root's own frame. */
  const puppetOf = (instance: AssetInstance, { asset, foot: last }: Hunter, build: Build): Puppet => {
    const r = instance.root
    r.updateMatrixWorld(true)
    inverse.copy(r.matrixWorld).invert()
    const skull = r.getObjectByName('skull')!
    const trunk = skull.parent!
    const local = (o: T.Object3D, x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(inverse)
    const turn = (o: T.Object3D) => {
      const q = new T.Quaternion()
      im.multiplyMatrices(inverse, o.matrixWorld).decompose(new T.Vector3(), q, new T.Vector3())
      return q
    }
    const gaze = animalGaze(asset as keyof typeof EYES.assets, r)
    const feet = [1, 0].map((i) => {
      if (!last) return new T.Vector3((i ? 1 : -1) * build.hipX, 0, 0)
      last.getMatrixAt(i, im)
      return new T.Vector3(0, -0.16, 0.11).applyMatrix4(im).applyMatrix4(last.matrixWorld).applyMatrix4(inverse)
    })
    // The left first, whichever way the kit's sides run.
    if (feet[0]!.x < feet[1]!.x) feet.reverse()
    return {
      hip: local(trunk, 0, 0, 0),
      trunk: turn(trunk),
      eyes: gaze.left.clone().add(gaze.right).multiplyScalar(0.5).applyMatrix4(inverse),
      skull: turn(skull),
      gape: r.getObjectByName('mandible')?.rotation.x ?? 0,
      feet: [feet[0]!, feet[1]!],
    }
  }

  /** The coat the player gave it by day, as a lamp shows it at night; none, its kind's own mark. */
  const dye = (key: string): number | null => {
    const name = view?.coats?.[key]
    return name !== undefined && Object.hasOwn(coatInk, name) ? parseInt(coatInk[name as Coat].slice(1), 16) : null
  }

  /** A day's mesh in the wet hide. The fog's far silhouettes swap materials in and out, so it is put on every frame. */
  const dress = (o: T.Object3D): void => {
    if (o instanceof T.Mesh && o.geometry.hasAttribute('paint')) o.material = press.stock
  }

  /** A round's place on the hide, from where you stood when it met it, and what falls from it. */
  const wound = (e: EntityView, instance: AssetInstance, k: number, hip: number): void => {
    const list = wounds.get(e.key) ?? []
    wounds.set(e.key, list)
    const seed = seedOf(`${e.key}${hitAt.size}${list.length}`)
    const to = p.copy(camera.position).applyMatrix4(inverse.copy(instance.root.matrixWorld).invert())
    const flank = Math.abs(to.x) > 0.45 * Math.abs(to.z)
    const side = Math.sign(to.x) || 1
    const z = flank ? (0.12 + 0.44 * seed) * k : to.z > 0 ? 0.62 * k : -0.24 * k
    const at = new T.Vector4(side * (flank ? 0.14 : 0.06) * k, (-0.1 + 0.16 * seed) * k, z, (0.075 + 0.02 * seed) * k)
    if (list.length < 3) list.push(at)
    else list[2] = at
    const h = held.get(e.key)
    if (h) h.hit = { at: now, side }
    const from = new T.Vector3(at.x, at.y + hip, at.z).applyMatrix4(instance.root.matrixWorld)
    const away = from.clone().sub(camera.position).setY(0).normalize()
    blood.burst(from, away, instance.root.position.y, seed, now)
  }

  const look: HorrorLook = {
    // Today's red spray and the shot's red streak are not drawn: a round is a flash, a noise and what it does to a body.
    entities: (list) => list.filter((e) => e.asset !== 'fx.blood' && e.asset !== 'fx.tracer'),
    begin(v, seconds) {
      view = v
      now = seconds
      looking = new Set(v.glints.map((g) => g.key))
      struck = new Set(v.struck ?? [])
      for (const key of met) if (!struck.has(key)) met.delete(key)
      pairs = []
      weather.clear()
      for (const d of all) d.mesh.visible = d.head.visible = false
      camera.getWorldDirection(ahead)
    },
    animal(e, instance) {
      const r = instance.root
      const build = BUILDS[e.asset]
      const [width, , length] = assetSpec(e.asset).size
      const metres = r.position.distanceTo(camera.position)
      const seen = metres < FOG_METRES + length * e.scale * 0.61
      const hip = build?.hip ?? assetSpec(e.asset).size[1] * 0.5
      if (struck.has(e.key) && !met.has(e.key)) {
        met.add(e.key)
        hitAt.set(e.key, now)
        r.updateMatrixWorld(true)
        wound(e, instance, hip / 0.88, hip)
      }
      if (build) hunt(e, instance, build, seen)
      // Compys are drawn in one batch from their first one's own meshes, which must stay in sight of it.
      else if (e.asset !== 'animal.compy') {
        r.visible = seen
        if (!seen) return
        if (e.asset === 'animal.apex') {
          let b = bulls.get(instance)
          if (!b) bulls.set(instance, (b = bull(r, press)))
          const bite = e.key === 'opening:large' && view?.opening?.bite ? view.opening.bite.seconds - CHOMP.biteSeconds : undefined
          b(e, now, now - (hitAt.get(e.key) ?? -Infinity), 6 * seedOf(e.key), bite, (view?.guardSave?.by ?? view?.intercept?.by) === e.key)
        } else if (e.key === 'opening:small' && e.asset === 'animal.gallimimus' && view?.opening?.bite) seized(instance, view.opening.bite.seconds - CHOMP.biteSeconds)
        r.traverseVisible(dress)
      } else r.traverseVisible(dress)
      if (seen && metres < 16 && r.position.y < 0.4 && e.scale > 0) weather.shade(build ? under : r, width * e.scale, length * e.scale * 0.52)
      trail(e, r, hip, seen)
    },
    struck: () => true,
    gazes: () => [],
    lamps: weather.lamps,
    light: weather.light,
    frame(at) {
      weather.frame(at)
      eyes.set(pairs)
      blood.frame(now)
    },
    ...(weather.grade ? { grade: weather.grade } : {}),
    dispose() {
      world.removeFromParent()
      weather.dispose()
      eyes.dispose()
      blood.dispose()
      stainHide.material.dispose()
      press.stock.dispose()
      for (const d of all) {
        d.material.dispose()
        d.mesh.skeleton.dispose()
        d.head.geometry.dispose()
        d.jaw.geometry.dispose()
      }
      for (const b of cut.values()) b.geometry.dispose()
    },
  }

  /** The opening's kill, where a hunter makes it: with the day's rig while its jaws are shut on the small one, then a look at you, then its food. */
  function killing(e: EntityView): EntityView {
    const bite = e.key === 'opening:large' ? view?.opening?.bite : undefined
    if (!bite) return e
    const t = bite.seconds - CHOMP.biteSeconds
    return { ...e, clip: t < 0 ? 'run' : t < CHOMP.lookAfterSeconds + 0.1 ? 'seize' : t < CHOMP.lookAfterSeconds + CHOMP.lookSeconds ? 'watch' : 'eat' }
  }

  /** A hunter on its own two feet: the day's rig read, then put out of sight, and the night's body posed from it. */
  function hunt(entity: EntityView, instance: AssetInstance, build: Build, seen: boolean): void {
    const e = killing(entity)
    const r = instance.root
    const d = hunterOf(instance, e.asset)
    let h = held.get(e.key)
    if (!h) held.set(e.key, (h = heldFor(e.key)))
    if (!seen) {
      // Out in the fog it is not held at all, and is stood afresh as it comes in.
      r.visible = false
      h.last = -1
      return
    }
    r.visible = true
    const puppet = puppetOf(instance, d, build)
    r.visible = false
    stand(e, r, h, build)
    pose(d.body, d.bones, h, e, puppet, frame, camera.position, looking.has(e.key) || e.key === 'opening:raptor' || (e.key === 'opening:large' && e.clip === 'watch'), now)
    under.position.setFromMatrixPosition(im.multiplyMatrices(frame.matrixWorld, d.bones[BONE.pelvis]!.matrixWorld).multiply(new T.Matrix4().setPosition(d.body.bind[BONE.pelvis]!)))
    under.rotation.copy(frame.rotation)
    d.mesh.matrix.copy(frame.matrixWorld)
    d.mesh.matrixWorld.copy(frame.matrixWorld)
    d.mesh.visible = d.head.visible = true
    const marks = wounds.get(e.key)
    d.own.wounds.value.forEach((w, i) => (marks?.[i] ? w.copy(marks[i]!) : w.set(0, 0, 0, 0)))
    const ink = dye(e.key)
    if (ink === null) d.own.markInk.value.setHex(build.mark.ink, T.LinearSRGBColorSpace)
    else d.own.markInk.value.setHex(ink, T.LinearSRGBColorSpace).multiplyScalar(0.62)
    // The skull on its hinge: the bone's matrix carries the cut's own space, so back to the hinge first.
    const hinge = d.body.bind[BONE.head]!
    headAt.multiplyMatrices(frame.matrixWorld, d.bones[BONE.head]!.matrixWorld)
    d.head.matrix.copy(headAt).multiply(im.makeTranslation(hinge.x + build.skull.at[0], hinge.y + build.skull.at[1], hinge.z + build.skull.at[2])).scale(p.set(...build.skull.scale))
    d.head.matrixWorldNeedsUpdate = true
    d.jaw.rotation.x = 0.004 + h.gape
    if (e.clip !== 'death' && e.clip !== 'sleep' && e.clip !== 'dartFall') shine(d, h, headAt, frame.position.distanceTo(camera.position))
  }

  /** A hurt one leaves a drop where it goes. */
  function trail(e: EntityView, r: T.Object3D, hip: number, seen: boolean): void {
    if (!wounds.has(e.key)) return
    if (e.clip === 'death' || !seen) return
    const was = dripped.get(e.key)
    if (was && was.distanceTo(r.position) < 0.9) return
    dripped.set(e.key, r.position.clone())
    const last = wounds.get(e.key)!.at(-1)!
    blood.drip(p.set(last.x, hip * 0.7, last.z).applyMatrix4(r.matrixWorld).clone(), r.position.y, seedOf(`${e.key}${Math.round(r.position.x * 7)}`), now)
  }

  /**
   * Its place and the way its body lies. What walks across your front goes the way it goes, its head turned on you; it does
   * not slide sideways facing you. The raptor held off in the control room waits up on the desk, against the screens.
   */
  function stand(e: EntityView, r: T.Object3D, h: Held, build: Build): void {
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
    else h.heading += Math.atan2(Math.sin(want - h.heading), Math.cos(want - h.heading)) * (1 - Math.exp(-dt * (h.follow > 0 ? 24 : 7)))
    frame.position.copy(r.position)
    frame.rotation.set(r.rotation.x, h.heading, r.rotation.z, 'YXZ')
    const size = e.clip !== null && TOUCHING.test(e.clip) ? 1 : build.grow
    h.grown = h.last < 0 ? size : h.grown + (size - h.grown) * (1 - Math.exp(-dt * 6))
    frame.scale.copy(r.scale).multiplyScalar(h.grown)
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
  function shine(d: Hunter, h: Held, head: T.Matrix4, metres: number): void {
    if (metres > EYESHINE.metres || metres < EYESHINE.fromMetres) return
    const { build, bind } = d.body
    const at = (side: number) => new T.Vector3(side * build.eye[0], bind[BONE.head]!.y + build.eye[1], bind[BONE.head]!.z + build.eye[2]).applyMatrix4(head)
    const left = at(1)
    const right = at(-1)
    const toYou = p.copy(camera.position).sub(left).normalize()
    // Its eyes are on the sides of its head: turned to study you, one is on you and the other is not.
    const seen = (side: number) => Math.max(0, new T.Vector3(side * 0.88, 0.05, 0.47).transformDirection(head).dot(toYou) - 0.12) / 0.88
    const every = 5.5 + 5 * h.seed
    if ((now / every + h.seed * 9) % 1 < 0.13 / every) return
    const beam = Math.max(0, -toYou.dot(ahead))
    const light = EYESHINE.least + (1 - EYESHINE.least) * Math.exp(-(1 - beam) * EYESHINE.spread)
    const far = 1 - 0.72 * Math.min(1, Math.max(0, (metres - 8) / (EYESHINE.metres - 8)))
    const back = light * far
    pairs.push({ left, right, light: [back * Math.sqrt(seen(1)), back * Math.sqrt(seen(-1))], ink: EYESHINE.ink, size: build.eye[3] * 1.6 })
  }
  return look
}
