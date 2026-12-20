/**
 * What a player could perceive of one frame of the night, read from the core's own first-person view (breachView) and
 * the night's scenery (breachScenery), never from the rules' state: the camera, the entities and lamps the view draws,
 * the eyes it lists, and the HUD. A thing is perceived when it stands in the view's cone, nothing that blocks sight
 * stands between (the level's own colliders), and it is near enough to be drawn at night (SIGHT).
 */
import { assetSpec, isAssetName, type AssetName } from '../../src/contract/asset-names.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView, SceneryView, Vec3 } from '../../src/contract/view.ts'
import { EYES, FAR_SHAPES, MOVING_REACH, NIGHT_BODY, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { SCREEN_PLAYER } from '../../src/core/data/bot.ts'
import { collidersIn, type ColliderSet } from '../../src/core/geom/colliders.ts'
import { rayHit } from '../../src/core/geom/shapes.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { levelColliders } from '../../src/level/geometry.ts'

/**
 * The tool's choice (2026-12-20), from the look's own numbers in src/core/data/look.ts: how far each thing is drawn at
 * night, and how much of it a person can tell. The renderer decides what really reads; this is the harness's model of it.
 * - `hfovDegrees`: the horizontal field of the night print (NIGHT_PRINT.fovDegrees vertical, at the print's 16:9).
 * - `clearMetres`: an animal's kind is told within FAR_SHAPES.fromMetres where a lamp's pool reaches it (`poolMetres`),
 *   within NIGHT_BODY.fullMetres when it moves (one asleep or feeding in the dark stays hidden), and always within
 *   `eyeMetres` (the light of your own eye).
 * - beyond, to FAR_SHAPES.toMetres, a dark shape against the fog: large or smaller by its height (`largeMetres`).
 * - its eyes, when the view lists a glint for it, to EYES.showMetres.
 * - built things to NIGHT_PRINT.drawMetres, or MOVING_REACH where it lists them (a lit station's walls carry far); a dead
 *   relay's red beacon to SCREEN_PLAYER.beaconMetres; the shelter and the helicopter as far as a station.
 */
/** The tool's choice (2026-12-20): the frame a look reads is 16:9 wide, the print's own shape on a common screen. */
export const FRAME_ASPECT = 16 / 9

export const SIGHT = {
  hfovDegrees: (2 * Math.atan(Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) * FRAME_ASPECT) * 180) / Math.PI,
  clearMetres: FAR_SHAPES.fromMetres,
  movingClearMetres: NIGHT_BODY.fullMetres,
  eyeMetres: 8,
  poolMetres: 10,
  shapeMetres: FAR_SHAPES.toMetres,
  largeMetres: 3.5,
  eyesMetres: EYES.showMetres,
  builtMetres: NIGHT_PRINT.drawMetres,
  lampMetres: MOVING_REACH['prop.lamp'].on,
} as const

/** Where something is from the eye: a clock hour (12 straight ahead, 3 to the right), degrees right of ahead, and metres. */
export interface Bearing {
  readonly clock: number
  readonly degrees: number
  readonly metres: number
}

export interface SeenAnimal {
  readonly key: string
  /** Its kind as a person would tell it, or the shape that is all the dark shows. */
  readonly what: string
  readonly how: 'clear' | 'shape' | 'eyes'
  readonly bearing: Bearing
  readonly doing: string
  readonly facing: 'you' | 'away' | 'across'
}

export interface SeenThing {
  readonly key: string
  readonly what: string
  readonly bearing: Bearing
  readonly state: string | null
}

export interface Perceived {
  readonly animals: readonly SeenAnimal[]
  readonly people: readonly SeenThing[]
  readonly built: readonly SeenThing[]
  /** Burning lamps in sight, nearest first; `way` for the brighter lamps of the lit way. */
  readonly lamps: readonly (Bearing & { readonly way: boolean })[]
  readonly jobLights: readonly (Bearing & { readonly state: string })[]
}

const ANIMALS: Readonly<Partial<Record<AssetName, string>>> = {
  'animal.velociraptor': 'raptor',
  'animal.dilophosaurus': 'dilophosaurus',
  'animal.compy': 'compy',
  'animal.gallimimus': 'gallimimus',
  'animal.stegosaurus': 'stegosaurus',
  'animal.triceratops': 'triceratops',
  'animal.diplodocus': 'diplodocus',
  'animal.apex': 'tyrannosaur',
}

/** What a clip shows an animal or a man doing, in plain words. */
const DOING: Readonly<Record<string, string>> = {
  idle: 'standing', walk: 'walking', run: 'running', eat: 'feeding', warn: 'warning you off', attack: 'attacking', leap: 'leaping',
  charge: 'charging', roar: 'roaring', death: 'down, not moving', stunned: 'down, stunned', stunFall: 'falling, stunned', stunHold: 'down, stunned',
  stunRise: 'getting up', hurtWalk: 'limping', hurtRun: 'running hurt', limp: 'limping', limpRun: 'running hurt', watch: 'watching you',
  flinch: 'flinching', seize: 'seizing something', pace: 'pacing', mourn: 'standing over a body', struck: 'struck', knockdown: 'knocked down',
  feint: 'feinting at you', rise: 'getting up', fire: 'firing', tackle: 'tackling an animal', wait: 'waiting', wave: 'waving', panic: 'panicking',
  aim: 'aiming', saveSide: 'fighting an animal', saveShoulder: 'fighting an animal', saveAhead: 'fighting an animal', saveApex: 'fighting the big one',
  thrown: 'thrown', trampled: 'trampled',
}

/** The tool's choice (2026-12-20): built things by asset, the name its sign or its look gives, how far it is drawn at night, and what its clip says. */
const BUILT: Readonly<Partial<Record<AssetName, { readonly name: string; readonly reach: number; readonly state?: (clip: string | null) => string | null }>>> = {
  'station.security': { name: 'security station', reach: MOVING_REACH['station.security'], state: (c) => (c === 'staffed' ? 'lit' : 'dark, door shut') },
  'relay.box': { name: 'relay lever', reach: MOVING_REACH['relay.box'], state: (c) => (c === 'on' ? 'on' : 'off') },
  'marker.relay': { name: "a dead relay's red beacon", reach: SCREEN_PLAYER.beaconMetres },
  'building.strongpoint': { name: 'staff shelter', reach: MOVING_REACH['station.security'], state: (c) => (c === 'open' ? 'door open' : 'door shut') },
  'vehicle.helicopter': { name: 'helicopter', reach: MOVING_REACH['station.security'] },
  'building.bunker': { name: 'command center', reach: SIGHT.builtMetres, state: (c) => (c === 'open' ? 'door open' : 'door shut') },
  'building.visitor-center': { name: 'visitor center', reach: SIGHT.builtMetres },
  'building.lab': { name: 'lab', reach: SIGHT.builtMetres },
  'gate.pen': { name: 'pen gate', reach: SIGHT.builtMetres },
  'tunnel.keeper.hatch': { name: 'keeper tunnel hatch', reach: SIGHT.builtMetres, state: (c) => (c === 'open' ? 'open' : 'shut') },
  'platform.deck': { name: 'viewing deck', reach: SIGHT.builtMetres },
  'platform.viewing': { name: 'viewing platform', reach: SIGHT.builtMetres },
  'platform.tower': { name: 'viewing tower', reach: SIGHT.builtMetres },
  'prop.carcass': { name: 'a carcass', reach: SIGHT.builtMetres },
}

const flat = (v: Vec3): Vec2 => ({ x: v.x, z: v.z })
const tall = (asset: AssetName): number => assetSpec(asset).size[1]

/**
 * The corners of a thing's footprint (its asset's width and length, turned by its facing as three.js turns it), each
 * stood `CORNER_OUT` metres out from it so its own walls do not hide it. The tool's choice (2026-12-20): half a metre.
 */
const CORNER_OUT = 0.5
function cornersOf(e: EntityView, size: readonly number[]): Vec2[] {
  const [hx, hz] = [size[0]! / 2 + CORNER_OUT, size[2]! / 2 + CORNER_OUT]
  const [c, s] = [Math.cos(e.facing), Math.sin(e.facing)]
  return [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]].map(([x, z]) => ({ x: e.at.x + x! * c + z! * s, z: e.at.z - x! * s + z! * c }))
}

/** Where `at` is from an eye at `eye` facing `yaw` (the rules' yaw: 0 faces north, positive turns left). */
export function bearingOf(eye: Vec2, yaw: number, at: Vec2): Bearing {
  const dx = at.x - eye.x
  const dz = at.z - eye.z
  const ahead = -Math.sin(yaw) * dx - Math.cos(yaw) * dz
  const right = Math.cos(yaw) * dx - Math.sin(yaw) * dz
  const degrees = (Math.atan2(right, ahead) * 180) / Math.PI
  const hour = Math.round((((degrees % 360) + 360) % 360) / 30) % 12
  return { clock: hour === 0 ? 12 : hour, degrees, metres: Math.hypot(dx, dz) }
}

const sceneryMemo = new WeakMap<object, SceneryView>()
/** The night's still parts, built once per level. */
export function sceneryOf(act: BreachAct): SceneryView {
  let s = sceneryMemo.get(act.level)
  if (!s) {
    s = breachScenery(act.level, act.park, act.risk)
    sceneryMemo.set(act.level, s)
  }
  return s
}

/**
 * Whether the line from the eye (PLAYER.eyeHeight) to `top` metres up at `to` clears everything that blocks sight on
 * the way. A collider named for a thing of known height (a jeep, a crate) blocks only where the line passes under its
 * top; walls, fences, trunks and the rest block whole, as the rules' own line of sight has them.
 */
function clearTo(colliders: ColliderSet, eye: Vec2, to: Vec2, top: number): boolean {
  const d = { x: to.x - eye.x, z: to.z - eye.z }
  const span = { min: { x: Math.min(eye.x, to.x), z: Math.min(eye.z, to.z) }, max: { x: Math.max(eye.x, to.x), z: Math.max(eye.z, to.z) } }
  return collidersIn(colliders, span, (c) => c.blocksSight).every((c) => {
    const t = rayHit(c.shape, eye, d, 1)
    return t === null || PLAYER.eyeHeight + t * (top - PLAYER.eyeHeight) > heightOf(c.id)
  })
}

/** A collider's height, when its id names an asset (`prop.jeep:214`); else it stands taller than any line. */
const heightOf = (id: string): number => {
  const name = id.split(':')[0]!
  return isAssetName(name) ? assetSpec(name).size[1] : Infinity
}

/** What the frame lets a person see from its camera. */
export function perceive(act: BreachAct, view: FirstPersonView): Perceived {
  const eye = flat(view.camera.at)
  const yaw = view.camera.yaw
  const colliders = levelColliders(act.level)
  const half = SIGHT.hfovDegrees / 2
  // Sight is taken to a thing's top (`top` metres). A building's middle stands inside its own walls: sight is taken
  // to the near side of its footprint, or to any of its corners, as any part of it in sight shows it.
  const sees = (at: Vec2, reach: number, top: number, footprint = 0, corners: readonly Vec2[] = []): Bearing | null => {
    const b = bearingOf(eye, yaw, at)
    if (b.metres > reach || Math.abs(b.degrees) > half) return null
    const k = b.metres <= footprint ? 0 : (b.metres - footprint) / b.metres
    const near = { x: eye.x + (at.x - eye.x) * k, z: eye.z + (at.z - eye.z) * k }
    return [near, ...corners].some((p) => clearTo(colliders, eye, p, top)) ? b : null
  }
  const pools = view.lamps.filter((l) => l.on).map((l) => flat(l.at))
  const pooled = (at: Vec2): boolean => pools.some((p) => Math.hypot(p.x - at.x, p.z - at.z) <= SIGHT.poolMetres)
  const glints = new Map(view.glints.map((g) => [g.key, g.kind]))

  const animals: SeenAnimal[] = []
  const people: SeenThing[] = []
  for (const e of view.entities) {
    const kind = ANIMALS[e.asset]
    if (kind !== undefined) {
      const seen = animalSeen(e, kind, eye, sees, pooled, glints.get(e.key))
      if (seen) animals.push(seen)
    } else if (e.asset === 'person.detail') {
      const b = sees(flat(e.at), SIGHT.clearMetres, tall(e.asset))
      if (b) people.push({ key: e.key, what: `${nameOf(act, e.variant)} of your detail`, bearing: b, state: DOING[e.clip ?? 'idle'] ?? e.clip })
    }
  }
  const built: SeenThing[] = []
  for (const e of [...view.entities, ...sceneryOf(act).entities]) {
    if (e.asset === 'person.keeper') {
      const b = sees(flat(e.at), SIGHT.clearMetres, tall(e.asset))
      if (b) people.push({ key: e.key, what: e.clip === 'death' ? "a keeper's body" : 'a keeper', bearing: b, state: null })
      continue
    }
    const kind = BUILT[e.asset]
    if (kind === undefined || (e.asset === 'marker.relay' && e.clip !== 'dead')) continue
    const size = assetSpec(e.asset).size
    const b = sees(flat(e.at), kind.reach, size[1], Math.min(size[0], size[2]) / 2 + 0.5, cornersOf(e, size))
    if (!b) continue
    const pen = /^pen:(\d+):gate$/.exec(e.key)
    const species = pen ? act.park.pens.find((p) => String(p.id) === pen[1])?.species : undefined
    built.push({ key: e.key, what: species ? `${kind.name} (sign: ${species})` : kind.name, bearing: b, state: kind.state?.(e.clip) ?? null })
  }
  const lamps = view.lamps.flatMap((l) => {
    const b = l.on ? sees(flat(l.at), SIGHT.lampMetres, tall('prop.lamp')) : null
    return b ? [{ ...b, way: l.way === true }] : []
  })
  // The map's night (lane/way): its things the view names in `way`, as the screen draws them.
  const way = view.way
  if (way) {
    const things: [string, string, { readonly x: number; readonly z: number }, string | null][] = [
      ['way:checkpoint', 'checkpoint booth', way.checkpoint.at, null],
      ['way:radio', 'radio', way.radio, null],
      ['way:gate', "the town's gate", way.gate.at, way.gate.open >= 1 ? 'open' : way.gate.open > 0 ? 'opening' : 'locked'],
      ...way.wrecks.map((w, i): [string, string, { readonly x: number; readonly z: number }, string | null] => [`way:wreck:${i}`, 'a wrecked helicopter', w.at, null]),
    ]
    for (const [key, what, at, state] of things) {
      const b = sees(at, SIGHT.builtMetres, PLAYER.eyeHeight, 2)
      if (b) built.push({ key, what, bearing: b, state })
    }
  }
  const jobLights = (view.jobLights ?? []).flatMap((j) => {
    const b = sees(j.at, SIGHT.lampMetres, tall('prop.lamp'))
    return b ? [{ ...b, state: j.state }] : []
  })
  const near = <T extends { readonly bearing: Bearing }>(xs: T[]): T[] => xs.sort((a, b) => a.bearing.metres - b.bearing.metres)
  return { animals: near(animals), people: near(people), built: near(built), lamps: lamps.sort((a, b) => a.metres - b.metres), jobLights: jobLights.sort((a, b) => a.metres - b.metres) }
}

function animalSeen(
  e: EntityView,
  kind: string,
  eye: Vec2,
  sees: (at: Vec2, reach: number, top: number) => Bearing | null,
  pooled: (at: Vec2) => boolean,
  glint: 'look' | 'marked' | undefined,
): SeenAnimal | null {
  const at = flat(e.at)
  const b = sees(at, SIGHT.shapeMetres, tall(e.asset))
  if (!b) return null
  const moving = (NIGHT_BODY.clips as readonly string[]).includes(e.clip ?? '')
  const clear = b.metres <= SIGHT.eyeMetres || (b.metres <= SIGHT.clearMetres && pooled(at)) || (b.metres <= SIGHT.movingClearMetres && moving)
  const facing = facingOf(e.facing, at, eye)
  const doing = DOING[e.clip ?? 'idle'] ?? e.clip ?? 'standing'
  if (clear) return { key: e.key, what: kind, how: 'clear', bearing: b, doing, facing }
  const eyes = glint !== undefined && b.metres <= SIGHT.eyesMetres
  const pair: SeenAnimal | null = eyes ? { key: e.key, what: 'a pair of eyes', how: 'eyes', bearing: b, doing: glint === 'marked' ? 'fixed on you' : 'looking at you', facing: 'you' } : null
  // Nearer than the far shapes and neither lit nor moving: the dark hides it but for its eyes.
  if (b.metres <= SIGHT.clearMetres) return pair
  // Compys are too small to show as a shape (FAR_SHAPES).
  if (e.asset === 'animal.compy') return pair
  const large = assetSpec(e.asset).size[1] >= SIGHT.largeMetres
  return { key: e.key, what: large ? 'a large dark shape' : 'a smaller dark shape', how: 'shape', bearing: b, doing: moving ? 'moving' : 'still', facing }
}

/** Whether an animal faces the eye, away from it, or across: its front (three.js facing, 0 toward +z) against the line to the eye. */
function facingOf(facing: number, at: Vec2, eye: Vec2): SeenAnimal['facing'] {
  const to = { x: eye.x - at.x, z: eye.z - at.z }
  const gap = Math.hypot(to.x, to.z)
  if (gap < 1e-6) return 'you'
  const cos = (Math.sin(facing) * to.x + Math.cos(facing) * to.z) / gap
  return cos >= Math.SQRT1_2 ? 'you' : cos <= -Math.SQRT1_2 ? 'away' : 'across'
}

const nameOf = (act: BreachAct, variant: number | undefined): string => act.park.detail.find((d) => d.id === variant)?.name ?? 'one'
