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
import { animalGaze, approachFace, breachChart, stageBite, stageGrab, stageHit, worldLights, type Gaze, type Light } from '../../assets/looks/brochure/index.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView, FirstPersonView, Glint, OpeningView, SceneryView } from '../../contract/view.ts'
import { EYES } from '../../core/data/look.ts'

type Species = keyof typeof EYES.assets

/**
 * Clips in which an animal facing you is warning you or coming for you, or has just been killed on
 * you: a leaper a member shoots lands dead at the rules' reach, and drawn there the eye was inside its
 * head (found playing, lane/actors round one).
 */
const TOWARD_YOU: ReadonlySet<string> = new Set(['warn', 'attack', 'leap', 'charge', 'run', 'death'])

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
export function createActors(pens: SceneryView['pens'] = []): Actors {
  let looking: ReadonlyMap<string, Glint['kind']> = new Map()
  let you = { x: 0, z: 0 }
  let pairs: Gaze[] = []
  let bite: OpeningView['bite']
  let large: AssetInstance | null = null
  let post: { key: string; lights: Light[] } | null = null
  let posted = false
  let intercept: FirstPersonView['intercept']
  const animals = new Map<string, AssetInstance>()
  const charted = new WeakSet<AssetInstance>()
  let dome: AssetInstance | null = null
  let claw: { instance: AssetInstance; sweep: number } | null = null
  return {
    begin(view) {
      looking = new Map(view.glints.map((g) => [g.key, g.kind]))
      you = { x: view.camera.at.x, z: view.camera.at.z }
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
      animals.set(e.key, instance)
      // The gap from where the rules stand it: travel, hits and collision keep that place.
      const to = { x: you.x - e.at.x, z: you.z - e.at.z }
      const gap = Math.hypot(to.x, to.z)
      const facing = gap < 1e-6 || (Math.sin(e.facing) * to.x + Math.cos(e.facing) * to.z) / gap >= Math.cos((EYES.facingDegrees * Math.PI) / 180)
      if (facing && e.clip !== null && TOWARD_YOU.has(e.clip)) approachFace(instance, e.asset, gap)
      const kind = looking.get(e.key)
      if (kind) pairs.push(animalGaze(e.asset, instance.root, kind === 'marked'))
    },
    pairs: () => pairs,
    lights: () => (posted && post ? post.lights : []),
  }
}
