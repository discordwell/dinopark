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
import { MeshBasicMaterial, type Material, type Mesh } from 'three'
import { animalGaze, approachFace, breachChart, poolShape, spoorPieces, stageBite, stageGrab, stageHit, worldLights, type Gaze, type Light } from '../../assets/looks/brochure/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint, OpeningView, SceneryView, Vec3 } from '../../contract/view.ts'
import { EYES, FAR_SHAPES } from '../../core/data/look.ts'

type Species = keyof typeof EYES.assets

/**
 * Clips in which an animal facing you is warning you or coming for you, or has just been killed on
 * you: a leaper a member shoots lands dead at the rules' reach, and drawn there the eye was inside its
 * head (found playing, lane/actors round one).
 */
const TOWARD_YOU: ReadonlySet<string> = new Set(['warn', 'attack', 'leap', 'charge', 'run'])

const isAnimal = (asset: string): asset is Species => asset in EYES.assets

export interface Actors {
  begin(view: FirstPersonView): void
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
  let lit: (at: Vec3) => boolean = () => false
  const shapes = farShapes()
  let pairs: Gaze[] = []
  let bite: OpeningView['bite']
  let large: AssetInstance | null = null
  let post: { key: string; lights: Light[] } | null = null
  let posted = false
  let intercept: FirstPersonView['intercept']
  const animals = new Map<string, AssetInstance>()
  /** Each corpse's gap from you when it fell on you (Infinity: it was not falling on you), kept for the night. */
  const fallen = new Map<string, number>()
  const charted = new WeakSet<AssetInstance>()
  let dome: AssetInstance | null = null
  let claw: { instance: AssetInstance; sweep: number } | null = null
  // A measuring tool (tools/actors/seen-frames.ts) draws the frame without the eyes, or without the animals and their eyes, to count what of the print they are; play never sets it.
  let bare: 'eyes' | 'animals' | undefined
  return {
    begin(view) {
      bare = (globalThis as { __fpBare?: 'eyes' | 'animals' }).__fpBare
      looking = new Map(view.glints.map((g) => [g.key, g.kind]))
      you = { x: view.camera.at.x, z: view.camera.at.z }
      eye = view.camera.at
      lit = inPool(view.lamps)
      pairs = []
      bite = view.opening?.bite
      large = null
      posted = false
      intercept = view.intercept
      animals.clear()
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
      // art/night-life: the leaper is held at the guard's shoulder for the kit's first 0.81 s, then lies where the rules put it.
      if (intercept && e.key === intercept.member && e.clip === 'death') {
        const by = intercept.by === null ? undefined : animals.get(intercept.by)
        stageHit(instance, e.at, e.facing, e.clipTime, by?.clips.includes('leap') ? by : undefined)
      }
      if (e.key.startsWith('opening:') || !isAnimal(e.asset)) return
      if (bare === 'animals') return void instance.root.scale.setScalar(0)
      animals.set(e.key, instance)
      // The gap from where the rules stand it: travel, hits and collision keep that place.
      const to = { x: you.x - e.at.x, z: you.z - e.at.z }
      const gap = Math.hypot(to.x, to.z)
      const facing = gap < 1e-6 || (Math.sin(e.facing) * to.x + Math.cos(e.facing) * to.z) / gap >= Math.cos((EYES.facingDegrees * Math.PI) / 180)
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
      }
      shapes.place(e, instance, eye, lit(e.at))
      const kind = looking.get(e.key)
      if (kind) pairs.push(animalGaze(e.asset, instance.root, kind === 'marked'))
    },
    pairs: () => (bare ? [] : pairs),
    lights: () => (posted && post ? post.lights : []),
  }
}

/**
 * R102, lane/actors round two (FAR_SHAPES): an animal past the fog's first metres is a flat dark shape
 * against the fog's lit band, and one past `depthMetres` is scaled about the eye to stand there on its
 * own line of sight, so it covers in the frame just what it would where it stands and the far plane
 * no longer swallows it. Its own materials come back when it comes in.
 */
export function farShapes(): { place(e: EntityView, instance: AssetInstance, eye: Vec3, lit: boolean): void } {
  const own = new WeakMap<Mesh, Material | Material[]>()
  const shape = new WeakMap<AssetInstance, MeshBasicMaterial>()
  const meshes = (instance: AssetInstance): Mesh[] => {
    const out: Mesh[] = []
    instance.root.traverse((o) => (o as Mesh).isMesh && out.push(o as Mesh))
    return out
  }
  return {
    place(e, instance, eye, lit) {
      if (e.asset === 'animal.compy') return
      const { root } = instance
      const metres = Math.hypot(root.position.x - eye.x, root.position.y - eye.y, root.position.z - eye.z)
      // R102: inside a pool of light within the far plane it keeps its own colours.
      const far = metres > FAR_SHAPES.fromMetres && metres <= FAR_SHAPES.toMetres && !(lit && metres <= FAR_SHAPES.depthMetres)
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
        material = new MeshBasicMaterial({ color: FAR_SHAPES.colour, fog: false, transparent: true })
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

/** Whether a lit lamp's pool (a walk post's, a flare's: the kit's poolShape) reaches a point on the ground. */
function inPool(lamps: FirstPersonView['lamps']): (at: Vec3) => boolean {
  const reach = (key: string): number => poolShape(key.startsWith('flare:') ? [0, 1, 0, -6, undefined, 'flare'] : [0, 6.07, 0, 11, 'walk'])[0]
  const on = lamps.filter((l) => l.on).map((l) => ({ x: l.at.x, z: l.at.z, r: reach(l.key) }))
  return (at) => on.some((l) => Math.hypot(l.x - at.x, l.z - at.z) < l.r)
}

/**
 * R108 (the owner, addendum 4, 2026-12-18): nobody of the detail is drawn following you; a member is seen
 * waiting at a station, or in the moment of taking a hit for you, and where he fell. Until the view stops
 * sending the party walking your trail (gameplay's lane), the screen leaves those out: `walk` and `idle`
 * are the party's clips, never a waiting one's (`wait`) or a hit's (`death`, `tackle`, `fire`).
 */
export const followsYou = (e: EntityView): boolean => e.key.startsWith('member:') && (e.clip === 'walk' || e.clip === 'idle')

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
