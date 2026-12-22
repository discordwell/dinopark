/**
 * What a player could perceive of one frame of the night, read from the core's own first-person view (breachView) and
 * the night's scenery (breachScenery), never from the rules' state: the camera, the entities and lamps the view draws,
 * the eyes it lists, and the HUD. A thing is perceived when it stands in the view's cone, nothing that blocks sight
 * stands between (the rules' own line of sight, src/core/geom/ray.ts, over the level's colliders, each blocker as tall
 * as it is drawn), and it is near enough to be drawn at night (SIGHT). What stops a walk is named when it stands
 * within reach in the frame (`wayAhead`), and a building's door by its side.
 */
import { assetSpec, isAssetName, type AssetName } from '../../src/contract/asset-names.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView, SceneryView, Vec3 } from '../../src/contract/view.ts'
import { EYES, FAR_SHAPES, MOVING_REACH, NIGHT_BODY, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { NATIVE_LOOK, SCREEN_PLAYER } from '../../src/core/data/bot.ts'
import { collidersIn, type ColliderSet } from '../../src/core/geom/colliders.ts'
import * as exact from '../../src/core/geom/exactMath.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { rayHit, type Collider } from '../../src/core/geom/shapes.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { cellCentreWorld, cellX, cellY } from '../../src/core/ids.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { blockerKindOf, levelColliders } from '../../src/level/geometry.ts'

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
  hfovDegrees: (2 * exact.atan(exact.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) * FRAME_ASPECT) * 180) / Math.PI,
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
  /** A building's doorway: the side of it the door stands on, by the compass and from where you stand. */
  readonly door?: DoorSide
}

export interface DoorSide {
  readonly compass: 'north' | 'east' | 'south' | 'west'
  readonly fromYou: 'facing you' | 'on the far side' | 'on its left as you look' | 'on its right as you look'
}

/** Something that stops a walk, in the frame within reach: the nearest point of it and how wide it spans. */
export interface InTheWay {
  readonly key: string
  readonly what: string
  /** A rail, fence, glass or water's edge you see past (`line`), or a thing that stands solid (`solid`). */
  readonly reads: 'line' | 'solid'
  readonly bearing: Bearing
  /** Degrees right of ahead (negative: left) of its two ends as the frame shows them. */
  readonly from: number
  readonly to: number
}

export interface Perceived {
  readonly animals: readonly SeenAnimal[]
  readonly people: readonly SeenThing[]
  readonly built: readonly SeenThing[]
  /** Burning lamps in sight, nearest first; `way` for the brighter lamps of the lit way. */
  readonly lamps: readonly (Bearing & { readonly way: boolean })[]
  readonly jobLights: readonly (Bearing & { readonly state: string })[]
  /** What stops a walk ahead within reach, nearest first. */
  readonly way: readonly InTheWay[]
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
  const [c, s] = [exact.cos(e.facing), exact.sin(e.facing)]
  return [[hx, hz], [hx, -hz], [-hx, hz], [-hx, -hz]].map(([x, z]) => ({ x: e.at.x + x! * c + z! * s, z: e.at.z - x! * s + z! * c }))
}

/** Where `at` is from an eye at `eye` facing `yaw` (the rules' yaw: 0 faces north, positive turns left). */
export function bearingOf(eye: Vec2, yaw: number, at: Vec2): Bearing {
  const dx = at.x - eye.x
  const dz = at.z - eye.z
  const ahead = -exact.sin(yaw) * dx - exact.cos(yaw) * dz
  const right = exact.cos(yaw) * dx - exact.sin(yaw) * dz
  const degrees = (exact.atan2(right, ahead) * 180) / Math.PI
  const hour = Math.round((((degrees % 360) + 360) % 360) / 30) % 12
  return { clock: hour === 0 ? 12 : hour, degrees, metres: exact.hypot2(dx, dz) }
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
 * the way: the rules' own line of sight (lineOfSight in src/core/geom/ray.ts: the colliders that block sight, so a
 * fence, glass, water or a gate hides nothing), where a blocker hides only what the line passes under its top.
 */
export function sightClear(colliders: ColliderSet, eye: Vec2, to: Vec2, top: number): boolean {
  const d = { x: to.x - eye.x, z: to.z - eye.z }
  const span = { min: { x: Math.min(eye.x, to.x), z: Math.min(eye.z, to.z) }, max: { x: Math.max(eye.x, to.x), z: Math.max(eye.z, to.z) } }
  return collidersIn(colliders, span, (c) => c.blocksSight).every((c) => {
    const t = rayHit(c.shape, eye, d, 1)
    return t === null || PLAYER.eyeHeight + t * (top - PLAYER.eyeHeight) > heightOf(c)
  })
}

/**
 * How tall a collider that blocks sight stands, as the night draws it: a building's walls its asset's height, a trunk
 * its tree's (the lower of the forest's two, plant.sea-almond), a jeep or crate its own. The park's edge, with nothing
 * drawn past it to see, stands taller than any line.
 */
function heightOf(c: Collider): number {
  const name = c.id.split(':')[0]!
  if (isAssetName(name)) return assetSpec(name).size[1]
  const kind = blockerKindOf(c)?.kind
  if (kind === 'trunk') return assetSpec('plant.sea-almond').size[1]
  if (kind === 'booth') return assetSpec('station.checkpoint').size[1]
  if (kind === 'wreck') return assetSpec('vehicle.helicopter-wreck').size[1]
  if (kind === 'townGate') return assetSpec('gate.containment').size[1]
  // R212 (ruling S): of the night's new bodies only a kiosk's and a station's back and side walls stop sight.
  if (kind === 'stall') return assetSpec('prop.ices').size[1]
  if (kind === 'station') return assetSpec('station.security').size[1]
  if (kind !== 'building') return Infinity
  if (c.id.startsWith('bunker:tunnel')) return assetSpec('opening.tunnel').size[1]
  if (c.id.startsWith('bunker') || c.id.startsWith('center:')) return assetSpec('building.bunker').size[1]
  if (c.id.startsWith('strongpoint')) return assetSpec('building.strongpoint').size[1]
  if (c.id.startsWith('lab')) return assetSpec('building.lab').size[1]
  if (c.id.startsWith('visitorCenter')) return assetSpec('building.visitor-center').size[1]
  return Infinity
}

/** What a thing that stops a walk is, in words, and the key that makes one thing of its pieces. */
function blockerWords(act: BreachAct, c: Collider): { readonly key: string; readonly what: string } | null {
  const kind = blockerKindOf(c)
  if (!kind) return null
  const [head, second] = c.id.split(':')
  const sign = (pen: string | undefined): string => {
    const species = act.park.pens.find((p) => String(p.id) === pen)?.species
    return species ? ` (sign: ${species})` : ''
  }
  switch (kind.kind) {
    case 'siteEdge': return { key: 'site', what: "the park's outer wall" }
    case 'water': return { key: 'water', what: 'water (it stops you: nobody wades in)' }
    case 'penFence':
    case 'penWall': return { key: `pen:${second}`, what: `${act.park.pens.find((p) => String(p.id) === second)?.tier === 3 ? "a pen's concrete wall" : 'a pen fence'}${sign(second)}` }
    case 'penGate': return { key: `pen:${second}`, what: `a pen gate, shut${sign(second)}` }
    case 'openGate': return { key: `gate:${second}`, what: `an open pen gate's leaves${sign(second)}` }
    case 'groundFence': return { key: `ground:${second}`, what: "a hunting ground's fence" }
    case 'groundGate': return { key: `ground:${second}`, what: "a hunting ground's fence beside its gate" }
    case 'glass': return { key: 'glass', what: 'the wall of a glass tunnel' }
    case 'cover': return { key: c.id, what: head === 'prop.jeep' ? 'a parked jeep' : 'a stack of crates' }
    case 'platform': return { key: `view:${second}`, what: "a viewing platform's legs and stairs" }
    case 'trunk': return { key: c.id, what: 'a tree trunk' }
    case 'relayCase': return { key: `relay:${second}`, what: "a relay's case" }
    case 'booth': return { key: 'way:booth', what: "the guard post's booth" }
    case 'wreck': return { key: `way:wreck:${c.id.split(':')[2]}`, what: 'a wrecked helicopter' }
    case 'townGate': return { key: 'way:gate', what: "the town's gate" }
    case 'sign': return { key: 'way:sign', what: "a sign's posts" }
    // R212 (ruling S): a body of several pieces is one thing up to its `#`.
    case 'stall': return { key: c.id.split('#')[0]!, what: 'an ice cream kiosk' }
    case 'table': return { key: c.id.split('#')[0]!, what: 'a table and stools under a parasol' }
    case 'post': return { key: c.id.split('#')[0]!, what: second === 'pole' ? 'a flag pole' : c.id.includes(':banner:') ? "a banner's post" : 'a lamp post' }
    case 'signpost': return { key: c.id, what: c.id.includes('prop.sign.pip') ? 'a signpost' : 'a sign' }
    case 'station': return { key: c.id.split('#')[0]!, what: 'the wall of a security station' }
    case 'building': {
      const building = head === 'strongpoint' ? 'the staff shelter' : head === 'center' ? 'a command center' : head === 'bunker' ? 'the command center you left' : head === 'lab' ? 'the lab' : 'the visitor center'
      return { key: `building:${head}:${head === 'center' ? second : ''}`, what: `the wall of ${building}` }
    }
  }
}

/**
 * What stops a walk ahead (blockerKindOf: every collider that blocks movement), swept across the frame in
 * NATIVE_LOOK.wayRayDegrees steps out to NATIVE_LOOK.wayMetres: each ray names the first thing it meets, so nothing
 * behind the nearest is named, nor anything out of the frame. Pieces of one thing (a pen's fence, a building's walls,
 * the water) are one entry, at its nearest point, with the frame's span of it.
 */
export function wayAhead(act: BreachAct, eye: Vec2, yaw: number): InTheWay[] {
  const colliders = levelColliders(act.level)
  const half = SIGHT.hfovDegrees / 2
  const found = new Map<string, InTheWay & { readonly metres: number }>()
  const steps = Math.floor(half / NATIVE_LOOK.wayRayDegrees)
  const rays = [-half, ...Array.from({ length: 2 * steps + 1 }, (_, i) => (i - steps) * NATIVE_LOOK.wayRayDegrees), half]
  for (const deg of rays) {
    // degrees right of ahead; the rules' yaw turns left when positive
    const a = yaw - (deg * Math.PI) / 180
    const dir = { x: -exact.sin(a), z: -exact.cos(a) }
    const hit = raycast(colliders, eye, dir, NATIVE_LOOK.wayMetres, (c) => blockerKindOf(c) !== null)
    if (!hit) continue
    const c = colliders.colliders.find((x) => x.id === hit.id)!
    const words = blockerWords(act, c)
    if (!words) continue
    const was = found.get(words.key)
    const bearing = bearingOf(eye, yaw, hit.point)
    if (!was) {
      found.set(words.key, { key: words.key, what: words.what, reads: blockerKindOf(c)!.reads, bearing, from: deg, to: deg, metres: hit.distance })
      continue
    }
    const nearer = hit.distance < was.metres
    found.set(words.key, { ...was, bearing: nearer ? bearing : was.bearing, metres: nearer ? hit.distance : was.metres, from: Math.min(was.from, deg), to: Math.max(was.to, deg) })
  }
  return [...found.values()].sort((a, b) => a.metres - b.metres).map(({ metres: _m, ...w }) => w)
}

const COMPASS_SIDES = { '1,0': 'east', '-1,0': 'west', '0,1': 'south', '0,-1': 'north' } as const

/** The side of a building its doorway stands on: the step from the cell inside the door to the cell outside it. */
function doorSideOf(inside: number, outside: number, centre: Vec2, eye: Vec2, yaw: number): DoorSide | undefined {
  const out = { x: cellX(outside as never) - cellX(inside as never), z: cellY(outside as never) - cellY(inside as never) }
  const compass = COMPASS_SIDES[`${out.x},${out.z}` as keyof typeof COMPASS_SIDES]
  if (!compass) return undefined
  const toEye = { x: eye.x - centre.x, z: eye.z - centre.z }
  const gap = exact.hypot2(toEye.x, toEye.z)
  if (gap < 1e-6) return { compass, fromYou: 'facing you' }
  const cosine = (out.x * toEye.x + out.z * toEye.z) / gap
  const faces = exact.cos((NATIVE_LOOK.doorFacesDegrees * Math.PI) / 180)
  if (cosine >= faces) return { compass, fromYou: 'facing you' }
  if (cosine <= -faces) return { compass, fromYou: 'on the far side' }
  // Left or right as you look at it: the door's side against your right hand.
  const right = { x: exact.cos(yaw), z: -exact.sin(yaw) }
  return { compass, fromYou: out.x * right.x + out.z * right.z > 0 ? 'on its right as you look' : 'on its left as you look' }
}

/** The doorway of a building the night names by its key (`building:strongpoint`, a closed center's), as cells. */
function doorOf(act: BreachAct, key: string, at: Vec2): { readonly inside: number; readonly outside: number } | null {
  if (key === 'building:strongpoint') return { inside: act.level.strongpoint, outside: act.level.strongpointStep }
  const m = act.level.cellWorldMetres
  // A closed center you did not sit in: the one whose door cell is under the building.
  const center = act.level.closedCenters?.find((c) => exact.hypot2(cellCentreWorld(c.door, m).x - at.x, cellCentreWorld(c.door, m).z - at.z) <= m)
  return center ? { inside: center.door, outside: center.step } : null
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
    return [near, ...corners].some((p) => sightClear(colliders, eye, p, top)) ? b : null
  }
  const pools = view.lamps.filter((l) => l.on).map((l) => flat(l.at))
  const pooled = (at: Vec2): boolean => pools.some((p) => exact.hypot2(p.x - at.x, p.z - at.z) <= SIGHT.poolMetres)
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
    const doorCells = e.asset === 'building.strongpoint' || e.asset === 'building.bunker' ? doorOf(act, e.key, flat(e.at)) : null
    const door = doorCells ? doorSideOf(doorCells.inside, doorCells.outside, flat(e.at), eye, yaw) : undefined
    built.push({ key: e.key, what: species ? `${kind.name} (sign: ${species})` : kind.name, bearing: b, state: kind.state?.(e.clip) ?? null, ...(door ? { door } : {}) })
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
  return { animals: near(animals), people: near(people), built: near(built), lamps: lamps.sort((a, b) => a.metres - b.metres), jobLights: jobLights.sort((a, b) => a.metres - b.metres), way: wayAhead(act, eye, yaw) }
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
  const gap = exact.hypot2(to.x, to.z)
  if (gap < 1e-6) return 'you'
  const cos = (exact.sin(facing) * to.x + exact.cos(facing) * to.z) / gap
  return cos >= Math.SQRT1_2 ? 'you' : cos <= -Math.SQRT1_2 ? 'away' : 'across'
}

const nameOf = (act: BreachAct, variant: number | undefined): string => act.park.detail.find((d) => d.id === variant)?.name ?? 'one'
