/**
 * The breach's light and ink (docs/art/looks/brochure.md, "Using the look in a scene"). The picked
 * look's own assets draw with its stock (`lookStock('breach')`), which lights and inks itself; each
 * frame the scene hands it the lamps, the fog, the eye light, the viewport and the time. Every other
 * material in the first-person scene (the retired stand-ins) is lit and inked by the same
 * model with the same lamps: ambient plus one Lambert term, sixteen lamps with the
 * look's short falloff (white, or red for a negative power), the eye's light, the lamps' glow in
 * the air, the look's wall wear, lamp highlights on wet ground; then the copier's grey with signal
 * red the one colour kept, the radial fog into the black and its low bank of mist, the darker edge,
 * RGB555 with a 4x4 ordered Bayer threshold, and vertices snapped to the frame's pixel grid. Both
 * write display values; print.ts puts the frame on the canvas.
 *
 * The scene holds no three.js light, fog or environment in the breach, so no light ever changes the
 * program of a material (a change recompiles every material: a minute in software GL).
 *
 * Stand-in materials are patched on clones, so an asset's own materials never change for another
 * screen. Other shader materials (the rain, an effect) are left as they are.
 */
import * as T from 'three'
import { lookStock, worldLights, lampSlots, lightGLSL, fogGLSL, nightDefaults, type Light } from '../../assets/looks/brochure/index.ts'
import { assetLights } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, GrateView, LampView } from '../../contract/view.ts'
import { CLOSED_CENTER, DRESSING, HAND_LAMP, HELD_LIGHT, MUZZLE_FLASH, NIGHT_PRINT, PISTOL_HELD, REFLECTIVE, WET_GROUND } from '../../core/data/look.ts'
import { ROOM_ART } from '../../core/data/roomArt.ts'
import { TERMINAL } from '../../core/data/terminal.ts'
import { LAND_LOOK } from '../../core/data/land.ts'
import { rainfall } from '../../gfx/lighting.ts'
import type { BriefLight } from './brief.ts'
import { GRATES } from './throughGrates.ts'
import type { HandLamp } from './marks.ts'
import type { HorrorFrame, HorrorLook } from '../horror/look.ts'
import type { Bounds } from '../../core/geom/vec2.ts'

const P = NIGHT_PRINT
const f = (n: number) => n.toFixed(4)
const v3 = (v: readonly number[]) => `vec3(${v.map(f).join(',')})`

export interface NightLight {
  /** Lights and inks every stand-in material under `root`, which draws `asset`, by the look's model; hides any three.js light in it. */
  apply(root: T.Object3D, asset: string): void
  /** This frame's lamps (the brief lights first, then the lit lamps, the lights the moving things carry and the scenery's nearest `eye`, up to the slots), for the stock and the stand-ins alike. */
  frame(lamps: readonly LampView[], brief: readonly BriefLight[], eye: T.Vector3, time: number, moving?: readonly Light[], more?: NightFrame): void
  /** The lights the scenery carries (entityLights), in the world. */
  readonly carried: readonly Light[]
  dispose(): void
}

/**
 * R102 (docs/art/looks/brochure.md "Night light R102"): what else a frame tells the light. `interior`: the
 * opening's room and tunnel, which keep their paper print (R153, 2026-12-19: `held`, the carried flare's tip, went
 * with the flares).
 */
export interface NightFrame {
  readonly interior?: boolean
  /** Branch home/room-art: the eye is under the ground, in a keeper's tunnel or room (ROOM_ART.light): only lights down there. */
  readonly below?: boolean
  /** And in the room itself: the lamps down its tunnels, shut behind their doors, give up their slots to the room's own. */
  readonly inRoom?: boolean
  /** In a tunnel, its door shut: the ground of the room behind it (RoomView.behindDoor). Its red alarm lay in the tunnel's gutters like blood (playtest two-4, 1509). */
  readonly behindDoor?: Bounds
  /** R371: what of their current the lamps down there have left (RoomView.current). */
  readonly current?: number
  /** R447: how far his eyes are used to a terminal's glass (RoomView.dazed). */
  readonly dazed?: number
  /** The eye is under a house's roof (FirstPersonView.roofed). */
  readonly roofed?: boolean
  /** The eye is in a keepers' tunnel, a covered cut of the land (FirstPersonView.covered): its lamps and what he carries are all the light. */
  readonly covered?: boolean
  /** The iron grates near him (FirstPersonView.grates): in a tunnel what comes in by one from no one side is a weak cold lamp under it. */
  readonly grates?: readonly GrateView[]
  /** Look round eighteen: the muzzle's flash this frame, 0 to 1 (brief.ts createMuzzleFlash, MUZZLE_FLASH). */
  readonly flash?: number
  /** The land world (LAND_LOOK): the height of the feet, which the low mist lies at. Absent: the flat night. */
  readonly feet?: number
  /** The land world: the height of the ground at a place, which says what light is under it. Absent: level at 0. */
  readonly ground?: (x: number, z: number) => number
  /** A look's own lamps and light over the night's (src/game/horror/look.ts); none today. */
  readonly look?: Pick<HorrorLook, 'lamps' | 'light'> & { readonly at: HorrorFrame }
}

/** Look round eighteen (MUZZLE_FLASH): the eye's light and the fog's near edge with the flash at `k`, 0 the night's own. */
export function flashLight(k: number): { eye: { power: number; spread: number; by: number }; fog: { near: number } } {
  const E = nightDefaults.eye
  const F = MUZZLE_FLASH
  const mix = (a: number, b: number) => a + (b - a) * Math.min(1, Math.max(0, k))
  return { eye: { power: mix(E.power, F.eyePower), spread: mix(E.spread, F.eyeSpread), by: mix(E.by, F.eyeBy) }, fog: { near: mix(nightDefaults.fog.near, F.fogNear) } }
}

/** The land world's own light (LAND_LOOK): the sky's, which gives a slope its shape, and the mist at the feet's height, lying in every cut. */
const landLight = (feet: number) => ({
  ambient: LAND_LOOK.ambient,
  lambert: LAND_LOOK.lambert,
  mist: { height: feet + LAND_LOOK.mist.over, strength: LAND_LOOK.mist.strength, from: LAND_LOOK.mist.from, by: LAND_LOOK.mist.by, pool: LAND_LOOK.mist.pool },
})

/** What every patched material reads, shared by reference. */
type Uniforms = ReturnType<typeof lookStock>['lightUniforms'] & {
  readonly lookPatina: { value: T.Texture }
}

/** A lamp on its post on the open land. Its pool was told by a light 6.07 m over the level (lights.ts `walk`), and so none on a slope had it. Its power there lights the ground at its foot as it was lit from too low down (landView.ts). */
const alongWalk = (l: LampView): boolean => l.key.startsWith('lamp:land:') || l.key.startsWith('lamp:find:') && l.key.endsWith(':post')
const WALK_POOL = 9

export function createNightLight(viewport: T.Vector2, scenery: readonly EntityView[]): NightLight {
  const shop = lookStock('breach')
  // The view already submits the stage lamps. brief.ts times the nearest broken bay.
  const carried = scenery.flatMap(e =>
    e.asset.startsWith('opening.') || e.asset === 'fence.broken' ? [] : entityLights(e))
  // R102: each banner's torch under its banner, in the world (dressing.ts bannerPosts), lit but for its dip.
  const banners = scenery.filter((e) => e.key.startsWith('banner:')).map((e) => {
    posed.position.set(e.at.x, e.at.y, e.at.z)
    posed.rotation.set(0, e.facing, 0)
    posed.scale.setScalar(e.scale)
    return { light: worldLights(posed, [[...DRESSING.banner.light, undefined, 'torch']])[0]!, index: Number(e.key.slice('banner:'.length)) }
  })
  const patina = shop.maps.patina
  if (!patina) throw new Error("the look's breach stock has no wall wear")
  const uniforms: Uniforms = {
    ...shop.lightUniforms,
    lookPatina: { value: patina },
  }
  const patched = new Map<string, T.Material>()
  const clones = new Set<T.Material>()

  const hidden = new T.MeshBasicMaterial({ visible: false })
  clones.add(hidden)
  const ownStock = new Set<T.Material | undefined>([shop.stock, shop.fades, shop.shadow])

  // Look round twenty-four (HELD_LIGHT): the held pieces draw with the look's own stock lit by the nearest few lamps, its
  // uniforms shared with the stock's.
  const heldStock = shop.stock.clone()
  heldStock.uniforms = shop.stock.uniforms
  heldStock.defines = { ...shop.stock.defines, LOOK_HELD: HELD_LIGHT.lamps }
  clones.add(heldStock)
  // Look round thirty, step 5: the pistol in hand toned down (PISTOL_HELD.tone), so the eye goes to the dark first; round
  // thirty-one, step 6: and the hands, whose white glove drew the eye in every pistol frame.
  const heldTone = shop.stock.clone()
  heldTone.uniforms = shop.stock.uniforms
  heldTone.defines = { ...heldStock.defines, LOOK_HELD_TONE: PISTOL_HELD.tone.toFixed(3) }
  clones.add(heldTone)
  const patch = (material: T.Material, asset: string): T.Material => {
    if (material === shop.stock && (asset === 'fp.pistol' || asset === 'fp.hands') && HELD_LIGHT.lamps < lampSlots) return heldTone
    if (material === shop.stock && asset.startsWith('fp.') && HELD_LIGHT.lamps < lampSlots) return heldStock
    if (ownStock.has(material)) return material
    // A stand-in's glow in the air or pool on the ground, drawn by adding light: the look's lamp model
    // lights the surfaces and the far lights (points.ts) show the lamp, so it goes (R57: no glow halo).
    // A brief effect keeps its own, printed below.
    const added = material.blending === T.AdditiveBlending
    if (added && !asset.startsWith('fx.')) return hidden
    if (material instanceof T.ShaderMaterial) return inkCopy(material)
    const lit = material instanceof T.MeshStandardMaterial || material instanceof T.MeshLambertMaterial || material instanceof T.MeshPhongMaterial || material instanceof T.MeshToonMaterial
    const basic = material instanceof T.MeshBasicMaterial || material instanceof T.LineBasicMaterial
    if (!lit && !basic) return material
    const kind: Kind = {
      lit,
      wet: lit && asset in WET_GROUND ? WET_GROUND[asset as keyof typeof WET_GROUND] : 0,
      reflect: lit && asset in REFLECTIVE ? REFLECTIVE[asset as keyof typeof REFLECTIVE] : 0,
      added,
      // Ground lies flat under the eye: snapping it would open cracks between tiles.
      snap: !asset.startsWith('ground.'),
    }
    const key = `${material.uuid}:${kind.wet}:${kind.reflect}:${kind.snap}`
    const done = patched.get(key)
    if (done) return done
    const copy = material.clone()
    copy.onBeforeCompile = material.onBeforeCompile
    copy.customProgramCacheKey = material.customProgramCacheKey
    print(copy, kind, uniforms)
    patched.set(key, copy)
    clones.add(copy)
    return copy
  }

  /**
   * An effect's own shader, its output printed in the look's ink and faded into the dark by its
   * depth. Changed in place, since the effect animates its own uniforms; effects draw only in the breach.
   */
  const inkCopy = (material: T.ShaderMaterial): T.Material => {
    if (inked.has(material)) return material
    inked.add(material)
    const own = material.onBeforeCompile
    const ownKey = material.customProgramCacheKey()
    material.customProgramCacheKey = () => `${ownKey}|night:ink`
    material.onBeforeCompile = (shader, renderer) => {
      own.call(material, shader, renderer)
      shader.uniforms.dp = uniforms.dp
      shader.fragmentShader = fogGLSL + shader.fragmentShader
      const end = shader.fragmentShader.lastIndexOf('}')
      shader.fragmentShader = `${shader.fragmentShader.slice(0, end)}${SHADER_INK}\n}`
    }
    material.needsUpdate = true
    return material
  }

  const lights: Light[] = []
  let under: { readonly at: number; readonly share: number } | null = null
  return {
    carried,
    apply(root, asset) {
      root.traverse((node) => {
        if ((node as T.Light).isLight) node.visible = false
        if (!(node instanceof T.Mesh || node instanceof T.Line)) return
        node.material = Array.isArray(node.material) ? node.material.map((m) => patch(m, asset)) : patch(node.material, asset)
      })
    },
    frame(lamps, brief, eye, time, moving = [], { interior = false, below = false, inRoom = false, behindDoor, current = 1, dazed = 0, roofed = false, covered = false, grates = [], flash = 0, feet, look, ground = () => 0 } = {}) {
      // Coming in from the rain the eye takes half a second to lose the light of the sky.
      const goes = roofed ? UNDER_ROOF.share : 0
      under = { at: time, share: under === null ? goes : under.share + (goes - under.share) * Math.min(1, Math.max(0, time - under.at) / UNDER_ROOF.seconds) }
      const flat = ([x, , z]: Light) => (x - eye.x) ** 2 + (z - eye.z) ** 2
      const cut = lamps.filter((l) => l.on && l.cut === true).map((l): Light => { const power = l.light?.power ?? P.power.walkLamp, y = l.lightY ?? 0; return l.light?.pool !== undefined ? [l.at.x, y, l.at.z, power, undefined, l.light.pool] : covered ? [l.at.x, y, l.at.z, power, undefined, 'tunnel'] : [l.at.x, y, l.at.z, power] })
      const near = covered ? [...cut, ...grates.slice(0, GRATES).map((g): Light => [g.at.x, g.roof + 0.1, g.at.z, LAND_LOOK.grate.sky * (1 - g.shut) ** 1.5, undefined, 'sky']), ...[...carried, ...moving].filter((l) => underGround(l, ground))].sort((a, b) => flat(a) - flat(b)) : lamps
        .filter((l) => l.on && l.cut !== true)
        .map((l): Light => l.light !== undefined ? [l.at.x, l.lightY ?? P.lampHeight, l.at.z, l.light.power, undefined, l.light.pool] : alongWalk(l) ? [l.at.x, l.lightY ?? P.lampHeight, l.at.z, WALK_POOL, 'walk', undefined, ...(l.tint === undefined ? [] as const : [l.tint] as const)]
          : [l.at.x, l.lightY ?? P.lampHeight, l.at.z, l.key.startsWith('lamp:station') ? P.power.stationLamp : l.way ? P.power.wayLamp : P.power.walkLamp, ...(l.tint === undefined ? [] as const : [undefined, undefined, l.tint] as const)])
        .concat(carried, lit(banners, time))
        // What moves with the frame is drawn, so its lamps light it: a shaft's, seen from over its open hatch.
        .filter((l) => underGround(l, ground) === below)
        .concat(below ? moving.filter((l) => underGround(l, ground)) : moving, below ? [] : cut)
        .filter((l) => !(inRoom && ofTunnel(l) && flat(l) > TUNNEL_SHUT_METRES ** 2))
        .filter((l) => behindDoor === undefined || ofTunnel(l) || l[0] < behindDoor.min.x || l[0] > behindDoor.max.x || l[2] < behindDoor.min.z || l[2] > behindDoor.max.z)
        .sort((a, b) => flat(a) - flat(b))
      lights.length = 0
      if (!below) for (const b of brief) lights.push([b.at.x, b.at.y, b.at.z, b.power])
      // A tunnel's far lamps are small in the frame: past the nearest few the room at its end has their slots.
      let down = 0
      lights.push(...(below ? near.filter((l) => !ofTunnel(l) || ++down <= TUNNEL_LAMPS) : near))
      lights.length = Math.min(lights.length, lampSlots)
      if (current < 1) for (const [i, l] of lights.entries()) lights[i] = [l[0], l[1], l[2], l[3] * current, l[4], l[5], l[6]] as Light
      // Nearest the eye first, so the held pieces' few (HELD_LIGHT) are the nearest; the world sums them all in any order.
      lights.sort((a, b) => (a[0] - eye.x) ** 2 + (a[1] - eye.y) ** 2 + (a[2] - eye.z) ** 2 - ((b[0] - eye.x) ** 2 + (b[1] - eye.y) ** 2 + (b[2] - eye.z) ** 2))
      const base = { ...P.lighting, ...(feet === undefined ? {} : landLight(feet)), ...(below || covered ? underLight(flash, current, dazed) : openAir(interior ? 0 : flash)), interior, roofed: under.share, current }
      shop.setLights({ ...(look ? look.light(base, look.at) : base), lamps: look ? look.lamps(lights, look.at) : lights, time, viewport: [viewport.x, viewport.y] })
    },
    dispose() {
      for (const m of clones) m.dispose()
      clones.clear()
      patched.clear()
    },
  }
}

/** R279: under a house's roof, the share of the lit air that is not between you and what the fog takes, and how long the eye takes to lose it. */
const UNDER_ROOF = { share: 0.92, seconds: 0.5 } as const

const posed = new T.Object3D()

/** A light this far under the ground over it is a keeper's tunnel's or room's; one down in a sunk pen or a gorge is not. */
const UNDER_METRES = -1
export const underGround = ([x, y, z]: readonly [number, number, number, ...unknown[]], ground: (x: number, z: number) => number): boolean => y < ground(x, z) + UNDER_METRES
/** From the room, a tunnel's lamp farther than this is behind its door. */
const TUNNEL_SHUT_METRES = 6
const ofTunnel = (l: Light): boolean => l[5] === 'tunnel' || l[5] === 'cold'
const TUNNEL_LAMPS = 6
/** The night's own air, given back on coming up (setLights keeps what it was last told), with the shot's flash at `k`. */
function openAir(k: number) {
  const { eye, fog } = flashLight(k)
  const N = nightDefaults
  return { ambient: N.ambient, lambert: N.lambert, mist: { strength: N.mist.strength }, dyed: N.dyed, eye, fog: { ...fog, bank: N.fog.bank } }
}
/** The light under the ground (ROOM_ART.light): the lamps' own, no bank of fog and no mist, a weaker light at the eye. */
function underLight(flash: number, current: number, dazed: number) {
  const { eye, fog } = flashLight(flash)
  const L = ROOM_ART.light, left = L.dark + (1 - L.dark) * current, D = TERMINAL.dark, sees = 1 - (1 - D.eyes) * dazed, air = left * (1 - (1 - D.air) * dazed)
  return { ambient: L.ambient * air, lambert: L.lambert * air, mist: { strength: 0 }, dyed: L.dyed, eye: { ...eye, power: Math.max(L.eye, eye.power - nightDefaults.eye.power + L.eye) * left * sees }, fog: { ...fog, bank: L.bank } }
}

/** The banners' torches not in their dip this moment: each dips for a moment every few seconds, out of step with the next. */
function lit(banners: readonly { light: Light; index: number }[], time: number): Light[] {
  const B = DRESSING.banner
  const dipping = (i: number) => (((time - i * B.staggerSeconds) % B.everySeconds) + B.everySeconds) % B.everySeconds < B.dipSeconds
  return banners.flatMap((b) => (dipping(b.index) ? [] : [b.light]))
}
/** Effect shaders already given the look's ink (inkCopy), for the life of the page. */
const inked = new WeakSet<T.Material>()

// Match render/entities.ts. Long static spans lay whole bays along local X.
export function entityLights(e: EntityView): Light[] {
  // R39, R79: a command center nobody sits in is shut at night, its lamps out and no arch; it is a refuge
  // found from near by the dim bar over its door, as an empty station is. The torn one keeps its own.
  const lights = e.asset === 'building.bunker' && e.clip === 'closed' ? [[...CLOSED_CENTER.shelter, 'shelter'] as Light] : assetLights(e.asset, e.clip, e.clipTime, e.variant)
  if (!lights.length) return []
  const spec = assetSpec(e.asset)
  const span = spec.pivot === 'span' && e.clip === null && e.length !== null
  const width = spec.size[0]
  const bays = span ? Math.max(1, Math.round(e.length! / width)) : 1
  const bay = (e.length ?? width) / bays
  posed.position.set(e.at.x, e.at.y, e.at.z)
  // A lamp that hangs and swings (R418) throws its light from where it is.
  posed.rotation.set(-(e.tilt ?? 0), e.facing, e.roll ?? 0, 'YXZ')
  posed.scale.set(span || e.length === null ? e.scale : e.length / width, e.scale, e.scale)
  if (!span) return worldLights(posed, lights)
  const row: Light[] = []
  // The kind (the fifth field) goes with each bay's copy, so a stretched fence breathes its dashes along its length.
  for (let i = 0; i < bays; i++)
    for (const [x, y, z, w, kind] of lights)
      row.push(kind ? [(i - (bays - 1) / 2 + x / width) * bay, y, z, w, kind] : [(i - (bays - 1) / 2 + x / width) * bay, y, z, w])
  return worldLights(posed, row)
}

// Lamps, stage lights and timed flashes already arrive via the view and brief.ts.
// Keep one result per live key. A moving tail changes even within the same clip.
// `which` says whose lights: by default those that light the scene (spill); the marks (marks.ts) ask for every fixture's.
export function createMovingLights(which: (asset: string) => boolean = (a) => MOVING_LIGHTS.has(a)): (entities: readonly EntityView[]) => Light[] {
  const memo = new Map<string, { state: string; points: Light[] }>()
  return (entities) =>
    entities.flatMap((e) => {
      if (!which(e.asset)) return []
      // A moving tail, (R102) the hand-lamp walking behind an unpowered station's shutters, and (R447) a tube that loses its picture and the spark behind it.
      const timed = e.asset === 'vehicle.helicopter' || e.asset === 'keeper.terminal' || e.asset === 'keeper.beside' || (e.asset === 'station.security' && e.clip === 'unpowered')
      const state = [e.asset, e.clip, e.variant, e.at.x, e.at.y, e.at.z, e.facing, e.scale, e.length, timed ? e.clipTime : 0, e.tilt, e.roll].join('|')
      const cached = memo.get(e.key)
      if (cached?.state === state) return cached.points
      const points = entityLights(e)
      memo.set(e.key, { state, points })
      return points
    })
}

/**
 * R102: the hand-lamp behind each unpowered station's shutters, where the station's own 'torch' light
 * is this frame (its 5 s walk), so the mark (marks.ts) sits on the lamp the cage and slots show.
 */
export function handLamps(entities: readonly EntityView[]): HandLamp[] {
  return entities.flatMap((e) =>
    e.asset === 'station.security' && e.clip === 'unpowered'
      ? entityLights(e).filter((l) => l[5] === 'torch').map(([x, y, z]) => ({ x, y, z, phase: e.at.x * HAND_LAMP.phasePerMetre }))
      : [])
}

// R214: and the town's gate, whose lamps light its way once it stands open.
const MOVING_LIGHTS = new Set(['opening.shutters', 'building.strongpoint', 'building.bunker', 'vehicle.helicopter', 'relay.box', 'station.ammo', 'station.security', 'gate.containment', 'keeper.terminal', 'keeper.beside',
  // The keepers' lamps, drawn with the zone you are under (home/rooms).
  'keeper.lamp', 'keeper.along', 'keeper.shaft', 'keeper.door', 'keeper.hall', 'keeper.bay', 'keeper.rack', 'keeper.bench',
  'keeper.own.hall', 'keeper.own.piece', 'keeper.own.thing', 'keeper.behind', 'keeper.happens', 'keeper.rails', 'keeper.handcar', 'keeper.dinner', 'keeper.chest',
  'keeper.way.bay', 'keeper.way.mouth', 'keeper.way.door', 'keeper.way.sign',
  // The lamp by the pipe somebody knocks on (R389).
  'prop.unasked'])

interface Kind {
  /** Lit by the model; otherwise the material's own colour is inked as it is (a glow, a screen). */
  readonly lit: boolean
  /** How wet a ground is, 0 for dry. */
  readonly wet: number
  /** How much of the eye's light a surface sends straight back whichever way it faces (reflective paint), 0 for none. */
  readonly reflect: number
  /** Drawn by adding light: the fog takes it away instead of turning it to mist. */
  readonly added: boolean
  readonly snap: boolean
}

/** Chains the look's light and ink and the vertex snap after the material's own shader changes. */
function print(material: T.Material, kind: Kind, uniforms: Uniforms): void {
  const own = material.onBeforeCompile
  const ownKey = material.customProgramCacheKey()
  material.customProgramCacheKey = () => `${ownKey}|night:${kind.lit ? 'lit' : 'basic'}:${kind.wet > 0}:${kind.reflect > 0}:${kind.added}:${kind.snap}`
  ;(material as T.Material & { fog: boolean }).fog = false
  material.onBeforeCompile = (shader, renderer) => {
    own.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms, { lookWet: { value: kind.wet }, lookReflect: { value: kind.reflect } })
    shader.defines = {
      ...shader.defines,
      ...(kind.lit ? { LOOK_LIT: 1 } : {}),
      ...(kind.wet > 0 ? { LOOK_WET: 1 } : {}),
      ...(kind.added ? { LOOK_ADDED: 1 } : {}),
      ...(kind.snap ? { LOOK_SNAP: 1 } : {}),
    }
    shader.vertexShader = `uniform vec2 viewport;\nvarying vec3 lookView;\n${shader.vertexShader.replace('#include <fog_vertex>', `${SNAP}\n#include <fog_vertex>`)}`
    let fragment = `${HEAD}\n${shader.fragmentShader.replace('#include <opaque_fragment>', INK)}`
    if (kind.lit) fragment = fragment.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${LIGHT}`)
    shader.fragmentShader = fragment
  }
  material.needsUpdate = true
}

/** The look's vertex snap: a vertex beyond the snap distance lands on a grid of a fraction of a frame pixel. */
const SNAP = `
  lookView = mvPosition.xyz;
  #ifdef LOOK_SNAP
  if (gl_Position.w > ${f(P.snap.beyondMetres)}) {
    vec2 lookGrid = viewport * ${f(P.snap.perPixel / 2)};
    gl_Position.xy = floor(gl_Position.xy / gl_Position.w * lookGrid + .5) / lookGrid * gl_Position.w;
  }
  #endif`

const HEAD = `
${lightGLSL}
uniform float lookWet, lookReflect;
uniform sampler2D lookPatina;
varying vec3 lookView;
vec3 lookGlow = vec3(0.);
vec3 lookWorldAt() { return cameraPosition + (vec4(lookView, 0.) * viewMatrix).xyz; }`

/**
 * The look's light on a lit surface, reckoned in display values as the look does and written back
 * as the material's whole diffuse light (three.js's own lights and environment are dropped). The red
 * of a red lamp lights the surface's grey value, as the look's bounce does, so the ink keeps it red.
 */
const LIGHT = `{
  vec3 lookWorld = lookWorldAt();
  vec3 lookN = normalize((vec4(normal, 0.) * viewMatrix).xyz);
  vec3 lookRay = lookWorld - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 lookAxis = abs(lookN);
  vec2 lookFace = lookAxis.y > .7 ? lookWorld.xz : vec2(lookAxis.x > lookAxis.z ? lookWorld.z : lookWorld.x, -lookWorld.y);
  float lookDirt = texture2D(lookPatina, lookFace / ${f(P.wear.every)}).r;
  vec3 lookBase = sRGBTransferOETF(vec4(clamp(diffuseColor.rgb, 0., 1.), 1.)).rgb;
  // R102: outside, the park keeps its own ink under a lamp, soured green, the roof red brought down to rust.
  if (!dp.interior) lookBase = mix(vec3(luma(lookBase)), lookBase, ${f(P.sour.keep)}) * ${v3(P.sour.cast)};
  lookBase *= ${f(P.wear.base)} + ${f(P.wear.dirt)} * lookDirt;
  float lookLight, lookPools = 0.;
  vec3 lookRed, lookShine;
  vec2 lookSpot;
  #ifdef LOOK_WET
    vec2 lookP = lookWorld.xz;
    lookPools = lookWet * smoothstep(-.2, .9, sin(lookP.x * .31 + sin(lookP.y * .23)) + cos(lookP.y * .51 - lookP.x * .27) * .48);
  #endif
  illuminate(lookWorld, lookN, lookEye, lookDistance, lookPools, 0, lookReflect,
             lookLight, lookRed, lookShine, lookGlow, lookSpot);
  vec3 lookOut = lookBase * lookLight + luma(lookBase) * lookRed + lookShine;
  reflectedLight.directDiffuse = sRGBTransferEOTF(vec4(lookOut, 1.)).rgb;
  reflectedLight.indirectDiffuse = vec3(0.);
  reflectedLight.directSpecular = vec3(0.);
  reflectedLight.indirectSpecular = vec3(0.);
}`

/**
 * The look's ink, in place of three.js's output. A lit surface outside keeps the colour LIGHT gave it;
 * inside (the opening's room and tunnel), and for every unlit material, the copier's grey with signal red
 * kept. Then the stock's order (R102): the surface fades by the fog, the glow is added, the edge darkens,
 * and the air (the fog's colour, the moving horizon, the far ground) comes in over the last metres, so a silhouette
 * holds against the mist until it is nearly gone. RGB555 at the nearest level.
 */
const INK = `{
  vec3 lookRay = lookWorldAt() - cameraPosition;
  float lookDistance = length(lookRay);
  vec3 lookEye = lookRay / max(lookDistance, 1e-4);
  vec3 c = sRGBTransferOETF(vec4(max(outgoingLight, 0.), 1.)).rgb;
  vec3 inked = mix(copy(luma(c)), signal * c.r, smoothstep(${f(P.redShare[0])}, ${f(P.redShare[1])}, (c.r - max(c.g, c.b)) / max(c.r, 1e-4)));
  #ifdef LOOK_LIT
    if (!dp.interior) inked = c;
  #endif
  float fog = fogAmount(lookDistance);
  vec2 spot = (gl_FragCoord.xy - .5 * viewport) / viewport.y;
  inked = (inked * (1. - fog) + lookGlow) * vignette(spot);
  #ifndef LOOK_ADDED
    float lookVeil = fog * smoothstep(dp.fog.near + ${f(P.veilFrom)} * (dp.fog.far - dp.fog.near), dp.fog.far, lookDistance);
    inked += (dp.fog.colour + air(lookEye, time)) * lookVeil;
  #endif
  gl_FragColor = vec4(screen(inked), diffuseColor.a);
}`

/** The look's ink at the end of an effect's own shader: grey paper with signal red kept, faded into the dark by its depth. */
const SHADER_INK = `{
  vec3 lookC = sRGBTransferOETF(vec4(clamp(gl_FragColor.rgb, 0., 1.), 1.)).rgb;
  float lookV = dot(lookC, ${v3(P.luma)});
  vec3 lookPaper = ${v3(P.paper[0])} * lookV + ${v3(P.paper[1])} * lookV * lookV;
  lookC = mix(lookPaper, ${v3(P.signal)} * lookC.r, smoothstep(${f(P.redShare[0])}, ${f(P.redShare[1])}, (lookC.r - max(lookC.g, lookC.b)) / max(lookC.r, 1e-4)));
  float lookZ = 1. / gl_FragCoord.w;
  gl_FragColor.rgb = lookC * (1. - fogAmount(lookZ));
}`

export interface NightAir {
  readonly rain: T.Object3D
  update(time: number): void
  dispose(): void
}

/** The breach's air: black behind everything, the look's sky pass (black zenith, a low bank of mist), and the rain. */
export function createNightAir(scene: T.Scene): NightAir {
  const before = { fog: scene.fog, background: scene.background, environment: scene.environment }
  scene.fog = null
  scene.background = new T.Color(0)
  scene.environment = null
  const sky = lookStock('breach').atmosphere()
  const rain = rainfall(P.rain.strength, P.rain.grey)
  scene.add(sky, rain)
  return {
    rain,
    update(time) {
      rain.material.uniforms.seconds!.value = time
    },
    dispose() {
      sky.removeFromParent()
      rain.removeFromParent()
      rain.geometry.dispose()
      rain.material.dispose()
      scene.fog = before.fog
      scene.background = before.background
      scene.environment = before.environment
    },
  }
}
