/** Unit `breach-core`. Walking (r74, r80): stances, sprint time, forest, collisions, tunnels, stations. */
import type { Actor, BlockerKind, FirstPersonInput, PlayerState, Stance } from '../../contract/breach.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { blockerKindOf, levelColliders } from '../../level/geometry.ts'
import { GROUND, PLAYER } from '../data/breach.ts'
import { BODY, SHOULDER } from '../data/animals.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { SPECIES } from '../data/species.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { moveCircle, type Blocks } from '../geom/move.ts'
import { HEIGHTS } from '../data/ground.ts'
import { LAND } from '../data/land.ts'
import { climbedFrom, feetOf, fitsAt, floorAt, isEdge, roofAt, settled, stopsAt, underFoot, worldOf, type World } from '../ground/world.ts'
import { wadedStep, wades } from '../ground/wade.ts'
import { borneBack, turnedInput, turnsBack } from './turnedBack.ts'
import { footingOf } from '../ground/ways.ts'
import { walkBelow, zoneBelow, type Barred } from './roomPlace.ts'
import { underGround, offTheGround } from './aloft.ts'
import { collidersIn, type ColliderSet } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { bearsHim, getsOver, lowTop, pastThings, squeezed, topOf } from './pastThings.ts'
import { sillsOf, sillUnder } from '../ground/sills.ts'
import { add, distance, dot, forward, length, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

/**
 * One tick of movement with `moveCircle` against `levelColliders(level)`. Returns the new player and the cells walked. `led`: your hands are taking you through a gate or
 * up a ladder (rooms.ts), so that nothing over the place you are at that moment makes you duck. `gone`: what stood here and does not any more (tunnels.ts goneOf). `barred`: the ways whose doors below do not open (roomDoors.ts). `flees`: something is after him, and an edge
 * holds him no longer than it must (HEIGHTS.lip).
 */
export function movePlayer(level: BreachLevel, player: PlayerState, input: FirstPersonInput, dt: number, led = false, gone: ReadonlySet<string> = NONE, barred?: Barred, flees = false): { readonly player: PlayerState; readonly walkedCells: number } {
  const over = level.heights !== undefined && player.underground === null
  // Under a low deck or in a culvert you stay down, whatever you ask for (src/core/ground).
  // (Between two things he is narrower, and no lower.)
  // Nor does he duck for what a crouch goes through no better: a wall he stands against.
  // 493: in water over his knees he neither ducks nor runs.
  const wet = over ? wades(level, player.at, feetOf(level, player)) : null
  // 555: in a window he makes himself as low as its head has him, and does not run.
  const window = over && !input.crouch ? sillUnder(worldOf(level), player.at, feetOf(level, player), HEIGHTS.you.stand) : null
  if (wet !== null && wet.deep > LAND.wade.knees) input = { ...input, crouch: false, sprint: false }
  else if (window !== null) input = { ...input, crouch: true, sprint: false }
  else if (over && !led && !input.crouch && !fitsSo(level, player, HEIGHTS.you.stand) && fitsSo(level, player, HEIGHTS.you.crouch)) input = { ...input, crouch: true, sprint: false }
  // 2027-01-01: what lets nobody through turns him back by itself.
  const turned = over && !led ? turnsBack(level, player, stride(player, input, 0).dir, wet, dt) : undefined
  if (turned !== undefined) input = turnedInput(player, turned, input, dt)
  // r74, R21: at night the ground under you sets your pace; a keeper tunnel's floor is firm.
  const ground = player.underground !== null ? GROUND.firm : over ? paceAt(level, player, input) : groundSpeedAt(level, player.at)
  const { yaw, pitch, dir, stance, sprintLeft, winded, metres: flat } = stride(player, input, dt)
  const metres = flat * ground

  // lane/room (src/contract/room.ts): under the room, below ground is the room and its tunnels; you leave it by a hatch (room.ts).
  const below = zoneBelow(level, player)
  const moved: { readonly at: Vec2; readonly underground: PenId | null; readonly feet?: number; readonly fell?: number; readonly lip?: number; readonly leant?: number | undefined } = player.underground === null
    ? walkAboveGround(level, player, turned !== undefined ? borneBack(turned, wet, dt) : wet === null ? scale(dir, metres) : wadedStep(wet, scale(dir, metres), dt), window === null ? input : { ...input, crouch: false }, dt, gone, flees)
    : below !== undefined
      ? { at: walkBelow(below, player.at, scale(dir, metres), barred), underground: player.underground }
      : walkTunnel(level, player.underground, player.at, scale(dir, metres))

  const inside = moved.underground === null && !offTheGround(level, moved) ? insideOf(level, moved.at) : null
  const step = distance(player.at, moved.at)
  const { winded: _was, feet: _feet, fell: _fell, lip: _lip, brink: _brink, leant: _leant, peers: _peers, turnedBack: _turned, ...body } = player
  // 599: he looks over it for as long as he pushes, and stands up again.
  const P = HEIGHTS.lip.peers, peers = moved.fell !== undefined ? 0 : Math.max(0, Math.min(1, (player.peers ?? 0) + ((moved.lip ?? 0) > 0 ? dt / P.seconds : -dt / P.back)))
  // R371: he knows of the edge while he is by it, and once he has let go of the key the next push is meant.
  const known = moved.lip !== undefined && player.brink === undefined ? { at: player.at } : player.brink, brink = known === undefined || moved.fell !== undefined || distance(known.at, moved.at) > HEIGHTS.lip.knows ? undefined : (moved.lip ?? 0) > 0 ? known : { ...known, anew: true as const }
  const next: PlayerState = {
    ...body,
    ...(winded ? { winded } : {}),
    ...(turned === undefined ? {} : { turnedBack: turned }),
    at: moved.at,
    yaw,
    pitch,
    stance,
    sprintLeft,
    underground: moved.underground,
    inside,
    walkedMetres: player.walkedMetres + step,
    ...(moved.feet === undefined ? {} : { feet: moved.feet }),
    ...(moved.fell === undefined ? {} : { fell: moved.fell }),
    ...(moved.lip === undefined ? {} : { lip: moved.lip }),
    ...(moved.leant === undefined ? {} : { leant: moved.leant }),
    ...(brink === undefined ? {} : { brink }),
    ...(peers === 0 ? {} : { peers }),
  }
  // r89: only walking above ground outside stations counts toward the headline's next strike.
  const counts = !underGround(level, moved) && inside === null && !underGround(level, player)
  return { player: next, walkedCells: counts ? step / level.cellWorldMetres : 0 }
}

/** Whether he stands on something low that only stands about, clear of the ground under it. */
function upOnIt(level: BreachLevel, at: Vec2, feet: number): boolean {
  const w = worldOf(level)
  return feet - underFoot(w, at, feet) > HEIGHTS.step && lowTop(w, at, feet) > feet - 0.15
}
/** Whether he begins with this step to climb over something: his feet come up where he stands. */
export const climbs = (level: BreachLevel, before: PlayerState, after: PlayerState): boolean =>
  level.heights !== undefined && before.underground === null && after.underground === null && before.up === undefined && before.jeep === undefined && distance(before.at, after.at) < 1e-6 &&
  feetOf(level, after) > feetOf(level, before) + 0.01 && feetOf(level, before) - underFoot(worldOf(level), before.at, feetOf(level, before)) < 0.05

/** The share of the pace the ground leaves on a night with heights: by what it is, less going up a slope, half of it in the air. */
function paceAt(level: BreachLevel, player: PlayerState, input: FirstPersonInput): number {
  if (player.fell !== undefined) return 0.5
  const feet = feetOf(level, player)
  // 494 (playtest far-10, 2026-12-27: "walked through a stack of boards", "through a fallen trunk on the road"; he had got over both at a run, in half a second and without a sound): on top of what he climbs he goes no faster than he climbs.
  if (sillUnder(worldOf(level), player.at, feet, HEIGHTS.you.stand) !== null) return HEIGHTS.sill.pace
  // And until he is down from it: at a run he had sailed two metres on through the air (555).
  if (upOnIt(level, player.at, feet) || feet - underFoot(worldOf(level), player.at, feet) > HEIGHTS.step) return HEIGHTS.past.pace
  const { dir } = stride(player, input, 0)
  const rise = floorAt(worldOf(level), add(player.at, scale(dir, 0.5)), feet) - feet
  if (rise > HEIGHTS.step && rise <= HEIGHTS.clamber.metres) return HEIGHTS.clamber.pace
  const climb = rise > 0 && rise <= HEIGHTS.step ? Math.max(LAND.climb.least, 1 - ((1 - LAND.climb.share) * rise) / 0.5) : 1
  return LAND.pace[footingOf(level, player.at, feet)] * climb
}

/**
 * One tick of looking and stepping on firm ground (r80): the new yaw and pitch, the unit direction of
 * the step, the stance, the sprint time left and the metres walked. Sprint spends sprint time, which
 * comes back while you are not trying to sprint, or (R224) while you are winded and cannot.
 */
export function stride(player: PlayerState, input: FirstPersonInput, dt: number): { readonly yaw: number; readonly pitch: number; readonly dir: Vec2; readonly stance: Stance; readonly sprintLeft: number; readonly winded: true | undefined; readonly metres: number } {
  const yaw = wrapAngle(player.yaw + input.yawDelta)
  const pitch = Math.max(-PLAYER.pitchLimit, Math.min(PLAYER.pitchLimit, player.pitch + input.pitchDelta))
  const wish = add(scale(right(yaw), input.moveX), scale(forward(yaw), input.moveZ))
  const push = Math.min(1, length(wish))
  const dir = push === 0 ? wish : scale(wish, push / length(wish))
  const wantsSprint = input.sprint && !input.crouch && push > 0 && player.winded !== true
  const sprintTime = wantsSprint ? Math.min(dt, player.sprintLeft) : 0
  const sprintLeft = wantsSprint
    ? player.sprintLeft - sprintTime
    : Math.min(PLAYER.sprintSeconds, player.sprintLeft + PLAYER.sprintRecoverPerSecond * dt)
  const spent = PLAYER.secondWindSeconds > 0 && (player.winded === true ? sprintLeft < PLAYER.secondWindSeconds - 1e-9 : sprintLeft <= 1e-9)
  const winded = spent ? true : undefined
  const stance: Stance = input.crouch ? 'crouch' : sprintTime > 0 ? 'sprint' : 'walk'
  const pace = input.crouch ? PLAYER.crouch : PLAYER.walk
  return { yaw, pitch, dir, stance, sprintLeft, winded, metres: PLAYER.sprint * sprintTime + pace * (dt - sprintTime) }
}

/** The station or strongpoint the point is in, by the cell the rules name it by. */
export function insideOf(level: BreachLevel, at: Vec2): SiteCell | null {
  for (const zone of level.geometry.safeZones) {
    // On ground with heights the strongpoint's walls stand as they are drawn, and nobody is in them: its square, wider than they are at every corner, was an unseen wall.
    if (zone.kind === 'underground' || (zone.kind === 'strongpoint' && level.heights !== undefined)) continue
    const { min, max } = zone.bounds
    if (at.x >= min.x && at.x <= max.x && at.z >= min.z && at.z <= max.z) return zone.kind === 'strongpoint' ? level.strongpoint : zone.cell
  }
  const cell = cellOfWorld(at, level.cellWorldMetres)
  if (cell === null) return null
  const kind = level.grid[cell]
  // The strongpoint is inside its drawn walls, its safe zone; a station is its whole cell, on ground with heights its hut and
  // its porch, the rest of the cell being banks and walk like any other.
  if (kind === 'station') return level.land !== undefined && distance(at, cellCentreWorld(cell, level.cellWorldMetres)) > LAND.stationMetres ? null : cell
  return null
}

const blocksMove: Blocks = (c) => c.blocksMove

const NONE: ReadonlySet<string> = new Set()
/** A post on a drop's rim: he goes up between two of them, or round one. */
const isBollard = (c: Collider): boolean => c.id.startsWith('bollard:')

/** Whether there is room for him so `tall` where he is: under nothing low, though he is between two things or on top of one. */
function fitsSo(level: BreachLevel, player: PlayerState, tall: number): boolean {
  const w = worldOf(level), feet = feetOf(level, player)
  if (fitsAt(w, player.at, feet, PLAYER.radius, tall)) return true
  const ground = underFoot(w, player.at, feet), stops = stopsAt(w, player.at, feet, tall), rest: Blocks = (c) => stops(c) && !getsOver(w, c, ground) && !bearsHim(w, c, feet)
  const clear = (r: number): boolean => collidersIn(w.set, { min: { x: player.at.x - r, z: player.at.z - r }, max: { x: player.at.x + r, z: player.at.z + r } }, rest).every((c) => signedDistance(c.shape, player.at).distance >= r - 1e-3)
  return roofAt(w.land, player.at, feet) >= feet + tall && (clear(PLAYER.radius) || (squeezed(w.set, player.at, rest) && clear(HEIGHTS.past.slim)))
}

function walkAboveGround(level: BreachLevel, player: PlayerState, delta: Vec2, input: FirstPersonInput, dt: number, gone: ReadonlySet<string>, flees: boolean): { at: Vec2; underground: PenId | null; feet?: number; fell?: number; lip?: number; leant?: number | undefined } {
  const from = player.at
  // r73: holding use at an open tunnel's hatch or lab door takes you underground.
  if (input.use) {
    const cell = cellOfWorld(from, level.cellWorldMetres)
    const tunnel = level.tunnels.find((t) => t.open && (t.hatch === cell || t.labDoor === cell))
    if (tunnel) return { at: from, underground: tunnel.pen }
  }
  if (level.heights === undefined) return { at: clampToBounds(level, slideStep(levelColliders(level), from, delta, blocksMove)), underground: null }
  // The one night: what stops you is what stands between your step and your head, and you stand on what is under your feet.
  const world = worldOf(level)
  const was = feetOf(level, player)
  // In a window as low as its head has him (555).
  const tall = Math.min(input.crouch ? HEIGHTS.you.crouch : HEIGHTS.you.stand, sillUnder(world, from, was, HEIGHTS.you.stand) ?? Infinity)
  const inHisWay = stopsAt(world, from, was, tall)
  // What he gets up on is before him till it bears him: a litter bin hides less than it is high, and was out of his way a hand before he was on it, and he sank back (2027-01-01).
  const stopped: Blocks = (c) => inHisWay(c) || (c.blocksMove && c.top !== undefined && c.band !== undefined && c.band.to <= was + HEIGHTS.step && c.top > was + HEIGHTS.step && getsOver(world, c, ground)), stops: Blocks = gone.size === 0 ? stopped : (c) => !gone.has(c.id) && stopped(c)
  // What only stands about gives, is led round or squeezed past (pastThings.ts). A top no more than a step over his feet is a floor to him.
  const ground = player.fell === undefined ? climbedFrom(world, from, was) : underFoot(world, from, was), R = PLAYER.radius, onRim = (c: Collider): boolean => isEdge(c) && was > ground + 0.03 && topOf(c) <= was + 0.05, meets: Blocks = (c) => stops(c) && !bearsHim(world, c, was) && !onRim(c)
  const asked = length(delta), ahead = asked > 0 ? add(from, scale(delta, 0.12 / asked)) : from
  // On what is low he leans first, and is not led round it; then he is up on it before he goes on. Until 2026-12-25 he went on at half his pace while his feet came up, and so through whatever it was.
  const against = input.crouch || asked === 0 ? [] : collidersIn(world.set, { min: { x: ahead.x - R, z: ahead.z - R }, max: { x: ahead.x + R, z: ahead.z + R } }, meets).filter((c) => signedDistance(c.shape, ahead).distance < R).filter((c, _, all) => !isBollard(c) || !all.some(isEdge))
  // Only where there is room for him on it: with a bridge over it or a second thing behind he came up, met that, and sank, again and again.
  const up = Math.max(...against.map(topOf)), low = Math.min(tall, ...against.map((c) => sillsOf(world).get(c) ?? Infinity)), upThere = stopsAt(world, from, up, low)
  // Up a cut's edge he looks a step farther: the rail or the fence that stands on it is what holds him, from below.
  const onto = asked > 0 && against.some(isEdge) ? add(from, scale(delta, 0.4 / asked)) : ahead
  const leans = against.length > 0 && against.every((c) => getsOver(world, c, ground)) && roofAt(world.land, from, was) >= up + low && collidersIn(world.set, { min: { x: onto.x - R, z: onto.z - R }, max: { x: onto.x + R, z: onto.z + R } }, (c) => upThere(c) && !bearsHim(world, c, up) && !gone.has(c.id) && !(isEdge(c) && topOf(c) <= up + HEIGHTS.step) && !(isBollard(c) && against.some(isEdge))).every((c) => signedDistance(c.shape, onto).distance >= R - 0.02)
  if (leans && ((player.stoppedMetres ?? 0) >= HEIGHTS.past.leans || (player.leant ?? 0) >= HEIGHTS.past.along)) return { at: from, underground: null, feet: Math.min(up, was + HEIGHTS.clamber.speed * dt), leant: player.leant }
  const gap = squeezed(world.set, from, meets)
  const plain = gap ? moveCircle(world.set, from, scale(delta, HEIGHTS.past.pace), HEIGHTS.past.slim, meets).position : slideStep(world.set, from, delta, meets)
  // 447: come at aslant it had him slide along it at his whole pace, a low hedge he looked over, for six seconds and twice: pushed at so far and not merely gone along, he is up on it all the same.
  const slid = leans ? distance(plain, from) : 0, leant = leans && (slid < 1e-9 || dot(sub(plain, from), delta) / (slid * asked) < HEIGHTS.past.aslant) ? (player.leant ?? 0) + asked : undefined
  const by = asked > 0 && !leans && dot(sub(plain, from), delta) / asked < asked * 0.3 ? pastThings(world.set, from, delta, meets, !input.crouch) : null
  const went = clampToBounds(level, by === null ? plain : add(from, by))
  const at = distance(went, from) < 1e-6 && asked > 0 ? (letOut(world, from, was, tall) ?? went) : went
  // On top of what he got over, as on ground of that height, until no part of him is over it; and then he lets himself down from it, and does not fall.
  const stands = player.fell === undefined && ground < was - HEIGHTS.step, off = (p: Vec2): boolean => stands && was - Math.max(underFoot(world, p, was), lowTop(world, p, was)) <= HEIGHTS.past.down.metres
  // 564: up at a cut's low edge, and going over it, he does not sink before a foot of his is on the ground there.
  // And up there he is up: asked again how high it was, from the ground at its very foot, which lay lower than where he had begun to climb, he sank back, four times and with the sound of it; at a run he was over before (2027-01-01).
  const rim = asked === 0 || was < ground + 0.03 ? -Infinity : Math.max(...collidersIn(world.set, { min: { x: ahead.x - R, z: ahead.z - R }, max: { x: ahead.x + R, z: ahead.z + R } }, (c) => isEdge(c) && (player.fell === undefined || getsOver(world, c, ground)) && topOf(c) > ground + 0.03 && was >= topOf(c) - HEIGHTS.step - 1e-6)
    .filter((c) => signedDistance(c.shape, ahead).distance < Math.min(R, signedDistance(c.shape, from).distance + 1e-9)).map(topOf))
  const settles = (p: Vec2): number => {
    if (rim > underFoot(world, p, was) + 0.1) return Math.min(rim, was + HEIGHTS.clamber.speed * dt)
    const top = lowTop(world, p, was)
    if (off(p) && Math.max(top, underFoot(world, p, was)) < was - HEIGHTS.step) return Math.max(top, underFoot(world, p, was), was - HEIGHTS.past.down.speed * dt)
    if (top <= underFoot(world, p, was)) return settled(world, p, was, dt)
    return top < was - HEIGHTS.step ? Math.max(top, was - HEIGHTS.fall.speed * dt) : Math.min(top, was + 2 * HEIGHTS.clamber.speed * dt)
  }
  // Up nothing higher than your waist, where a cut's side has no wall of its own either (a stream's bank by a yard's corner).
  if (underFoot(world, at, was) > was + HEIGHTS.clamber.metres + 1e-6 && underFoot(world, from, was) <= was + HEIGHTS.step) return { at: from, underground: null, feet: settles(from) }
  const drops = (p: Vec2): boolean => !off(p) && Math.max(underFoot(world, p, was), lowTop(world, p, was)) < was - HEIGHTS.lip.from
  if (player.fell === undefined && drops(at) && !drops(from)) {
    const lip = input.moveZ > 0 && Math.abs(input.moveX) <= input.moveZ ? (player.lip ?? 0) + dt : 0
    const L = HEIGHTS.lip, runs = input.sprint && !input.crouch && player.sprintLeft > 0
    if (lip < (player.brink?.anew === true ? (flees ? L.anewFlees : L.anew) : runs ? (flees && input.moveZ > 0 ? 0 : L.run) : flees ? L.flees : L.seconds)) {
      // Along it he goes on.
      const held = [{ x: delta.x, z: 0 }, { x: 0, z: delta.z }].map((d) => clampToBounds(level, slideStep(world.set, from, d, meets))).filter((p) => !drops(p))
        .sort((p, q) => distance(q, from) - distance(p, from))[0] ?? from
      return { at: held, underground: null, feet: settles(held), lip }
    }
  }
  // On a rim he stands, however low the ground at its foot.
  const feet = settles(at), falling = !off(at) && rim <= underFoot(world, at, was) + 0.1 && feet > Math.max(lowTop(world, at, was), underFoot(world, at, feet)) + HEIGHTS.step
  return { at, underground: null, feet, ...(falling ? { fell: (player.fell ?? 0) + was - feet } : {}), leant }
}

/**
 * A step out for one whose body stands in a wall, toward the nearest place on his own floor where it would not; null for one who only stands against something.
 * In the slanted corner of a sunk pen's edge a scripted player pushed every way for half an hour and never moved (sprawling seed 7, 2026-12-23).
 */
function letOut(world: World, from: Vec2, feet: number, tall: number): Vec2 | null {
  const r = PLAYER.radius
  const room = (p: Vec2, y: number): number => Math.min(...collidersIn(world.set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, stopsAt(world, p, y, tall)).map((c) => signedDistance(c.shape, p).distance), r)
  if (room(from, feet) > r - 0.08) return null
  for (let d = 0.1; d < 1.35; d += 0.1) for (let k = 0; k < 16; k++) {
    const to = { x: exact.cos((k * Math.PI) / 8) * d, z: exact.sin((k * Math.PI) / 8) * d }, p = add(from, to), y = underFoot(world, p, feet)
    if (Math.abs(y - feet) <= HEIGHTS.step && room(p, y) >= r - 1e-3) return add(from, scale(to, Math.min(1, LET_OUT / d)))
  }
  return null
}
/** Metres a tick. */
const LET_OUT = 0.1

/** One step of a walker against what `blocks` it: round posts, along walls and round their ends (the feel lane). */
function slideStep(set: ColliderSet, from: Vec2, delta: Vec2, blocks: Blocks): Vec2 {
  const step = roundPosts(set, from, delta, blocks)
  const { position } = moveCircle(set, from, step, PLAYER.radius, blocks)
  // The feel lane, round two (step 4): stopped near a wall's end, the step turns along the wall toward it.
  const turned = roundCorner(set, from, step, position, blocks) ?? slideAlong(set, from, step, position, blocks)
  const round = turned === null ? position : moveCircle(set, from, turned, PLAYER.radius, blocks).position
  return distance(from, round) > distance(from, position) ? round : position
}

/**
 * The feel lane, round two (step 4; round one left "a runner pushed past a post can still stop dead against the corner
 * of a box made of walls (a relay case)"): a step stopped short (it made less than half its length) by a wall or a box
 * whose end, along its face the way the step leans (the nearer end for a step straight at it), is within
 * PLAYER.cornerMetres, and past which the wall's line is free (a corner, not the joint with a fence's next span), is
 * turned along that face toward the end at its full length, so a runner held into an outside corner slides round it
 * as round a post. At an inside corner the turned step meets the other wall and stops there:
 * the caller keeps whichever step went farther.
 */
function roundCorner(set: ColliderSet, from: Vec2, step: Vec2, reached: Vec2, blocks: Blocks): Vec2 | null {
  const metres = length(step)
  if (metres === 0 || dot(sub(reached, from), step) / metres >= metres / 2) return null
  const best = faceHit(set, reached, step, blocks)
  if (best === null) return null
  const axis = sub(best.b, best.a)
  const span = length(axis)
  if (span === 0) return null
  const u = scale(axis, 1 / span)
  const t = dot(sub(reached, best.a), u)
  const lean = dot(step, u)
  const toB = Math.abs(lean) > 0.1 * metres ? lean > 0 : span - t < t
  const left = Math.max(0, toB ? span - t : t)
  if (left > PLAYER.cornerMetres) return null
  // An end is a corner only where the wall's line goes on free past it: not a joint with the next span of a fence.
  const end = toB ? best.b : best.a
  const r = PLAYER.radius
  const past = add(end, scale(u, (toB ? 1 : -1) * (r + best.half + 0.05)))
  const there = collidersIn(set, { min: { x: past.x - r, z: past.z - r }, max: { x: past.x + r, z: past.z + r } }, blocks)
  if (there.some((c) => signedDistance(c.shape, past).distance < r)) return null
  return scale(u, toB ? metres : -metres)
}

/**
 * Round sixteen, Addendum 21 (f) (night-local-6: "I ran into a picnic table, a wall, a building front and a fence, and
 * stopped dead each time"): a step held short by a wall's or a box's face that leans along it by more than
 * PLAYER.slideLeanDegrees from straight at it is turned along that face at its full length, so you slide along what
 * you hit at the pace you ran; only a step nearly straight at a face stops there.
 */
function slideAlong(set: ColliderSet, from: Vec2, step: Vec2, reached: Vec2, blocks: Blocks): Vec2 | null {
  const metres = length(step)
  if (metres === 0 || dot(sub(reached, from), step) / metres >= metres * 0.99) return null
  const best = faceHit(set, reached, step, blocks)
  if (best === null) return null
  const axis = sub(best.b, best.a)
  const span = length(axis)
  if (span === 0) return null
  const u = scale(axis, 1 / span)
  const lean = dot(step, u)
  if (Math.abs(lean) < exact.sin((PLAYER.slideLeanDegrees * Math.PI) / 180) * metres) return null
  return scale(u, lean > 0 ? metres : -metres)
}

/** The wall's or box's face the circle stopped at `reached` is pressed against, a step on along `step`. */
function faceHit(set: ColliderSet, reached: Vec2, step: Vec2, blocks: Blocks): { a: Vec2; b: Vec2; half: number } | null {
  const metres = length(step)
  const ahead = add(reached, scale(step, 0.05 / metres))
  const r = PLAYER.radius
  const near = collidersIn(set, { min: { x: ahead.x - r, z: ahead.z - r }, max: { x: ahead.x + r, z: ahead.z + r } }, (c) => blocks(c) && c.shape.kind !== 'circle')
  let best: { a: Vec2; b: Vec2; half: number; gap: number } | null = null
  for (const { shape } of near) {
    const faces: [Vec2, Vec2, number][] =
      shape.kind === 'wall'
        ? [[shape.a, shape.b, shape.thickness / 2]]
        : shape.kind === 'box'
          ? [
              [shape.min, { x: shape.max.x, z: shape.min.z }, 0],
              [{ x: shape.max.x, z: shape.min.z }, shape.max, 0],
              [shape.max, { x: shape.min.x, z: shape.max.z }, 0],
              [{ x: shape.min.x, z: shape.max.z }, shape.min, 0],
            ]
          : []
    for (const [a, b, half] of faces) {
      const gap = distance(ahead, closestOn(a, b, ahead)) - half
      if (gap < r && (best === null || gap < best.gap)) best = { a, b, half, gap }
    }
  }
  return best
}

/** The point of segment a-b nearest `p`. */
function closestOn(a: Vec2, b: Vec2, p: Vec2): Vec2 {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 === 0) return a
  return add(a, scale(ab, Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2))))
}

/**
 * The feel lane, round one (PLAYER.postMetres): a step that would take you into a post is turned along the post's
 * edge, keeping its length, so a runner slides round a post as fast as he ran at it; only a step straight at its
 * middle stops there. Walls and boxes slide as moveCircle slides.
 */
function roundPosts(set: ColliderSet, from: Vec2, delta: Vec2, blocks: Blocks): Vec2 {
  const metres = length(delta)
  if (metres === 0) return delta
  const reach = metres + PLAYER.postMetres + PLAYER.radius
  const posts = collidersIn(set, { min: { x: from.x - reach, z: from.z - reach }, max: { x: from.x + reach, z: from.z + reach } }, (c) => blocks(c) && c.shape.kind === 'circle' && c.shape.radius <= PLAYER.postMetres)
  let step = delta
  for (const { shape } of posts) {
    if (shape.kind !== 'circle' || distance(add(from, step), shape.center) >= shape.radius + PLAYER.radius) continue
    const out = sub(from, shape.center)
    const gap = length(out)
    if (gap === 0) continue
    const normal = scale(out, 1 / gap)
    const along = sub(step, scale(normal, dot(step, normal)))
    const side = length(along)
    if (side > 1e-9) step = scale(along, metres / side)
  }
  return step
}

/**
 * Underground you walk the tunnel from its lab door to its hatch, `lengthCells` long whatever the
 * straight line between them; walking on past either end brings you up there.
 */
function walkTunnel(level: BreachLevel, pen: PenId, from: Vec2, delta: Vec2): { at: Vec2; underground: PenId | null } {
  const tunnel = level.tunnels.find((t) => t.pen === pen)
  if (!tunnel) return { at: from, underground: null }
  const a = cellCentreWorld(tunnel.labDoor, level.cellWorldMetres)
  const b = cellCentreWorld(tunnel.hatch, level.cellWorldMetres)
  const axis = sub(b, a)
  const span = length(axis)
  if (span === 0) return { at: a, underground: null }
  const along = scale(axis, 1 / span)
  const t0 = Math.max(0, Math.min(1, dot(sub(from, a), along) / span))
  const t = t0 + dot(delta, along) / (tunnel.lengthCells * level.cellWorldMetres)
  if (t > 1) return { at: b, underground: null }
  if (t < 0) return { at: a, underground: null }
  return { at: lerp(a, b, t), underground: pen }
}

function clampToBounds(level: BreachLevel, p: Vec2): Vec2 {
  const { min, max } = level.geometry.bounds
  const r = PLAYER.radius
  return { x: Math.max(min.x + r, Math.min(max.x - r, p.x)), z: Math.max(min.z + r, Math.min(max.z - r, p.z)) }
}

/** The share of walking speed on the ground at `at` (r74, R21); firm off the site. */
export function groundSpeedAt(level: BreachLevel, at: Vec2): number {
  const cell = cellOfWorld(at, level.cellWorldMetres)
  return cell === null ? 1 : (level.geometry.groundSpeed[cell] ?? 1)
}

export function wrapAngle(a: number): number {
  const turn = 2 * Math.PI
  const w = ((a % turn) + turn) % turn
  return w > Math.PI ? w - turn : w
}

/**
 * Round eleven (BODY): how far from its middle line a living animal's body stops you, and how far that line runs before and behind its middle; null for one that does not. A
 * large one is as long and as wide as it is drawn: a circle half its length round it, till 2026-12-23, was three metres of nothing to either side of a sleeping triceratops,
 * between it and a rock (two-4 pushed at it for fifty seconds, 1409 to 1458).
 */
export function bodyOf(kind: Actor['kind']): { readonly wide: number; readonly half: number } | null {
  if (kind === 'velociraptor' || kind === 'dilophosaurus') return { wide: BODY[kind], half: 0 }
  // R371: a diplodocus is over his head, and its legs are what he meets.
  if (kind === 'diplodocus') return SHOULDER.legs
  if (kind === 'compy' || SPECIES[kind].breach.role.kind !== 'large') return null
  const [across, , long] = assetSpec(kind === 'tyrannosaurus' ? 'animal.apex' : `animal.${kind}`).size
  const wide = across / 2 + BODY.largeOver
  return { wide, half: long / 2 - wide }
}

/**
 * Round eleven (BODY): a step that would take you into a living animal's body stops at it (you slide
 * round it as round a post); an animal that comes onto you does not push you.
 */
export function stopAtBodies(level: BreachLevel, before: Vec2, after: Vec2, actors: readonly Actor[], feet?: number): Vec2 {
  let at = after
  for (const a of actors) {
    // One on another floor, or over a cut's edge, is not in your way.
    if (a.mode === 'dead' || (feet !== undefined && Math.abs(feetOf(level, a) - feet) > HEIGHTS.you.stand)) continue
    const body = bodyOf(a.kind)
    if (body === null) continue
    const limit = body.wide + PLAYER.radius
    const along = scale(forward(a.facing), body.half)
    const nearest = (p: Vec2): Vec2 => (body.half === 0 ? a.at : closestOn(sub(a.at, along), add(a.at, along), p))
    const [spine, spineWas] = [nearest(at), nearest(before)]
    const gap = distance(at, spine)
    const was = distance(before, spineWas)
    if (gap >= limit || gap >= was) continue
    const out = gap > 1e-9 ? scale(sub(at, spine), 1 / gap) : scale(sub(before, spineWas), 1 / Math.max(was, 1e-9))
    const target = add(spine, scale(out, Math.min(limit, was)))
    const world = feet === undefined ? null : worldOf(level)
    at = moveCircle(world?.set ?? levelColliders(level), before, sub(target, before), PLAYER.radius, world === null ? blocksMove : stopsAt(world, before, feet!, HEIGHTS.you.crouch)).position
  }
  return at
}

/**
 * Sound's ask of 2026-12-19T03:40Z: a step the input asked for that went less than half its length above ground (not into
 * or out of a refuge or a tunnel), against the water's edge or anything solid. `stoppedMetres` counts the asked metres
 * stopped in a row, and `bump` is said once per PLAYER.strideMetres of them.
 */
export function stoppedShort(level: BreachLevel, before: PlayerState, after: PlayerState, input: FirstPersonInput, dt: number): { readonly stoppedMetres: number | undefined; readonly bump: 'water' | 'solid' | null; readonly blocker?: BlockerKind; /** Whose fence, where it was a pen's. */ readonly pen?: number } {
  // Sound's 12:30Z line (stranger T's step.bump four times a second standing still): the pace times the push, so no key down asks for no metres.
  // What the ground and a roof leave of it: one who walked into a culvert upright was put on all fours, went half as far as asked, and heard a shoulder at every step
  // (two-4, 047 to 057); and so did one who climbed a grass bank.
  const low = after.stance === 'crouch' && !input.crouch ? { ...input, crouch: true, sprint: false } : input
  const s = stride(before, low, dt)
  const asked = s.metres * length(s.dir) * (level.heights !== undefined && before.underground === null ? paceAt(level, before, low) : 1)
  const went = distance(before.at, after.at)
  const above = before.underground === null && after.underground === null && before.inside === after.inside
  if (!above || asked <= 0 || went >= asked / 2) return { stoppedMetres: undefined, bump: null }
  const was = before.stoppedMetres ?? 0
  const now = was + asked
  // Nor is he knocked by nothing, where his foot checks at the lip of a drop (555: three thuds before a window he climbed out of): that is heard as stones (`brink`).
  if ((after.lip ?? 0) > 0) return { stoppedMetres: now, bump: null }
  // Getting up on what he leaned on.
  if (level.heights !== undefined && feetOf(level, after) > feetOf(level, before) + 0.01) return { stoppedMetres: now, bump: null }
  // On ground with heights the first knock is for one who is stopped, not for a tick's catch on the joint of two walls he slides along (2026-12-23: five knocks a
  // second down a culvert).
  const first = level.heights === undefined ? was === 0 : was < PLAYER.knockMetres && now >= PLAYER.knockMetres
  if (Math.floor(now / PLAYER.strideMetres) === Math.floor(was / PLAYER.strideMetres) && !first) return { stoppedMetres: now, bump: null }
  const reach = PLAYER.radius + PLAYER.strideMetres / 2
  const world = level.heights === undefined ? null : worldOf(level)
  const near = collidersIn(world?.set ?? levelColliders(level), { min: { x: after.at.x - reach, z: after.at.z - reach }, max: { x: after.at.x + reach, z: after.at.z + reach } }, world === null ? blocksMove : stopsAt(world, after.at, feetOf(level, after), after.stance === 'crouch' ? HEIGHTS.you.crouch : HEIGHTS.you.stand))
  const water = (level.heights !== undefined && (wades(level, after.at, feetOf(level, after))?.deep ?? 0) > LAND.wade.knees) || near.some((c) => c.id.startsWith('water:') && signedDistance(c.shape, after.at).distance <= reach)
  // Round twenty-one (sound's 17:39Z ask): the kind of the nearest of them, so a shut pen gate can rattle on its latch.
  const nearest = near.map((c) => ({ c, d: signedDistance(c.shape, after.at).distance })).sort((a, b) => a.d - b.d)[0]
  const blocker = nearest === undefined ? undefined : blockerKindOf(nearest.c)?.kind
  // 552 (playtest far-11, 2026-12-27: "fence shakes as loud as an alarm and nothing came", four times a second for as long as he pushed): what does not give he shakes once, until he has let go of it or come on.
  if (level.heights !== undefined && !first && !water) return { stoppedMetres: now, bump: null }
  return { stoppedMetres: now, bump: water ? 'water' : 'solid', ...(blocker === undefined ? {} : { blocker }), ...(blocker === 'penFence' ? { pen: Number(nearest!.c.id.split(':')[1]) } : {}) }
}
