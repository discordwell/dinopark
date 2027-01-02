/**
 * The night's look (R242 to R244; notes/design/round-12/night-look.md): two directions were made whole
 * and side by side, and this is the better of the two moment by moment. What frightens is an animal you cannot see the whole
 * of, that is in no hurry, and that is looking at you.
 *
 * - The air (storm.ts, rain.ts, bunting.ts): cold fog that gives a shape at 15 m and nothing at 25, one warm lamp near you,
 *   rain seen where a light falls, the day's banners as wet cloth.
 * - The hunters (body.ts, species.ts, skull.ts, hide.ts, pose.ts): new bodies, low and level, over the day's rigs.
 * - The plant-eaters and the small ones (beast.ts, beasts.ts, species.ts): bodies of their own over the same rigs, and the
 *   coat the player painted where a light or a few metres show it (R257, hide.ts).
 * - The large one (bull.ts) on its day's legs, in the same wet hide (wetSkin.ts).
 * - Its name on its pen (namePlates.ts), and the way to it on the park's signposts (signposts.ts).
 * - What a round does (pose.ts, hide.ts, blood.ts), and where one goes that meets no body (strikes.ts); what eyes give back of your light (eyes.ts).
 */
import * as T from 'three'
import { OVER_GRATES } from '../scene/throughGrates.ts'
import { animalGaze, coatInk, setCoat, type Coat } from '../../assets/looks/brochure/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { RoundEnds } from '../../contract/breach.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { coatParts } from '../../core/data/coatMix.ts'
import { bornScale, cutKey } from '../../core/data/genes.ts'
import { EYES, NIGHT_PRINT } from '../../core/data/look.ts'
import { MOON } from '../../core/data/moon.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { CHOMP } from '../../core/data/opening.ts'
import { COMES_ROUND, wantsToLie } from '../../core/breach/nightBody.ts'
import { SPECIES } from '../../core/data/species.ts'
import { createBlood } from './blood.ts'
import { beastBones, carriedFor, cutBeast, poseBeast, type Beast, type BeastPuppet, type Carried } from './beast.ts'
import { HORNED, LONGNECK, PLATED } from './beasts.ts'
import { BONE, BONES, cutBody, type Body, type Build } from './body.ts'
import { bull, seized } from './bull.ts'
import { entryOf, type Entry } from './entry.ts'
import { createEyes, type EyePair } from './eyes.ts'
import { hide, wear, type HideUniforms } from './hide.ts'
import type { HorrorLook, MakeHorror } from './look.ts'
import { namePlates } from './namePlates.ts'
import { layBy } from './lies.ts'
import { footDown } from './footDown.ts'
import { heldFor, pose, seedOf, type Held, type Puppet } from './pose.ts'
import { jaws } from './skull.ts'
import { skyNames } from './skyNames.ts'
import { skyline } from './skyline.ts'
import { smokes } from './smoke.ts'
import { createStrikes } from './strikes.ts'
import { signposts } from './signposts.ts'
import { FRILL, PICKER, RAPTOR, RUNNER } from './species.ts'
import { BOLT, storm } from './storm.ts'
import { wetSkin } from './wetSkin.ts'

const BUILDS: Readonly<Record<string, Build>> = { 'animal.velociraptor': RAPTOR, 'animal.dilophosaurus': FRILL, 'animal.gallimimus': RUNNER, 'animal.compy': PICKER }
const BEASTS: Readonly<Record<string, Beast>> = { 'animal.stegosaurus': PLATED, 'animal.triceratops': HORNED, 'animal.diplodocus': LONGNECK }
/** Whose bodies are bred, and so come in kinds of their own (own.ts); the small ones are nobody's. */
const KIND: Readonly<Record<string, SpeciesId | undefined>> = Object.fromEntries(Object.values(SPECIES).map((s) => [s.asset, s.id]))
/** Past the fog (storm.ts, `far`) nothing of a body is drawn but what is nearer than its middle. */
const FOG_METRES = 26
/** The flock stops feeding and looks at you from this near; it runs when the rules say. */
const NOTICES_METRES = 15
/** How large the dark place is where a round went in: metres on a hunter with hips at 0.88, and a share of a large one's hips' height. */
const WOUND = { hunter: 0.075, /** R423: in a foot or a tail it goes round the limb. */ limb: 0.12, large: 0.085 } as const
/** The clips a scene stages against somebody, whose reach is the day's animal's. */
const TOUCHING = /^(save|struggle|seize)/
/** Where the raptor waits on the control room's desk: metres up, toward you, along it, and its body's turn from facing you. */
const PERCH = { height: 0.92, near: 0.1, along: -0.35, turn: 1.15 } as const
/** Eyes: seen to this many metres; how narrow the light you carry must be on them; what they show at its edge. */
const EYESHINE = {
  metres: 34, fromMetres: 2.6, spread: 24, least: 0.1, ink: new T.Color(0.68, 0.66, 0.36),
  /** R438, in the lamps of his train: `wide`, metres across for each metre off: no less than a point of the picture. */
  train: { metres: 125, fades: 0.2, wide: 0.011, ink: new T.Color(1, 0.93, 0.55) },
} as const

/** So near a grate's middle, metres, some of the longest of them is over it. */
const NEAR_GRATE = 9

interface Hunter {
  readonly asset: string
  /** The day's feet, both, to be read where they stand. */
  readonly foot: T.InstancedMesh | undefined
  readonly body: Body
  readonly mesh: T.SkinnedMesh
  readonly bones: readonly T.Bone[]
  readonly own: HideUniforms
  readonly material: T.ShaderMaterial
  /** The skull and its jaw, where they are pieces of their own. */
  readonly head: T.Mesh | null
  readonly jaw: T.Mesh | null
  /** Over its eyes while it sleeps. */
  readonly lids: T.Mesh | null
}
/** A plant-eater of the large kinds, drawn by its own skin. */
interface Grazer {
  readonly body: Body<Beast>
  readonly mesh: T.SkinnedMesh
  readonly own: HideUniforms
  readonly material: T.ShaderMaterial
  readonly held: Carried
}

export const makeHorror: MakeHorror = (stage) => {
  const { camera, root, viewport, still } = stage
  const world = new T.Group()
  world.name = 'horror'
  root.add(world)
  const weather = storm(stage)
  const press = { night: true, stock: wetSkin() }
  const [cloth, spilt] = [wetSkin('cloth'), wetSkin('blood')]
  const eyes = createEyes(viewport)
  const stainHide = hide(0x000000)
  const blood = createBlood(stainHide.material)
  const strikes = createStrikes(stainHide.material)
  const plates = stage.pens ? namePlates(still, stage.pens, stage.scenery.namesBelow, stage.renderer) : null
  const signs = stage.scenery.signposts ? signposts(stage.scenery.signposts, stage.scenery.penSigns) : null
  const smoke = stage.scenery.smoke?.length ? smokes(stage.scenery.smoke) : null
  const built = stage.scenery.skyline ? skyline(stage.scenery.skyline, viewport) : null
  const names = stage.scenery.gateNames?.length ? skyNames(stage.scenery.gateNames, weather.ground.height) : null
  world.add(eyes.object, blood.object, strikes.object, ...(smoke ? [smoke.object] : []), ...(names ? [names.object] : []), ...(built ? [built.object] : []), ...(plates ? [plates.object] : []), ...(signs ? [signs.object] : []))

  const cut = new Map<string, Body>()
  const cutBeasts = new Map<string, Body<Beast>>()
  const hunters = new WeakMap<AssetInstance, Hunter>()
  const all: Hunter[] = []
  const grazers = new Map<string, Grazer>()
  const bulls = new WeakMap<AssetInstance, ReturnType<typeof bull>>()
  const held = new Map<string, Held>()
  const wounds = new Map<string, T.Vector4[]>()
  /** When a round last met each animal, on the screen's clock. */
  const hitAt = new Map<string, number>()
  const met = new Set<string>()
  /** The rounds already shown: a frame drawn twice shows each once. */
  const flown = new WeakSet<object>()
  /** R423: by which line a round came to each animal it has just met, till that is drawn. */
  const lines = new Map<string, Pick<RoundEnds, 'from' | 'at'>>()
  /** The dark place on a skull, which has a skin of its own: a flat bead, a metre across. */
  const spot = new T.IcosahedronGeometry(1, 1).scale(1, 1, 0.7)
  spot.setAttribute('flesh', new T.Float32BufferAttribute(Array.from({ length: spot.attributes.position!.count }, () => [0.075, 0.012, 0.01, 0.55]).flat(), 4))
  spot.setAttribute('mark', new T.Float32BufferAttribute(Array.from({ length: spot.attributes.position!.count }, () => 0), 1))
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
  /** R402: which way the shadows of the lightning that stands over the land lie: across his look as it struck, or they are too short to him to be seen. Null: none stands. */
  let thrown: number | null = null
  /** The ground under a hunter's hips, which on a fallen one is not where it stood. */
  const under = new T.Object3D()
  const desk = still.find((e) => e.asset === 'bunker.console')

  /** Drawn by itself, wherever the frame says. */
  const put = (o: T.Object3D): void => {
    o.matrixAutoUpdate = false
    o.frustumCulled = false
    o.visible = false
    world.add(o)
  }
  /** Each bone's matrix is the whole of its way from the cut to the frame, in the animal's own space (pose.ts, beast.ts). */
  const skinned = (geometry: T.BufferGeometry, material: T.Material, count: number): T.SkinnedMesh => {
    const bones = Array.from({ length: count }, () => new T.Bone())
    const mesh = new T.SkinnedMesh(geometry, material)
    mesh.bindMode = T.DetachedBindMode
    mesh.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4())
    put(mesh)
    return mesh
  }

  const hunterOf = (instance: AssetInstance, { asset, traits }: EntityView): Hunter => {
    let d = hunters.get(instance)
    if (d) return d
    // Two that are cut alike share a skin; one of its own has its own.
    const kind = KIND[asset], as = asset + cutKey(traits)
    let body = cut.get(as)
    if (!body) cut.set(as, (body = cutBody(BUILDS[asset]!, kind && { kind, look: traits })))
    const { material, own } = hide(body.build.mark.ink)
    if (kind) wear(own, kind, traits)
    const mesh = skinned(body.geometry, material, BONES)
    const { head, jaw, lids } = body.build.skull ? jaws(press, false, asset === 'animal.dilophosaurus', traits) : { head: null, jaw: null, lids: null }
    if (head) put(head)
    // Whose it is, for whoever asks a drawn beast something (tools/actors/drawnBody.ts).
    for (const o of [mesh, head, jaw]) if (o) o.userData.of = instance.root
    // The day's legs are drawn in pairs, thigh, shin and foot.
    const pairsOf: T.InstancedMesh[] = []
    instance.root.traverse((o) => void ((o as T.InstancedMesh).isInstancedMesh && pairsOf.push(o as T.InstancedMesh)))
    hunters.set(instance, (d = { asset, body, mesh, bones: mesh.skeleton.bones, own, material, head, jaw, lids, foot: pairsOf[2] }))
    all.push(d)
    return d
  }

  /** The day's rig as it stands posed, in its root's own frame. */
  const puppetOf = (instance: AssetInstance, { asset, foot: last }: Hunter, build: Build): Puppet => {
    const r = instance.root
    r.updateMatrixWorld(true)
    inverse.copy(r.matrixWorld).invert()
    const skull = (r.getObjectByName('skull') ?? r.getObjectByName('head'))!
    const trunk = r.getObjectByName('neck')?.parent ?? skull.parent!
    const local = (o: T.Object3D, x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(inverse)
    const turn = (o: T.Object3D) => {
      const q = new T.Quaternion()
      im.multiplyMatrices(inverse, o.matrixWorld).decompose(new T.Vector3(), q, new T.Vector3())
      return q
    }
    const eyes = Object.hasOwn(EYES.assets, asset) ? animalGaze(asset as keyof typeof EYES.assets, r) : null
    const feet = [1, 0].map((i) => {
      if (!last) return new T.Vector3((i ? 1 : -1) * build.hipX, 0, 0)
      last.getMatrixAt(i, im)
      return new T.Vector3(0, ...(build.gentle ? ([0, 0.1] as const) : ([-0.16, 0.11] as const))).applyMatrix4(im).applyMatrix4(last.matrixWorld).applyMatrix4(inverse)
    })
    // The left first, whichever way the kit's sides run.
    if (feet[0]!.x < feet[1]!.x) feet.reverse()
    return {
      hip: local(trunk, 0, 0, 0),
      trunk: turn(trunk),
      eyes: eyes ? eyes.left.clone().add(eyes.right).multiplyScalar(0.5).applyMatrix4(inverse) : local(skull, 0, 0.03, 0.1),
      skull: turn(skull),
      gape: r.getObjectByName('mandible')?.rotation.x ?? 0,
      feet: [feet[0]!, feet[1]!],
    }
  }

  /** The coat the player gave it by day, or the two it hatched in, on its own hide (R257, R278), and its kind's mark in the same paint, or in the kind's own. */
  const ink = new T.Color()
  const worn = (key: string): string | undefined => view?.coats?.[key] ?? (globalThis as { __fpCoats?: FirstPersonView['coats'] }).__fpCoats?.[key]
  const dye = (key: string, own: HideUniforms, mark: number): void => {
    const { body, back } = coatParts(worn(key))
    const put = (to: T.Vector4, name: string | null): boolean => {
      const known = name !== null && Object.hasOwn(coatInk, name)
      if (known) ink.setHex(parseInt(coatInk[name as Coat].slice(1), 16), T.LinearSRGBColorSpace)
      to.set(ink.r, ink.g, ink.b, known ? 1 : 0)
      return known
    }
    own.markInk.value.setHex(mark, T.LinearSRGBColorSpace)
    if (put(own.dye.value, body)) own.markInk.value.copy(ink).multiplyScalar(0.62)
    put(own.dyeBack.value, back)
  }

  /** A day's mesh in the wet hide. The fog's far silhouettes swap materials in and out, so it is put on every frame. */
  const dressed = (stock: T.Material) => (o: T.Object3D): void => {
    if (o instanceof T.Mesh && o.geometry.hasAttribute('paint')) o.material = stock
  }
  const [dress, clothe, bleed] = [dressed(press.stock), dressed(cloth), dressed(spilt)]
  /** Whoever is about a grate that something stands on is drawn once more, as its light sees him (scene/throughGrates.ts); all others are spared that. */
  const overGrates = (o: T.Object3D | null, at: T.Vector3): void => {
    const near = view?.grates?.some((g) => g.shut > 0 && Math.hypot(g.at.x - at.x, g.at.z - at.z) < NEAR_GRATE) === true
    o?.traverse((x) => (near ? x.layers.enable(OVER_GRATES) : x.layers.disable(OVER_GRATES)))
  }

  /** It gives on the side a round has met it from. */
  const jolted = (e: EntityView, instance: AssetInstance): void => {
    const to = p.copy(camera.position).applyMatrix4(inverse.copy(instance.root.matrixWorld).invert()), h = held.get(e.key) ?? grazers.get(e.key)?.held
    if (h) h.hit = { at: now, side: Math.sign(to.x) || 1 }
  }
  /**
   * R423: where the round went in, on the skin as this frame has it, dust and dark fly off it, and the dark stays there: on its hide, or on the skull that is set on it. (Until then a place was thought of for it on the
   * flank he saw, whichever part of it he had shot: "the sights were NOT on it", far-11.) `radius`: how large it is on that hide, metres.
   */
  const wound = (key: string, mesh: T.SkinnedMesh, skull: T.Mesh | null, radius: number, floor: number): void => {
    const line = lines.get(key)
    if (!line) return
    lines.delete(key)
    const seed = seedOf(`${key}${line.at.x}`), from = new T.Vector3(line.from.x, line.from.y, line.from.z), way = new T.Vector3(line.at.x, line.at.y, line.at.z).sub(from).normalize()
    const hide_ = entryOf(mesh, from, way), head = skull && skull.visible ? entryOf(skull, from, way) : null, near = (m: Entry): number => new T.Vector3().subVectors(m.at, from).addScaledVector(way, -m.metres).length()
    // On the skull where the line meets that first, or goes nearer by it.
    const onSkull = head !== null && (near(head) < 1e-3 ? near(hide_) > 1e-3 || head.metres < hide_.metres : near(head) < near(hide_)), { at, cut } = onSkull ? head : hide_
    if (onSkull) {
      const mark = new T.Mesh(spot, stainHide.material)
      mark.name = 'mark'
      mark.position.copy(cut)
      mark.scale.setScalar(0.022 / Math.max(1e-6, skull!.matrixWorld.getMaxScaleOnAxis()))
      skull!.add(mark)
    } else {
      const list = wounds.get(key) ?? [], place = new T.Vector4(cut.x, cut.y, cut.z, radius)
      wounds.set(key, list)
      if (list.length < 3) list.push(place)
      else list[2] = place
    }
    strikes.off(at, camera.position, way, seed, now)
    blood.burst(at, way.clone().setY(0).normalize(), floor, seed, now)
  }

  const look: HorrorLook = {
    // Today's red spray and the shot's red streak are not drawn: a round is a flash, a noise and what it does to a body, or to what it goes into (strikes.ts).
    entities: (list) => list.filter((e) => e.asset !== 'fx.blood' && e.asset !== 'fx.tracer'),
    begin(v, seconds) {
      view = v
      now = seconds
      looking = new Set(v.glints.map((g) => g.key))
      struck = new Set(v.struck ?? [])
      for (const key of met) if (!struck.has(key)) met.delete(key)
      for (const [i, ends] of (v.flights ?? []).entries()) if (!flown.has(ends)) {
        flown.add(ends)
        if (ends.of !== undefined) lines.set(ends.of === 'headline' ? ends.of : `actor:${ends.of}`, ends)
        strikes.flown(ends, seedOf(`${ends.at.x}|${ends.at.z}|${i}`), seconds, v.rain, v.hands?.raised ?? 0)
      }
      pairs = []
      weather.clear()
      thrown = (view?.sky ?? 0) <= 0 ? null : (thrown ?? view!.camera.yaw + Math.PI / 2 - BOLT.toHim)
      for (const d of all) {
        d.mesh.visible = false
        if (d.head) d.head.visible = false
      }
      for (const g of grazers.values()) g.mesh.visible = false
      camera.getWorldDirection(ahead)
    },
    animal(e, instance) {
      const r = instance.root
      const build = BUILDS[e.asset]
      const beast = BEASTS[e.asset]
      const [width, , length] = assetSpec(e.asset).size
      const metres = r.position.distanceTo(camera.position)
      const seen = metres < FOG_METRES + NIGHT_PRINT.overMetres * (view?.over ?? 0) + length * e.scale * 0.61
      const hip = build?.hip ?? beast?.hip ?? assetSpec(e.asset).size[1] * 0.5
      if (struck.has(e.key) && !met.has(e.key)) {
        met.add(e.key)
        hitAt.set(e.key, now)
        r.updateMatrixWorld(true)
        jolted(e, instance)
        // A night that does not say where its rounds go: at its middle.
        if (!lines.has(e.key)) lines.set(e.key, { from: camera.position.clone(), at: r.position.clone().setY(r.position.y + hip * e.scale) })
      }
      // Out in the fog it is not drawn, and no more is what flies off it.
      if (!seen) lines.delete(e.key)
      if (build) {
        // The opening's small one hangs in the large one's jaws by the day's own rig.
        const caught = e.key === 'opening:small' && view?.opening?.bite
        if (caught && e.asset === 'animal.gallimimus') seized(instance, view!.opening!.bite!.seconds - CHOMP.biteSeconds)
        hunt(caught ? { ...e, clip: 'seize' } : e, instance, build, seen)
      } else if (beast) graze(e, instance, beast, seen)
      else {
        r.visible = seen
        if (!seen) return
        if (e.asset === 'animal.apex') {
          let b = bulls.get(instance)
          if (!b) bulls.set(instance, (b = bull(r, press, e.traits)))
          const bite = e.key === 'opening:large' && view?.opening?.bite ? view.opening.bite.seconds - CHOMP.biteSeconds : undefined
          b(e, now, now - (hitAt.get(e.key) ?? -Infinity), 6 * seedOf(e.key), bite, (view?.guardSave?.by ?? view?.intercept?.by) === e.key)
          if (e.over?.foot) footDown(instance, e.over.foot)
        }
        r.traverseVisible(dress)
        overGrates(r, r.position)
        const line = lines.get(e.key)
        if (line) {
          lines.delete(e.key)
          const at = new T.Vector3(line.at.x, line.at.y, line.at.z), way = at.clone().sub(p.set(line.from.x, line.from.y, line.from.z)).normalize(), seed = seedOf(`${e.key}${line.at.x}`)
          strikes.off(at, camera.position, way, seed, now)
          blood.burst(at, way.setY(0).normalize(), r.position.y, seed, now)
        }
      }
      // R402: by lightning, from over the high land, each throws its shadow however far off it is.
      if (seen && metres < (thrown !== null ? 150 : view?.moon || view?.opening ? 40 : 16) && r.position.y - weather.ground.height(r.position.x, r.position.z) < 0.4 && e.scale > 0) weather.shade(build ? under : r, width * e.scale, length * e.scale * 0.52, thrown !== null ? { half: Math.min(9, assetSpec(e.asset).size[1] * e.scale * BOLT.long), way: thrown, wide: BOLT.wide } : view?.moon ? { half: (assetSpec(e.asset).size[1] * e.scale * MOON.high.along) / MOON.high.up / 2, way: view.moon.yaw, wide: 0.3 } : undefined)
      trail(e, r, hip, seen)
    },
    person: (e, instance) => {
      instance.root.traverseVisible(e.asset === 'prop.fall' ? bleed : clothe)
      overGrates(instance.root, instance.root.position)
    },
    struck: () => true,
    gazes: () => [],
    lamps: weather.lamps,
    light: weather.light,
    frame(at) {
      weather.frame(at)
      smoke?.frame(camera.position, now, view?.room?.below === true)
      built?.frame(view?.room?.below === true || (view?.town !== undefined && view.way?.leaving !== undefined))
      // R355: nor once he is out by the town's gate, where they are for whoever is within.
      names?.frame(camera.position, now, view?.room?.below === true || view?.town !== undefined && view.way?.leaving !== undefined)
      eyes.set(pairs)
      blood.frame(now)
      strikes.frame(now)
    },
    ...(weather.grade ? { grade: weather.grade } : {}),
    dispose() {
      world.removeFromParent()
      weather.dispose()
      plates?.dispose()
      signs?.dispose()
      smoke?.dispose()
      built?.dispose()
      names?.dispose()
      eyes.dispose()
      blood.dispose()
      strikes.dispose()
      stainHide.material.dispose()
      spot.dispose()
      press.stock.dispose()
      cloth.dispose()
      spilt.dispose()
      for (const d of all) {
        d.material.dispose()
        d.mesh.skeleton.dispose()
        d.head?.geometry.dispose()
        d.jaw?.geometry.dispose()
      }
      for (const g of grazers.values()) {
        g.material.dispose()
        g.mesh.skeleton.dispose()
      }
      for (const b of [...cut.values(), ...cutBeasts.values()]) b.geometry.dispose()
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
    const d = hunterOf(instance, e)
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
    pose(d.body, d.bones, h, e, puppet, frame, camera.position, looking.has(e.key) || /* R381 */ e.key.startsWith('dear:') || (build.gentle === true && e.clip !== 'eat' && frame.position.distanceTo(camera.position) < NOTICES_METRES) || e.key === 'opening:raptor' || (e.key === 'opening:large' && e.clip === 'watch'), now, view?.prowls?.[e.key], weather.ground.height, view?.hands?.seconds)
    under.position.setFromMatrixPosition(im.multiplyMatrices(frame.matrixWorld, d.bones[BONE.pelvis]!.matrixWorld).multiply(new T.Matrix4().setPosition(d.body.bind[BONE.pelvis]!)))
    under.rotation.copy(frame.rotation)
    // One the rules have laid lies on its own ground already (Actor.rests).
    if (e.clip === 'death' && e.tilt === undefined) {
      const by = layBy(r.position, r.position.y, under.position, weather.ground.height)
      p.set(by.x, by.y, by.z).multiplyScalar(h.follow)
      frame.position.add(p)
      under.position.add(p)
      frame.updateMatrixWorld(true)
    }
    d.mesh.matrix.copy(frame.matrixWorld)
    d.mesh.matrixWorld.copy(frame.matrixWorld)
    d.mesh.visible = true
    overGrates(d.mesh, frame.position)
    overGrates(d.head, frame.position)
    dye(e.key, d.own, build.mark.ink)
    if (d.head) setCoat({ root: d.head }, worn(e.key))
    headAt.multiplyMatrices(frame.matrixWorld, d.bones[BONE.head]!.matrixWorld)
    if (d.head && d.jaw && build.skull) {
      // The skull on its hinge: the bone's matrix carries the cut's own space, so back to the hinge first.
      const hinge = d.body.bind[BONE.head]!
      d.head.visible = true
      d.head.matrix.copy(headAt).multiply(im.makeTranslation(hinge.x + build.skull.at[0], hinge.y + build.skull.at[1], hinge.z + build.skull.at[2])).scale(p.set(...build.skull.scale))
      d.head.matrixWorldNeedsUpdate = true
      d.jaw.rotation.x = 0.004 + h.gape
      // The first of it to wake.
      d.lids!.visible = e.clip === 'sleep' && h.asleep > 0.6 && (e.headUp ?? 0) < 0.2
    }
    if (lines.has(e.key)) {
      d.head?.updateMatrixWorld(true)
      wound(e.key, d.mesh, d.head, (e.hurt === undefined ? WOUND.hunter : WOUND.limb) * (build.hip / 0.88), r.position.y)
    }
    const marks = wounds.get(e.key)
    d.own.wounds.value.forEach((w, i) => (marks?.[i] ? w.copy(marks[i]!) : w.set(0, 0, 0, 0)))
    if (!build.gentle && e.clip !== 'death' && e.clip !== 'sleep' && e.clip !== 'dartFall') shine(d, h, headAt, frame.position.distanceTo(camera.position), e.key)
  }

  /** A plant-eater of the large kinds in its own skin: the day's rig read, then put out of sight. */
  function graze(e: EntityView, instance: AssetInstance, build: Beast, seen: boolean): void {
    const r = instance.root
    let g = grazers.get(e.key)
    if (!g) {
      const kind = KIND[e.asset]!, as = e.asset + cutKey(e.traits)
      let body = cutBeasts.get(as)
      if (!body) cutBeasts.set(as, (body = cutBeast(build, { kind, look: e.traits })))
      const { material, own } = hide(build.markInk)
      wear(own, kind, e.traits)
      grazers.set(e.key, (g = { body, material, own, mesh: skinned(body.geometry, material, beastBones(build).count), held: carriedFor(e.key) }))
      g.mesh.userData.of = instance.root
    }
    if (!seen) {
      r.visible = false
      g.held.last = -1
      return
    }
    r.visible = true
    r.updateMatrixWorld(true)
    const puppet = beastPuppetOf(r)
    r.visible = false
    frame.position.copy(r.position)
    frame.quaternion.copy(r.quaternion)
    frame.scale.copy(r.scale)
    frame.updateMatrixWorld(true)
    poseBeast(g.body, g.mesh.skeleton.bones, g.held, e, puppet, frame, camera.position, now)
    g.mesh.matrix.copy(frame.matrixWorld)
    g.mesh.matrixWorld.copy(frame.matrixWorld)
    g.mesh.visible = true
    overGrates(g.mesh, frame.position)
    // On a flank as broad as a door it is a small dark place, where it went in.
    if (lines.has(e.key)) wound(e.key, g.mesh, null, WOUND.large * build.hip, r.position.y)
    const marks = wounds.get(e.key)
    g.own.wounds.value.forEach((w, i) => (marks?.[i] ? w.copy(marks[i]!) : w.set(0, 0, 0, 0)))
    dye(e.key, g.own, build.markInk)
  }

  /** The day's rig of a large plant-eater as it stands posed, in its root's own frame (herbivores.ts names its parts). */
  function beastPuppetOf(r: T.Object3D): BeastPuppet {
    inverse.copy(r.matrixWorld).invert()
    const part = (name: string) => r.getObjectByName(name)!
    const [neck, head, tail, feet] = [part('neck'), part('head'), part('tail'), part('feet') as T.InstancedMesh]
    const of = (o: T.Object3D) => {
      const [at, turn] = [new T.Vector3(), new T.Quaternion()]
      im.multiplyMatrices(inverse, o.matrixWorld).decompose(at, turn, new T.Vector3())
      return { at, turn }
    }
    const [trunk, skull] = [of(neck.parent!), of(head)]
    const joints = (o: T.Object3D): T.Matrix4[] | null => (o.userData.joints as T.Matrix4[] | undefined)?.map((j) => new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld).multiply(j)) ?? null
    return {
      hip: trunk.at,
      trunk: trunk.turn,
      head: skull.at,
      skull: skull.turn,
      tail: of(tail).turn,
      feet: Array.from({ length: 4 }, (_, i) => {
        const [at, turn] = [new T.Vector3(), new T.Quaternion()]
        feet.getMatrixAt(i, im)
        new T.Matrix4().multiplyMatrices(inverse, feet.matrixWorld).multiply(im).decompose(at, turn, new T.Vector3())
        return { at, turn }
      }),
      neckJoints: joints(neck),
      tailJoints: joints(tail),
    }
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
    const size1 = r.scale.y || 1
    // Near him the rules say how it lies, so that it is never through what stands beside it (animals/standClear.ts).
    const laid = h.follow === 0 ? e.lies : undefined
    const want = e.over !== undefined ? r.rotation.y : laid ?? (h.follow === 0 && e.clip !== 'leap' && e.clip !== 'attack' ? wantsToLie(r.rotation.y, { x: h.velocity.x / size1, z: h.velocity.z / size1 }) : r.rotation.y)
    if (Number.isNaN(h.heading) || h.last < 0 || dt > 0.6 || e.over !== undefined) h.heading = want
    else h.heading += Math.atan2(Math.sin(want - h.heading), Math.cos(want - h.heading)) * (1 - Math.exp(-dt * (h.follow > 0 || laid !== undefined ? 24 : COMES_ROUND.body)))
    frame.position.copy(r.position)
    frame.rotation.set(r.rotation.x, h.heading, r.rotation.z, 'YXZ')
    const size = e.clip !== null && TOUCHING.test(e.clip) ? 1 / bornScale(e.traits) : build.grow
    h.grown = h.last < 0 ? size : h.grown + (size - h.grown) * (1 - Math.exp(-dt * 6))
    frame.scale.copy(r.scale).multiplyScalar(h.grown)
    if (e.key === 'opening:raptor' && desk && e.over === undefined && view?.opening?.unsaid !== true) {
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
  function shine(d: Hunter, h: Held, head: T.Matrix4, metres: number, key: string): void {
    // R438: in the front seat of his coaster it is not what he carries that is on them but the lamps of the train, and those reach far.
    const train = view?.rides?.seat !== undefined && looking.has(key)
    if (metres > (train ? EYESHINE.train.metres : EYESHINE.metres) || metres < EYESHINE.fromMetres) return
    const { build, bind } = d.body
    const at = (side: number) => new T.Vector3(side * build.eye[0], bind[BONE.head]!.y + build.eye[1], bind[BONE.head]!.z + build.eye[2]).applyMatrix4(head)
    const left = at(1)
    const right = at(-1)
    const toYou = p.copy(camera.position).sub(left).normalize()
    // Its eyes are on the sides of its head: turned to study you, one is on you and the other is not.
    const seen = (side: number) => Math.max(0, new T.Vector3(side * 0.88, 0.05, 0.47).transformDirection(head).dot(toYou) - 0.12) / 0.88
    const every = 5.5 + 5 * h.seed
    if ((now / every + h.seed * 9) % 1 < 0.13 / every) return
    if (train) {
      const back = 1 - EYESHINE.train.fades * Math.min(1, metres / EYESHINE.train.metres)
      return void pairs.push({ left, right, light: [back, back], ink: EYESHINE.train.ink, size: Math.max(build.eye[3] * 1.6, metres * EYESHINE.train.wide) })
    }
    const beam = Math.max(0, -toYou.dot(ahead))
    const light = EYESHINE.least + (1 - EYESHINE.least) * Math.exp(-(1 - beam) * EYESHINE.spread)
    const far = 1 - 0.72 * Math.min(1, Math.max(0, (metres - 8) / (EYESHINE.metres - 8)))
    const back = light * far
    pairs.push({ left, right, light: [back * Math.sqrt(seen(1)), back * Math.sqrt(seen(-1))], ink: EYESHINE.ink, size: build.eye[3] * 1.6 })
  }
  return look
}
