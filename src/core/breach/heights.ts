/**
 * Unit `breach-core`. R233 (2026-12-22): how high what the park's night already draws stands, for whoever asks what can be seen or
 * walked past it (src/core/ground). A new thing says its own band on its collider (`Collider.band`) and needs nothing here;
 * these are the pieces drawn before anything asked: the park's solid bodies, whose colliders were flat, and what is drawn with
 * no body at all because one walks through it (a bed of flowers, a clump of leaves, a pair of bins), which gets one that only
 * hides (`blocksMove` false, its id `hide:`). The heights and widths are measured from the art's own meshes at night, across
 * what is still thick enough to hide a person as low as a crouch (PROWLERS.eyes.you).
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import type { EntityView } from '../../contract/view.ts'
import type { Collider } from '../geom/shapes.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { KEEPER_GATE } from '../data/room.ts'
import { NIGHT_PLANTS } from '../data/look.ts'
import * as exact from '../geom/exactMath.ts'
import { collidersIn, createColliderSet } from '../geom/colliders.ts'
import { shapeBounds, signedDistance } from '../geom/shapes.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { onRectangle } from '../land/bodies.ts'
import { TOWN_WALL, wallFoot } from './townWall.ts'
import { FOOTPRINTS } from '../data/footprints.ts'
import { YARD } from '../data/yard.ts'
import { DECK } from './decks.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { counterId } from '../../level/geometry.ts'
import { hutBox, turnOfHut } from '../../level/hutTurn.ts'
import { cellCentreWorld } from '../ids.ts'

/** The park's own bodies, by the start of their ids. Not here: what stands at any height (a building). A wire fence is seen through at any height and dropped over from above its own. */
const BODIES: readonly (readonly [RegExp, number])[] = [
  [/^prop\.crate:/, 1.2],
  [/^prop\.jeep:/, 1.65],
  [/^stationBody:\d+#counter$/, 1.35],
  [/^stationBody:\d+#desk$/, NIGHT_BODIES.desk.high],
  [/^stationBody:/, 3],
  [/^relay:\d+:case/, 1.9],
  [/^body:stall:/, 2.6],
  [/^signBoard:view:/, 1.3],
  [/^signBoard:station:/, 2.3],
  [/^way:wreck:/, 2.4],
  [/^(fence|gate|groundFence):/, 2.6],
  [/^hatch:\d+:\d+:block$/, 1.5],
  [/^hatch:/, 1.15],
  [/^mast:/, 1.2],
]

/** What is drawn with no body: half its size across and deep, and how tall it hides, metres at scale 1. Lower things (a bench, a carcass, meadow flowers at 0.8) hide nobody. */
const SOFT: Readonly<Record<string, { readonly half: readonly [number, number]; readonly tall: number }>> = {
  'prop.flowerbed': { half: [2.1, 0.6], tall: 0.97 },
  'prop.bin': { half: [1.2, 0.6], tall: 1.26 },
  'plant.heliconia': { half: [0.9, 0.9], tall: 0.97 },
}

/** The four corners' walls of a drawn thing's footprint, as one low wall down its longer middle. */
function lowWall(level: BreachLevel, e: EntityView, half: readonly [number, number], tall: number): Collider {
  const k = e.scale ?? 1
  const [c, s] = [exact.cos(e.facing), exact.sin(e.facing)]
  const [hx, hz] = [half[0] * k, half[1] * k]
  const long = hx >= hz
  const run = Math.max(0.01, (long ? hx - hz : hz - hx))
  const along: Vec2 = long ? { x: c, z: -s } : { x: s, z: c }
  return {
    id: `hide:${e.key}`,
    shape: { kind: 'wall', a: { x: e.at.x - along.x * run, z: e.at.z - along.z * run }, b: { x: e.at.x + along.x * run, z: e.at.z + along.z * run }, thickness: 2 * Math.min(hx, hz) },
    blocksMove: false, blocksSight: true, band: { from: groundAt(level, e.at), to: groundAt(level, e.at) + tall * k },
  }
}

/**
 * 2026-12-23 (a fresh player walked through a bent rail): what is left of a torn fence's bay, in the frame of the asset (`fence.broken`): the
 * stump of a post at each end and the rails bent out from it, as walls from `a` to `b` ([x, z]). The middle is the way through, and what
 * tore it minds none of it (`lets`). Seen past from anywhere.
 */
const TORN = {
  tall: 1.5,
  walls: [
    { a: [-3.58, -0.68], b: [-3.58, -0.02], thickness: 0.84 },
    { a: [-2.95, 0.05], b: [-2.05, 1.2], thickness: 0.85 },
    { a: [3.55, -0.68], b: [3.55, -0.02], thickness: 0.86 },
    { a: [2.85, 0.1], b: [1.5, 1.55], thickness: 0.42 },
  ],
} as const

function tornBay(e: EntityView): Collider[] {
  const [c, s] = [exact.cos(e.facing), exact.sin(e.facing)]
  const at = ([x, z]: readonly [number, number]): Vec2 => ({ x: e.at.x + x * c + z * s, z: e.at.z - x * s + z * c })
  return TORN.walls.map((w, i) => ({
    id: `torn:${e.key}#${i}`, shape: { kind: 'wall', a: at(w.a), b: at(w.b), thickness: w.thickness },
    // From its foot up: where it hangs over the brink of a sunken pen it held whoever stood down there by half a metre of nothing (2027-01-02).
    blocksMove: true, blocksSight: false, lets: 'animal', band: { from: e.at.y, to: e.at.y + TORN.tall },
  }))
}

/** The three large buildings' bodies, laid as squares before anybody measured what is drawn (the unseen wall before the lit restaurant, two-3, 1887): what is drawn of each takes their place. */
const ROUGH = /^(strongpoint|lab|visitorCenter):/
const ROUGH_DRAWN = /^building:(strongpoint|lab|visitorCenter|yard)/

/**
 * 2026-12-23 (R319: what is drawn between a knee and a head stops you): the bodies of what stands drawn and had none (a crate, the rounds' box, a gate's piers, a deck's
 * stair, the works in a mast's foot), by its own footprint (data/footprints.ts, written from the art), where nothing solid stands already.
 */
function seenBodies(level: BreachLevel, drawn: readonly EntityView[], solids: readonly Collider[]): Collider[] {
  const set = createColliderSet(solids.filter((c) => c.blocksMove))
  // In a pen that stands level the day's exhibit takes the place of the night's own planting (game/scene/exhibits.ts).
  const sunk = level.land?.pits.filter((p) => p.y < 0) ?? []
  const planted = (e: EntityView): boolean => !e.asset.startsWith('plant.') || !/^pen:\d+:(tree|\d+)$/.test(e.key) || sunk.some(({ box: b }) => e.at.x > b.min.x && e.at.x < b.max.x && e.at.z > b.min.z && e.at.z < b.max.z)
  // The small door of an empty pen stands open in its big gate or its fence (zones.ts): what is drawn of that is no body there, and the walls either side of the door have theirs (room.ts).
  const open = (level.rooms ?? []).flatMap((r) => r.pens).flatMap((h) => (h.front !== undefined && h.hold === 'out' ? [{ its: `pen:${h.pen}:`, at: h.front.at }] : []))
  return drawn.filter(planted).flatMap((e) => {
    const door = open.find((o) => e.key.startsWith(o.its))?.at, variant = e.variant ? `#${e.variant}` : ''
    const pose = e.clip === null ? '' : `:${e.clip}`
    const foot = [`${e.asset}${variant}${pose}`, `${e.asset}${variant}`, `${e.asset}${pose}`, e.asset].map((k) => FOOTPRINTS[k]).find((p) => p !== undefined) ?? []
    const ground = e.at.y + (AS_PLACED.test(e.key) ? 0 : groundAt(level, e.at)), rough = ROUGH_DRAWN.exec(e.key)?.[1]
    // What stands on a floor of it stands that much higher.
    return [{ print: foot, y: ground, its: '' }, { print: FLOORS[e.asset] === undefined ? [] : (FOOTPRINTS[`${e.asset}${variant}@floor`] ?? FOOTPRINTS[`${e.asset}@floor`] ?? []), y: ground + (FLOORS[e.asset] ?? 0) * e.scale, its: 'up:' }].flatMap(({ print, y, its }) => {
    const [low, high] = [y + 0.5 * e.scale, y + 1.65 * Math.max(1, e.scale)]
    const has = (p: Vec2): boolean => collidersIn(set, { min: { x: p.x - 0.25, z: p.z - 0.25 }, max: { x: p.x + 0.25, z: p.z + 0.25 } }, (c) => c.band === undefined || (c.band.from < high - 0.4 && c.band.to > low + 0.2)).some((c) => signedDistance(c.shape, p).distance < 0.2)
    const [cs, sn] = [exact.cos(e.facing), exact.sin(e.facing)]
    return print.filter(([x0, x1, z0, z1]) => {
      const [nx, nz] = [Math.max(1, Math.round((x1 - x0) / 0.3)), Math.max(1, Math.round((z1 - z0) / 0.3))]
      const most = 0.15 * nx * nz
      let bare = 0
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const [x, z] = [(x0 + ((i + 0.5) * (x1 - x0)) / nx) * e.scale, (z0 + ((j + 0.5) * (z1 - z0)) / nz) * e.scale]
        if (!has({ x: e.at.x + x * cs + z * sn, z: e.at.z - x * sn + z * cs }) && ++bare > most) return true
      }
      return false
    }).flatMap(([x0, x1, z0, z1, tall, through], i) => onRectangle([x0, x1, z0, z1], e.at, e.facing, e.scale).map((shape, k): Collider => ({
      // A rail one sees through stops him and no round.
      id: rough !== undefined ? `${rough}:${through === 1 ? 'rail' : 'drawn'}:${its}${i}` : `seen:${e.key}${its === '' ? '' : ':up'}#${i}${k === 0 ? '' : `:${k}`}`, shape, blocksMove: true, blocksSight: rough !== undefined && through !== 1, ...(rough !== undefined ? {} : { top: y + (tall ?? assetSpec(e.asset).size[1]) * e.scale }),
      band: { from: its === '' ? y - 0.5 : y, to: tall !== undefined ? y + tall * e.scale : rough === undefined ? high : y + 9 },
    })).flatMap((c): Collider[] => (rough === 'yard' && through === 1 && its === '' && Math.max(Math.abs(x0), x1, Math.abs(z0), z1) > YARD.fence.out && Math.min(x1 - x0, z1 - z0) < 0.1 ? overAndUnder(c, y, e.scale) : [c]))).filter((c) => door === undefined || signedDistance(c.shape, door).distance > KEEPER_GATE.widthMetres / 2)
    })
  })
}
/** A length of the keepers' yard's fence as it is drawn: the plank he climbs, and what is over his head (YARD.fence). */
const overAndUnder = (c: Collider, y: number, scale: number): Collider[] => {
  const top = y + YARD.fence.plank * scale
  return [{ ...c, id: c.id.replace(':rail:', ':rail:low:'), top, band: { from: c.band!.from, to: top } }, { ...c, band: { from: y + YARD.fence.over * scale, to: c.band!.to } }]
}
/** What has a floor one walks on (decks.ts), so high over its foot, in its own frame. */
const FLOORS: Readonly<Record<string, number>> = { 'building.yard': YARD.dock.high, 'platform.deck': DECK.high }
/** What hangs over the ground and is met by whoever comes under it on a bank: [x0, x1, z0, z1] of its own frame, and from and to what height over its foot. A deck's floor (two-2, 1479: one stood up under it, head and shoulders through its planks). */
const OVERHEAD: Readonly<Record<string, readonly (readonly [rect: readonly [number, number, number, number], from: number, to: number])[]>> = {
  'platform.deck': [[[-5.4, 5.4, -0.8, 2.85], 2.2, 3.8], [[-5.4, 2.1, -2.85, -0.8], 2.2, 3.8]],
}
const overhead = (level: BreachLevel, drawn: readonly EntityView[]): Collider[] => drawn.flatMap((e) => (OVERHEAD[e.asset] ?? []).flatMap(([rect, from, to], i) => {
  const y = e.at.y + (AS_PLACED.test(e.key) ? 0 : groundAt(level, e.at))
  return onRectangle(rect, e.at, e.facing, e.scale).map((shape, k): Collider => ({ id: `seen:${e.key}:over:${i}${k === 0 ? '' : `:${k}`}`, shape, blocksMove: true, blocksSight: false, lets: 'animal', band: { from: y + from, to: y + to } }))
}))

/**
 * 657 (playtest day-6, 2026-12-27: "the counter of the hut lets me climb into the ceiling"): a hut's roof, to his head. The rules knew of none: off the ammunition chest before its counter he walked on to that with his eye a hand's
 * breadth deep in the roof. Now he ducks under it, over the counter (ground/sills.ts), or is held. No animal asks it. Named as a deck's floor is, so that whoever looks for walls looks past it.
 */
const hutRoofs = (level: BreachLevel): Collider[] => {
  const huts = new Set(level.geometry.colliders.map((c) => c.id))
  return level.stations.filter((s) => huts.has(counterId(s.cell))).map(({ cell }) => {
    const c = cellCentreWorld(cell, level.cellWorldMetres), y = groundAt(level, c), { from, to } = NIGHT_BODIES.hutRoof
    return { id: `seen:station:${cell}:over:roof`, shape: { kind: 'box', ...hutBox(c, turnOfHut(level, cell), ...NIGHT_BODIES.hut) }, blocksMove: true, blocksSight: false, lets: 'animal', band: { from: y + from, to: y + to } }
  })
}

/** What the land's scenery has set at its own height already (view/landView.ts); a frame's own things are given flat. */
const AS_PLACED = /^(?!(station|building|way|lamp:station|room):)/

const HEAVY = 1.5
/** Whether a point lies on a drawn length of fence. */
const onLine = (e: EntityView, p: Vec2): boolean => {
  const [dx, dz] = [p.x - e.at.x, p.z - e.at.z]
  const [c, s] = [exact.cos(e.facing), exact.sin(e.facing)]
  return Math.abs(dx * s + dz * c) < 0.5 && Math.abs(dx * c - dz * s) < (e.length ?? 8) / 2 + 0.3
}
/** A line of fence as a wall so thick, that ends where the line did: its round ends would have shut the keepers' gate and the chute between two of them. */
function thickened(s: Extract<Collider['shape'], { kind: 'wall' }>): Collider['shape'] {
  const long = distance(s.a, s.b)
  const by = Math.min(0.49, (HEAVY - s.thickness) / 2 / Math.max(1e-6, long))
  const along = { x: (s.b.x - s.a.x) * by, z: (s.b.z - s.a.z) * by }
  return { ...s, a: { x: s.a.x + along.x, z: s.a.z + along.z }, b: { x: s.b.x - along.x, z: s.b.z - along.z }, thickness: HEAVY }
}

/** Metres: how finely the ground along a fence is asked, and by how much it may go up or down along one length of it. */
const ALONG = { every: 2, step: 0.3 } as const
/**
 * A fence or a gate as high as the ground it stands on, in lengths where that goes up or down along it. 2027-01-01: a stretch of 24 m had one height, taken at its middle, and on a slope he went under its foot at the low end, through wire he saw.
 */
function onItsGround(level: BreachLevel, c: Collider, shape: Collider['shape'], thick: boolean, tall: number): readonly Collider[] {
  const { min, max } = shapeBounds(shape), [a, b] = shape.kind === 'wall' ? [shape.a, shape.b] : [{ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }, null], long = b === null ? 0 : distance(a, b), n = b === null ? 1 : Math.max(1, Math.round(long / ALONG.every))
  const on = (t: number): Vec2 => (b === null ? a : { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
  // It stands on its pen's wall, and a gate at the wall's foot: from the lower ground beside it to over the higher.
  const beside = (p: Vec2): readonly [number, number] => { const ys = [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(([x, z]) => groundAt(level, { x: p.x + x!, z: p.z + z! })); return [Math.min(...ys), Math.max(...ys)] }
  const lengths: { from: number; to: number; low: number; high: number; first: readonly [number, number] }[] = []
  for (let i = 0; i < n; i++) {
    const [low, high] = beside(on((i + 0.5) / n)), last = lengths.at(-1)
    // A gate is one thing, and named as one.
    if (last !== undefined && (c.id.startsWith('gate:') || (Math.abs(last.first[0] - low) <= ALONG.step && Math.abs(last.first[1] - high) <= ALONG.step))) { last.to = i + 1; last.low = Math.min(last.low, low); last.high = Math.max(last.high, high) }
    else lengths.push({ from: i, to: i + 1, low, high, first: [low, high] })
  }
  return lengths.map((l, i): Collider => ({
    // The thick one stands on the wall and not down its face, where the wall itself stops you.
    ...c, ...(i === 0 ? {} : { id: `${c.id}.${i}` }), shape: lengths.length === 1 || shape.kind !== 'wall' ? shape : { ...shape, a: on(l.from / n), b: on(l.to / n) }, band: { from: thick ? l.high - 0.6 : l.low, to: l.high + tall },
  }))
}

/** Which of them are seen through whatever their height. */
const OPEN = /^(fence|gate|groundFence|mast):/

/** `level` with the height of every drawn thing that has not said its own. `stood`: what the night's frame draws standing still, beside its scenery (the stations, the shelter, the airfield's crate). */
export function withHeights(level: BreachLevel, park: ParkState, risk?: RiskRecord, stood: readonly EntityView[] = []): BreachLevel {
  const scenery = breachScenery(level, park, risk)
  // A moat pen's fence is a wall as thick as this (fence.heavy) where it is drawn as one.
  const heavy = scenery.entities.filter((e) => e.asset === 'fence.heavy' && e.key.startsWith('pen:'))
  const colliders = level.geometry.colliders.filter((c) => !/^(hide|torn|seen):/.test(c.id) && !(ROUGH.test(c.id) && stood.length > 0)).flatMap((c): Collider | readonly Collider[] => {
    if (c.band !== undefined) return c
    // The edge of the land is a rail one sees over, and nothing lies behind it: it holds him at any height, and no round.
    if (c.id.startsWith('site:')) return { ...c, blocksSight: false }
    // The mast over a hall stands on four legs, and had a post's body between them: he walked in under it through the iron.
    if (/^mast:\d+$/.test(c.id) && c.shape.kind === 'circle') {
      const { center } = c.shape, y = groundAt(level, center)
      return (FOOTPRINTS['prop.mast#1'] ?? []).flatMap(([x0, x1, z0, z1], i) => onRectangle([x0, x1, z0, z1], center, 0, 1).map((shape, k): Collider => ({ ...c, ...(i + k === 0 ? {} : { id: `${c.id}.${i}.${k}` }), shape, band: { from: y - 0.5, to: y + 2.6 } })))
    }
    // The command center as it is drawn, flat on eight sides with its door's posts out from the berm: a round one left the corners to walk into, and he stood in the wall and saw the room (2027-01-01); into the door as well, and there his hand was behind it.
    if (c.id === 'bunker:dome' && c.shape.kind === 'circle') {
      const { door, outward } = level.opening, out = forward(outward)
      return ([['dome', 'building.bunker:breached', c.shape.center], ['door', 'opening.door:closed', door]] as const).flatMap(([id, print, at]) =>
        (FOOTPRINTS[print] ?? []).flatMap(([x0, x1, z0, z1], i) => onRectangle([x0, x1, z0, z1], at, exact.atan2(out.x, out.z), 1).map((shape, k): Collider => ({ ...c, id: `bunker:${id}${i + k === 0 ? '' : `:${i}.${k}`}`, shape }))))
    }
    if (c.id.startsWith('way:wall:') && c.shape.kind === 'wall') {
      const { low, high } = wallFoot(c.shape.a, c.shape.b, (p) => groundAt(level, p))
      return { ...c, band: { from: low - 0.5, to: Math.max(high + 2.6, low + TOWN_WALL.high) } }
    }
    const tall = BODIES.find(([id]) => id.test(c.id))?.[1]
    if (tall === undefined) return c
    const { min, max } = shapeBounds(c.shape)
    const middle = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }
    if (!OPEN.test(c.id)) return { ...c, blocksSight: true, band: { from: groundAt(level, middle), to: groundAt(level, middle) + tall } }
    const shape = c.id.startsWith('fence:') && c.shape.kind === 'wall' && heavy.some((h) => onLine(h, middle)) ? thickened(c.shape) : c.shape
    return onItsGround(level, c, shape, shape !== c.shape, tall)
  })
  const drawn = [...scenery.entities, ...(scenery.life?.laid ?? [])].flatMap((e): Collider[] => {
    if (e.asset === 'fence.broken') return tornBay(e)
    const h = SOFT[e.asset]
    // A forest's heliconia keeps its high stem, with nothing low to hide behind (look.ts NIGHT_PLANTS); the land's own planting has its bodies.
    if (h === undefined || e.key.startsWith('land:') || (e.asset === 'plant.heliconia' && (e.variant ?? 0) < NIGHT_PLANTS.heliconiaLow)) return []
    return [lowWall(level, e, h.half, h.tall)]
  })
  const laid = [...colliders, ...drawn]
  const its = new Set(level.geometry.colliders)
  const seen = seenBodies(level, [...scenery.entities, ...(scenery.life?.laid ?? []), ...stood], [...laid, ...worldOf(level).set.colliders.filter((c) => !its.has(c))])
  return { ...level, geometry: { ...level.geometry, colliders: [...laid, ...seen, ...overhead(level, scenery.entities), ...hutRoofs(level)] } }
}
