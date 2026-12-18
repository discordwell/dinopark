/**
 * The night's actors as Astra drew them (docs/art/looks/brochure.md, "### Night life"): each animal
 * that looks at you shows a level pair of eyes read from its own posed head, and one warning you or
 * coming for you is eased back along its own -Z so a long muzzle stays in front of the eye.
 *
 * In the dome the monitor charts the real breach (`breachChart`) and the claw takes the man (`stageGrab`).
 * Outside the door the large one takes the small one on a fixed mark under one lamp post (`stageBite`).
 * A member who dies for you steps into the leap and takes it on the shoulder (`stageHit`).
 *
 * The screen (fpScreen.ts) calls `begin` with each frame's view, the entity layer calls `placed` on
 * every entity once it is placed and posed, and `pairs` is then the frame's eyes for `eyePairs` and
 * `lights` the staged lamps' for the night's light.
 */
import { Color, MeshBasicMaterial, type Material, type Mesh } from 'three'
import { animalGaze, approachFace, breachChart, spoorPieces, stageBite, stageGrab, stageHit, worldLights, type Gaze, type Light } from '../../assets/looks/brochure/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint, OpeningView, SceneryView, Vec3 } from '../../contract/view.ts'
import { BODY_ROOM, EYES, FAR_SHAPES, MANTLE, NOTICE, WATCH } from '../../core/data/look.ts'
import { fallShare } from './witness.ts'

type Species = keyof typeof EYES.assets

/**
 * Clips in which an animal facing you is warning you or coming for you, or has just been killed on
 * you: a leaper a member shoots lands dead at the rules' reach, and drawn there the eye was inside its
 * head (found playing, lane/actors round one).
 */
const TOWARD_YOU: ReadonlySet<string> = new Set(['warn', 'attack', 'leap', 'charge', 'run'])

const isAnimal = (asset: string): asset is Species => asset in EYES.assets

export interface Actors {
  /** `seconds`: the screen's own clock, which only runs forward (the drawn turns of NOTICE are timed on it). */
  begin(view: FirstPersonView, seconds: number): void
  placed(e: EntityView, instance: AssetInstance): void
  /** The eyes of every animal placed since `begin` that the view says is looking at you, and the bite's large one once it looks up. */
  pairs(): readonly Gaze[]
  /** The lights of the bite's lamp post while it stands. */
  lights(): readonly Light[]
}

/** `pens`: the level's, for the dome's monitor. */
export function createActors(pens: SceneryView['animals'] = []): Actors {
  let looking: ReadonlyMap<string, Glint['kind']> = new Map()
  let you = { x: 0, z: 0 }
  let eye = { x: 0, y: 0, z: 0 }
  let lamps: readonly Vec3[] = []
  const shapes = farShapes()
  const turns = noticeYou()
  let now = 0
  let pairs: Gaze[] = []
  let bite: OpeningView['bite']
  let large: AssetInstance | null = null
  let post: { key: string; lights: Light[] } | null = null
  let posted = false
  let intercept: FirstPersonView['intercept']
  const animals = new Map<string, AssetInstance>()
  /** Where the fallen members lie, this frame's and last frame's (the entity layer may place him after his animal). */
  let men: Vec3[] = []
  let menBefore: Vec3[] = []
  /** Each corpse's gap from you when it fell on you (Infinity: it was not falling on you), kept for the night. */
  const fallen = new Map<string, number>()
  const charted = new WeakSet<AssetInstance>()
  let dome: AssetInstance | null = null
  let claw: { instance: AssetInstance; sweep: number } | null = null
  // A measuring tool (tools/actors/seen-frames.ts) draws the frame without the eyes, or without the animals and their eyes, to count what of the print they are,
  // or (tools/actors/edge.ts) with every animal flat magenta, to find its whole outline; play never sets it.
  let bare: 'eyes' | 'animals' | 'mask' | undefined
  return {
    begin(view, seconds) {
      now = seconds
      bare = (globalThis as { __fpBare?: 'eyes' | 'animals' | 'mask' }).__fpBare
      looking = new Map(view.glints.map((g) => [g.key, g.kind]))
      you = { x: view.camera.at.x, z: view.camera.at.z }
      eye = view.camera.at
      lamps = view.lamps.filter((l) => l.on).map((l) => l.at)
      pairs = []
      bite = view.opening?.bite
      large = null
      posted = false
      intercept = view.intercept
      animals.clear()
      menBefore = men
      men = []
      dome = null
      claw = null
    },
    placed(e, instance) {
      // art/night-life: the first frame shows the real breach on the dome's monitor, once per dome.
      if (e.key === 'opening:dome' && e.asset === 'opening.dome') {
        if (!charted.has(instance)) breachChart(instance, { animals: pens })
        charted.add(instance)
        dome = instance
      }
      if (e.key === 'opening:claw') claw = { instance, sweep: e.clipTime }
      // The man at the console panics as the claw comes through, is hooked at half sweep and lifted with it, in the dome's frame.
      if (e.key.startsWith('opening:member:') && dome) stageGrab(dome, instance, claw?.instance, e.clipTime, claw?.sweep)
      // R82, art/night-life: the bite, staged by the kit after ordinary placement; the opening's chase stays as it is.
      if (e.key === 'opening:large') large = instance
      if (e.key === 'opening:small' && bite && large) {
        const eyes = stageBite(bite.large, large, instance, bite.mark, bite.facing, bite.seconds)
        if (eyes) pairs.push(eyes)
      }
      if (e.key === 'opening:post') {
        const key = `${e.at.x}|${e.at.z}|${e.facing}`
        if (post?.key !== key) post = { key, lights: worldLights(instance.root) }
        posted = true
      }
      // art/night-life: the leaper is held at the guard's shoulder for the kit's first 0.81 s of his
      // fall, then lies where the rules put it. R123: his fall is played across the scene (WITNESS.fall).
      if (e.asset === 'person.detail' && e.clip === 'death') men.push(e.at)
      if (intercept && e.key === intercept.member && e.clip === 'death') {
        const by = intercept.by === null ? undefined : animals.get(intercept.by)
        stageHit(instance, e.at, e.facing, fallShare(intercept.seconds) * instance.clipLength('death'), by?.clips.includes('leap') ? by : undefined)
      }
      if (e.key.startsWith('opening:') || !isAnimal(e.asset)) return
      if (bare === 'animals') return void instance.root.scale.setScalar(0)
      animals.set(e.key, instance)
      // The gap from where the rules stand it: travel, hits and collision keep that place.
      const to = { x: you.x - e.at.x, z: you.z - e.at.z }
      const gap = Math.hypot(to.x, to.z)
      const facing = gap < 1e-6 || (Math.sin(e.facing) * to.x + Math.cos(e.facing) * to.z) / gap >= Math.cos((EYES.facingDegrees * Math.PI) / 180)
      turns.place(e, instance, you, now)
      mantleOver(e, instance, [...men, ...menBefore])
      if (e.clip === 'death') {
        // A corpse keeps the ease of the moment it fell on you, so it does not slide off as you pass it
        // again (lane/actors round two); one first seen already lying stays where the rules lay it.
        let fell = fallen.get(e.key)
        if (fell === undefined) fallen.set(e.key, (fell = facing && e.clipTime < instance.clipLength('death') ? gap : Infinity))
        if (fell < Infinity) approachFace(instance, e.asset, fell)
      } else {
        // Alive again (a reload went back past its death): its next fall is a new one.
        fallen.delete(e.key)
        if (facing && e.clip !== null && TOWARD_YOU.has(e.clip)) approachFace(instance, e.asset, gap)
        else giveGround(e, instance, eye)
      }
      watchYou(e, instance, you)
      shapes.place(e, instance, eye, lamps)
      // The mask's colour stays on the meshes: the tool draws it last, then loads the page again.
      if (bare === 'mask') instance.root.traverse((o) => (o as Mesh).isMesh && ((o as Mesh).material = MASK))
      const kind = looking.get(e.key)
      if (kind) pairs.push(animalGaze(e.asset, instance.root, kind === 'marked'))
    },
    pairs: () => (bare ? [] : pairs),
    lights: () => (posted && post ? post.lights : []),
  }
}

const PACK: ReadonlySet<string> = new Set(['animal.velociraptor', 'animal.dilophosaurus', 'animal.compy'])

/**
 * Round four, step 3 (MANTLE): a fodder animal eating beside a fallen member is the one R123 keeps busy on him;
 * it is posed again mantling over him (runners.ts reads `mantle` on its root), and one that has left him is not.
 */
export function mantleOver(e: EntityView, instance: AssetInstance, men: readonly Vec3[]): void {
  if (!PACK.has(e.asset)) return
  const over = e.clip === 'eat' && men.some((m) => Math.hypot(m.x - e.at.x, m.z - e.at.z) <= MANTLE.metres)
  if (over === (instance.root.userData.mantle === true)) return
  instance.root.userData.mantle = over
  if (e.clip) instance.setPose(e.clip, e.clipTime)
}

/** The turn about +Y that brings an animal at `at` facing `facing` round to face `you`, -PI to PI. */
const turnTo = (at: Vec3, facing: number, you: { x: number; z: number }): number => {
  const off = Math.atan2(you.x - at.x, you.z - at.z) - facing
  return Math.atan2(Math.sin(off), Math.cos(off))
}

/**
 * Round four, step 1 (NOTICE): a fodder animal standing in its idle clip turns its body to you as you come
 * within reach; the first of those near it at once, each other one after the one before it. The rules'
 * heading is unchanged; only the drawing turns, so its eyes (read from the posed head) come round with it.
 */
export function noticeYou(): { place(e: EntityView, instance: AssetInstance, you: { x: number; z: number }, now: number): void } {
  const turning = new Map<string, { x: number; z: number; from: number }>()
  return {
    place(e, instance, you, now) {
      if (!PACK.has(e.asset) || e.clip !== 'idle') return void turning.delete(e.key)
      const gap = Math.hypot(you.x - e.at.x, you.z - e.at.z)
      let turn = turning.get(e.key)
      if (turn && gap > NOTICE.metres + NOTICE.leaveMetres) return void turning.delete(e.key)
      if (!turn) {
        if (gap > NOTICE.metres) return
        let last = -Infinity
        for (const [key, t] of turning) if (key !== e.key && Math.hypot(t.x - e.at.x, t.z - e.at.z) <= NOTICE.packMetres) last = Math.max(last, t.from)
        turn = { x: e.at.x, z: e.at.z, from: Math.max(now, last + NOTICE.followSeconds) }
        turning.set(e.key, turn)
      }
      turn.x = e.at.x
      turn.z = e.at.z
      const share = Math.min(1, Math.max(0, (now - turn.from) / NOTICE.turnSeconds))
      instance.root.rotation.y = e.facing + share * share * (3 - 2 * share) * turnTo(e.at, e.facing, you)
    },
  }
}

/**
 * Round four, step 1 (BODY_ROOM; stranger F walked into a raptor's head): the rules give an animal no
 * room of its own, so when the eye stands inside an animal's box (widened by the margin, under its top)
 * the drawn animal is moved straight away from the eye until the eye is outside it.
 */
export function giveGround(e: EntityView, instance: AssetInstance, eye: Vec3): void {
  const [w, h, l] = assetSpec(e.asset).size
  const m = BODY_ROOM.marginMetres
  const hx = (w * e.scale) / 2 + m
  const hz = (l * e.scale) / 2 + m
  if (eye.y - e.at.y > h * e.scale + m) return
  const root = instance.root
  const dx = eye.x - root.position.x
  const dz = eye.z - root.position.z
  // The eye in the animal's own frame (its front is +Z turned by its yaw).
  const yaw = root.rotation.y
  const px = dx * Math.cos(yaw) - dz * Math.sin(yaw)
  const pz = dx * Math.sin(yaw) + dz * Math.cos(yaw)
  if (Math.abs(px) >= hx || Math.abs(pz) >= hz) return
  const length = Math.hypot(px, pz)
  // Straight out from its middle; from the very middle, out through its front.
  const [vx, vz] = length < 1e-6 ? [0, 1] : [px / length, pz / length]
  const exit = (p: number, v: number, half: number) => (Math.abs(v) < 1e-9 ? Infinity : ((v > 0 ? half : -half) - p) / v)
  const by = Math.min(exit(px, vx, hx), exit(pz, vz, hz))
  // Back into the world: the animal moves by -by along the eye's way out.
  const wx = vx * Math.cos(yaw) + vz * Math.sin(yaw)
  const wz = -vx * Math.sin(yaw) + vz * Math.cos(yaw)
  root.position.x -= wx * by
  root.position.z -= wz * by
}

/**
 * Round three, step 5 (WATCH): a large plant-eater near you that is not charging, striking or down turns
 * its neck and head to follow you, so going round it is a decision. Its body keeps the rules' heading.
 * The turn is set, not added, over what the clip posed, so a frame drawn twice turns once.
 */
export function watchYou(e: EntityView, instance: AssetInstance, you: { x: number; z: number }): void {
  if (!(WATCH.assets as readonly string[]).includes(e.asset) || !(WATCH.clips as readonly (string | null)[]).includes(e.clip)) return
  const neck = instance.root.getObjectByName('neck')
  const head = instance.root.getObjectByName('head')
  if (!neck || !head) return
  const to = { x: you.x - e.at.x, z: you.z - e.at.z }
  const share = Math.min(1, Math.max(0, (WATCH.metres - Math.hypot(to.x, to.z)) / WATCH.fadeMetres))
  if (share === 0) return
  // Its front is +Z turned by its facing; the turn about Y that brings +Z onto you, in its own frame.
  const across = to.x * Math.cos(e.facing) - to.z * Math.sin(e.facing)
  const along = to.x * Math.sin(e.facing) + to.z * Math.cos(e.facing)
  const most = (WATCH.maxDegrees * Math.PI) / 180
  const turn = share * Math.min(most, Math.max(-most, Math.atan2(across, along)))
  neck.rotation.y = turn * WATCH.neckShare
  head.rotation.y = turn * (1 - WATCH.neckShare)
}

/**
 * R102, lane/actors round two (FAR_SHAPES): an animal past the fog's first metres is a flat dark shape
 * against the fog's lit band, and one past `depthMetres` is scaled about the eye to stand there on its
 * own line of sight, so it covers in the frame just what it would where it stands and the far plane
 * no longer swallows it. Its own materials come back when it comes in.
 */
export function farShapes(): { place(e: EntityView, instance: AssetInstance, eye: Vec3, lamps?: readonly Vec3[]): void } {
  const own = new WeakMap<Mesh, Material | Material[]>()
  const shape = new WeakMap<AssetInstance, MeshBasicMaterial>()
  const meshes = (instance: AssetInstance): Mesh[] => {
    const out: Mesh[] = []
    instance.root.traverse((o) => (o as Mesh).isMesh && out.push(o as Mesh))
    return out
  }
  return {
    place(e, instance, eye, lamps = []) {
      if (e.asset === 'animal.compy') return
      const { root } = instance
      const metres = Math.hypot(root.position.x - eye.x, root.position.y - eye.y, root.position.z - eye.z)
      // Past the fog's first metres even a lit one is eaten by the fog in its own colours; as a shape it
      // stands out of the band, and the more so crossing a lit pool. A large one in the dark is a black shape
      // nearer than that (round four): it is drawn as one, with the band's rim, unless a lamp lights it.
      const dark = LARGE.has(e.asset) && lamps.every((l) => Math.hypot(l.x - e.at.x, l.z - e.at.z) > FAR_SHAPES.poolMetres)
      const far = metres > (dark ? FAR_SHAPES.largeFromMetres : FAR_SHAPES.fromMetres) && metres <= FAR_SHAPES.toMetres
      if (!far) {
        for (const mesh of meshes(instance)) {
          const was = own.get(mesh)
          if (was === undefined) continue
          mesh.material = was
          own.delete(mesh)
        }
        return
      }
      if (metres > FAR_SHAPES.depthMetres) {
        const k = FAR_SHAPES.depthMetres / metres
        root.position.set(eye.x + (root.position.x - eye.x) * k, eye.y + (root.position.y - eye.y) * k, eye.z + (root.position.z - eye.z) * k)
        root.scale.multiplyScalar(k)
      }
      let material = shape.get(instance)
      if (!material) {
        material = rimmed()
        shape.set(instance, material)
      }
      const past = Math.min(1, Math.max(0, (metres - FAR_SHAPES.depthMetres) / (FAR_SHAPES.toMetres - FAR_SHAPES.depthMetres)))
      material.opacity = 1 - (1 - FAR_SHAPES.farOpacity) * past
      for (const mesh of meshes(instance)) {
        if (!own.has(mesh)) own.set(mesh, mesh.material)
        mesh.material = material
      }
    },
  }
}

const MASK = new MeshBasicMaterial({ color: 0xff00ff, fog: false })

const LARGE: ReadonlySet<string> = new Set(['animal.triceratops', 'animal.stegosaurus', 'animal.diplodocus', 'animal.apex', 'animal.gallimimus'])

/**
 * Round four, step 4 (FAR_SHAPES.rim): the shape's flat dark, drawn toward the fog band's colour on the faces
 * turned edge-on to the eye, so its outline takes the band's light and its body stays dark.
 */
function rimmed(): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color: FAR_SHAPES.colour, fog: false, transparent: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rimColour = { value: new Color(FAR_SHAPES.rim) }
    shader.uniforms.rimFrom = { value: FAR_SHAPES.rimFrom }
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vRimNormal;\nvarying vec3 vRimView;\nvoid main() {')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 rimNormal = normal;
        #ifdef USE_INSTANCING
        rimNormal = mat3(instanceMatrix) * rimNormal;
        #endif
        vRimNormal = normalize(normalMatrix * rimNormal);
        vRimView = -mvPosition.xyz;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 rimColour;\nuniform float rimFrom;\nvarying vec3 vRimNormal;\nvarying vec3 vRimView;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        `float edgeOn = 1.0 - abs(dot(normalize(vRimNormal), normalize(vRimView)));
        outgoingLight = mix(outgoingLight, rimColour, smoothstep(rimFrom, 1.0, edgeOn));
        #include <opaque_fragment>`,
      )
  }
  return material
}

/** Flat ground a drag may cross; water is blocked ground and stops it. */
const CROSSABLE = (asset: string): boolean => asset.startsWith('ground.') && asset !== 'ground.water'

/**
 * art/night-life ("Level and scatter"): what the animals left, once per loose or headline pen, at the
 * first of its broken side bays (never the gate's edge) where the kit's disc is clear of everything
 * standing in the breach's stills (fixtures, doors, gates, plants, blocked ground) and of the discs
 * already taken. The pen's own fence and ground do not count: the spoor lies just outside them. A
 * triceratops' pushed-out grille takes the place of its bay, so that bay's wreck goes.
 */
export function spoorStills(stills: readonly EntityView[], pens: SceneryView['animals'] = []): EntityView[] {
  const taken: { x: number; z: number; r: number }[] = []
  const out: EntityView[] = []
  const replaced = new Set<string>()
  for (const pen of pens) {
    if (pen.state === 'held') continue
    const own = `pen:${pen.pen}:`
    const gate = stills.find((e) => e.key === `${own}gate`)
    const bays = stills.filter((e) => e.key.startsWith(`${own}broken:`) && (gate === undefined || Math.abs(Math.sin((e.facing - gate.facing) / 2)) > 0.1))
    const clear = (at: Vec3, radius: number): boolean =>
      taken.every((d) => Math.hypot(d.x - at.x, d.z - at.z) >= d.r + radius) &&
      stills.every((e) => {
        if (e.key.startsWith(own) || CROSSABLE(e.asset)) return true
        const size = assetSpec(e.asset).size
        if (size[1] * e.scale <= 0.1) return true
        const reach = (e.length ?? Math.max(size[0], size[2]) * e.scale) / 2
        return Math.hypot(e.at.x - at.x, e.at.z - at.z) >= reach + radius
      })
    for (const bay of bays) {
      const placed = spoorPieces(`pen:${pen.pen}`, pen.species, bay.at, bay.facing, clear)
      if (!placed.length) continue
      const [spoor] = placed
      const radius = spoor!.variant === 0 ? 3 : 3.6
      taken.push({ x: spoor!.at.x, z: spoor!.at.z, r: radius })
      if (spoor!.variant === 2) replaced.add(bay.key)
      out.push(...placed)
      break
    }
  }
  return [...stills.filter((e) => !replaced.has(e.key)), ...out]
}
