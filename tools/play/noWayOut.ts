// Every place a night across the island cannot be ended from, looked for by machine on many islands: no night is played, each leg is laid and asked. Run over the newest build before each larger release
// (2026-12-25: three such places in a day, each on a few islands only; whoever came there stood till he closed the page).
//
//   node tools/play/noWayOut.ts --islands=1001-1150 [--days=18,20,22,24] [--players=sensible] [--jobs=6] [--states=DIR] [--only=reach,gates,keepers,ways,tunnels,holes,cable,again,jeeps,covers] [--keepers=tunnel|back]
//
// An island takes about a minute and a gigabyte; `--jobs` islands go side by side. In parts of ten minutes: --islands=1001-1030, 1031-1060 and so on. One line a leg, `ok` or `BAD` with what holds him,
// where, and why; at the end how many. `--states`: each finding as a night one can open on the page (`?state=`). The legs are those of one night: from each fork he goes on by one arm or the other.
// `--rest`: in place of that night's legs, the areas that are not in it (the scripted players seldom open some of them).
// `--drove=2`: he has driven so many cars on every road behind him: with two, each road ends its car at the large one that feeds across it (R418).
// `--far=2`: with so many gondolas from zone to zone laid over it first (tools/areas/farOn.ts).
// `--walked=FILE`: in place of `--islands`, the scripted nights of a file of ways.ts' rows, each by the way it took from zone to zone: a road goes by the zones seen before it, so the search's own way never lays
// the road a night stood still on (night 107:18, 2026-12-30: its last road was not asked). With ISLES, the islands they were played on.
// ISLES: a folder of islands ways.ts has kept, asked in place of today's (an island is another one as soon as its days go otherwise).
//
// - reach: a hall's door, keepers' gate, hut, road's end or jeep that is not come to from where he enters; ground he gets on to and not off, by the net and by his own body.
// - gates: an area's gate, a road's, the town's, open and all its jobs done, that his own body does not get through.
// - keepers: a keepers' gate, a small door in a big gate or a round door that E does not take him through, in and out, or that stands open and he does not walk through.
// - ways: a hall's door he does not get down by; no way below from its stair to the terminal or to another stair; up again, a place he does not get away from.
// - tunnels: a round door or a hall's door from which his own body does not come along his keepers' tunnels to an arch, wind its bars up and get away; and a way in that may stand open, from behind which he has, with something come in after him by it, no other
//   end, no door that is shut behind him and no room for a shot.
//   Every grate over them that a heavy one can break in by (breach/breaksIn.ts) is broken meanwhile.
// - holes: one of those grates, broken, by whose earth his own body does not come along the tunnel, from any side to any other; or that does not take him up and out over it to each of its sides, to where he can take a step, and down again.
// - cable: the high land's own way: from its gate to the stair, over the land and down to the siren's wheel by plain steps and E, nobody about. No board on the way to it: a `note`.
// - again: where a lost night begins again (each leg's gate; the hall, by whichever door he came in): no step, no terminal, no other stair.
// - jeeps: a place on the road where a jeep may stop for good, every so many metres, that he does not get away from as he gets down.
// - covers: something that stands on a gate's middle, before a keepers' gate or before a hall's door: a `note`, to be read and looked at. A body set
//   down in a block gets out of it by the rules, so the others say nothing of one that lies right on a lid.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Journey } from '../../src/contract/journey.ts'
import type { ZoneRoom } from '../../src/contract/room.ts'
import { withFar } from '../areas/farOn.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { withKind } from '../../src/core/testing/isleWith.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { nightLost } from '../../src/core/breach/hits.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { beforeDoor, clearBelow, casingAt, stairAt, terminalAt, tunnelLegs, onFoot } from '../../src/core/breach/roomPlace.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { shutOff, walksOf } from '../../src/core/breach/wayThrough.ts'
import { holesIn, rimOf } from '../../src/core/breach/holes.ts'
import { tickOf } from '../../src/core/ids.ts'
import { KINDS, kindOf, type HeartId, type Kind } from '../../src/core/data/areas.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { isLift } from '../../src/core/breach/chair.ts'
import { LEG_GATE } from '../../src/core/data/journey.ts'
import { WAY_OF } from '../../src/core/data/waysIn.ts'
import { onwardTo } from '../../src/core/ground/ways.ts'
import { below, feetOf, groundAt, inTheWay, isEdge, spotOf, worldOf } from '../../src/core/ground/world.ts'
import { onwardInTunnel, tunnelMetres, tunnelNet } from '../../src/core/ground/tunnelNet.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { floorBelow } from '../../src/core/land/place/below.ts'
import { roomsStep } from '../../src/core/scripted/roomsBot.ts'
import { netOf, nodeNear } from '../../src/core/ground/ways.ts'
import { goalsOf, nightGoesTo } from '../../src/core/journey/areas.ts'
import { cutJourney, layingOf, layLeg, onToLeg, stepInto } from '../../src/core/journey/legs.ts'
import { pointAlong } from '../../src/core/journey/roadLine.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { allClear, gatesOut, getsAway, getsOff, goesOn, stoodAt, throughGate, throughKeepers, turnTo } from './getsOff.ts'
import { seedsOf } from './one-night.ts'

/** `only`: it stands where it should not, and he gets by. */
interface Found { readonly what: string; readonly at: Vec2; readonly why: string; readonly act?: BreachAct; readonly only?: true }
type Check = 'reach' | 'gates' | 'keepers' | 'ways' | 'tunnels' | 'holes' | 'cable' | 'again' | 'jeeps' | 'covers'

/** Every so many metres of a road a jeep is stopped, metres; below ground he is asked for on a floor of squares so wide. */
const JEEP_EVERY = 20, FINE = 0.1

const mean = (act: BreachAct): Vec2 => { const { level } = act; return level.road !== undefined ? level.road.ends[1]!.at : level.way!.town.at }
function reach(act: BreachAct): Found[] {
  const s = shutOff(act.level)
  return [...s.lost.map((g): Found => ({ what: `not come to: ${g.name}`, at: g.at, why: g.through() })), ...s.held.filter((h) => !getsOff(act, h)).map((h) => ({ what: `holds him: ${h.square.toFixed(1)} m2${h.pen === undefined ? '' : ` in pen ${h.pen}`}`, at: h.at, why: h.through(), act: stoodAt(act, h.at, 0, h.at.y) }))]
}

function gates(act: BreachAct): Found[] {
  const open = allClear(act)
  return gatesOut(act.level).flatMap((e): Found[] => {
    const front = forward(e.yaw)
    // Where he stopped who went for its middle: what bars that may stand well before the gate.
    let stopped: Vec2 | null = null
    const by = [0, 1.5, -1.5, 3, -3, 4, -4].filter((off) => {
      const went = throughGate(open, e, off)
      if (off === 0 && went?.over === false) stopped = went.stopped.breach.player.at
      return went?.over === true
    })
    // By its middle, as one walks up to it: a gate with a hut in it let him by at its piers alone, and who went for the middle stood there (island 5, 2026-12-25).
    return by.includes(0) ? [] : [{ what: by.length === 0 ? `the gate to ${e.to} is not gone through` : `the gate to ${e.to} is gone through by its side alone (${by.join(', ')} m off its middle)`, at: stopped ?? e.at, why: standing(act, stopped ?? e.at, 1).join(', ') || 'nothing stands there', act: stoodAt(open, add(e.at, scale(front, 6)), turnTo(front, 0, { x: 0, z: 0 })) }]
  })
}

function keepers(act: BreachAct): Found[] {
  return (act.level.rooms ?? []).flatMap((r) => r.pens).filter((h) => h.fence === 'whole' || h.comesUp === true).flatMap((h) => (h.front === undefined ? [h.gate] : [h.front, h.gate]).flatMap((gate): Found[] => {
    const round = gate === h.gate && h.comesUp === true, its = `${round ? 'the round door' : gate === h.front ? 'the small door' : "the keepers' gate"} of pen ${h.pen}`
    for (const [name, to] of [['in', gate.inside], ['out', gate.outside]] as const) {
      const went = throughKeepers(act, h, name, gate)
      if (distance(went.act.breach.player.at, to) >= 0.6) return [{ what: `${its} does not take him ${name}`, at: gate.at, why: standing(act, gate.at, 0.6).join(', '), act: went.from }]
      // Out by a round door he is on its stair, and the tunnels are asked by themselves.
      if (round && name === 'out') continue
      // And past it he is not in something's way.
      const here = goesOn(went.act, TICK_HZ, () => ({})).act, goal = name === 'in' ? (h.keeps?.at ?? h.bed ?? gate.inside) : mean(act)
      if (!getsAway(here, goal, Math.max(1, Math.min(10, distance(to, goal) - 1.6)))) return [{ what: `${name} by ${its} he does not get away`, at: to, why: standing(act, to, 1).join(', '), act: here }]
    }
    return []
  }))
}

/** Everywhere he gets to on the floor below from a place of it, by his own body's rule. */
function floorFrom(room: ZoneRoom, from: Vec2): (p: Vec2, within: number) => boolean {
  const key = (i: number, j: number): number => (i + 5000) * 10000 + j + 5000, seen = new Set([key(0, 0)]), queue: (readonly [number, number])[] = [[0, 0]]
  for (let h = 0; h < queue.length; h++) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const [i, j] = [queue[h]![0] + di, queue[h]![1] + dj]
    if (seen.has(key(i, j)) || !clearBelow(room, { x: from.x + i * FINE, z: from.z + j * FINE })) continue
    seen.add(key(i, j)); queue.push([i, j])
  }
  return (p, within) => { const [ci, cj, r] = [Math.round((p.x - from.x) / FINE), Math.round((p.z - from.z) / FINE), Math.ceil(within / FINE)]; for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) if (seen.has(key(i, j)) && Math.hypot(from.x + i * FINE - p.x, from.z + j * FINE - p.z) <= within) return true; return false }
}
/** What he does not get to below from where he stands: the terminal, each stair. */
function shutBelow(act: BreachAct, room: ZoneRoom): string[] {
  const at = act.breach.player.at
  if (!clearBelow(room, at)) return ['he stands inside something']
  const gets = floorFrom(room, at), out: string[] = []
  // Before it, or as near as it answers from (terminalAt).
  const wheel = casingAt(room), winds = Array.from({ length: 24 }, (_, k) => add(wheel, { x: Math.cos((k * Math.PI) / 12) * 0.9, z: Math.sin((k * Math.PI) / 12) * 0.9 })).some((p) => gets(p, 0.2) && terminalAt(act.level, { ...act.breach, player: { ...act.breach.player, at: p } }) !== null)
  if (!winds) out.push('no way to the terminal')
  for (const w of room.ways) if (!gets(stairAt(w), 1.3)) out.push(`no way to the stair of way ${w.id}`)
  return out
}
/** Whoever begins again lies a while before his feet are his own. */
const WAKES = 3 * TICK_HZ
/** Whether his own body takes some steps there. */
const steps = (act: BreachAct): boolean => Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4).some((yaw) => distance(goesOn({ ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw } } }, WAKES + 3 * TICK_HZ, () => ({ moveZ: 1 })).act.breach.player.at, act.breach.player.at) > 1.5)

const leadsHome = (act: BreachAct): boolean => { const n = nodeNear(netOf(act.level), 'person', spotOf(act.level, act.breach.player), 1.5); return n !== -1 && walksOf(act.level).home[n] === 1 }
const isBelow = (act: BreachAct): boolean => below(act.level, spotOf(act.level, act.breach.player)) !== null

function ways(act: BreachAct): Found[] {
  return (act.level.rooms ?? []).flatMap((room) => room.ways.flatMap((w): Found[] => {
    const at = stoodAt(act, w.door.before, w.door.facing, beforeDoor(act.level, w))
    const down = goesOn(at, 40 * TICK_HZ, (a) => (a.breach.player.underground !== null && a.breach.rooms?.move === undefined ? null : { use: a.breach.player.underground === null }))
    if (down.act.breach.player.underground === null) return [{ what: `the hall's door ${w.id} does not let him down`, at: w.door.at, why: standing(act, w.door.at, 1).join(', '), act: at }]
    const out: Found[] = shutBelow(down.act, room).map((what) => ({ what: `down by the hall's door ${w.id}: ${what}`, at: w.door.at, why: 'below', act: down.act }))
    const foot = goesOn(down.act, 6 * TICK_HZ, () => ({}))
    // At the stair again, and out.
    const stair = stairAt(w), up = goesOn(foot.act, 25 * TICK_HZ, (a, t) => { const p = a.breach.player; if (p.underground === null && a.breach.rooms?.move === undefined) return null; return { use: t % 30 > 3 && t % 30 < 8, ...(a.breach.rooms?.move === undefined ? { yawDelta: Math.max(-0.3, Math.min(0.3, turnTo(p.at, p.yaw, stair))) } : {}) } })
    if (up.act.breach.player.underground !== null) out.push({ what: `the stair of way ${w.id} does not take him up`, at: w.door.at, why: standing(act, w.door.at, 1).join(', '), act: foot.act })
    else if (!isBelow(up.act) && (!leadsHome(up.act) || !getsAway(up.act, mean(act), Math.min(10, distance(up.act.breach.player.at, mean(act)) - 1.6)))) out.push({ what: `up by the hall's door ${w.id} he does not get away`, at: up.act.breach.player.at, why: standing(act, up.act.breach.player.at, 1.2).join(', '), act: up.act })
    return out
  }))
}

/** Along his keepers' tunnels on his own feet, from each of their doors to the nearest arch, its bars wound up, and out (R465). */
/** What comes in after him by a way that stands open (breach/animals/comesIn.ts): from behind each that may, whether he has another end to go to, a door that is shut behind him, or so many metres in a straight line to shoot along. */
const SHOT_METRES = 6
function followed(act: BreachAct): Found[] {
  const { level } = act, dug = level.land!.below!, into = (at: Vec2, out: Vec2): Vec2 => add(at, scale(out, -1.3))
  const ends = [...dug.mouths.map((m) => ({ key: `the arch of ${m.cell}`, at: into(m.at, m.out), opens: true })), ...dug.doors.map((d) => ({ key: `the round door of pen ${d.pen}`, at: into(d.at, d.out), opens: d.open === true })), ...(level.rooms ?? []).flatMap((r) => r.ways).filter((w) => w.own === undefined && (beforeDoor(level, w) ?? 0) < -1).map((w) => ({ key: `the hall's door ${w.id}`, at: w.door.before, opens: false }))]
  return ends.filter((e) => e.opens).flatMap((e): Found[] => {
    if (ends.some((o) => o !== e && tunnelMetres(level, o.at, e.at) < Infinity)) return []
    const y = (p: Vec2): number => floorBelow(dug, p.x, p.z) ?? 0, eye = { ...e.at, y: y(e.at) + 1.4 }
    if (tunnelNet(level)!.at.some((p) => distance(p, e.at) >= SHOT_METRES && clear(level, eye, { ...p, y: p.y + 1.4 }))) return []
    return [{ what: `in by ${e.key}, with something behind him, he has no other end and no room for a shot`, at: e.at, why: 'below', act: stoodAt(act, e.at, 0, y(e.at)) }]
  })
}

/** The night with every grate that can break in broken. */
const allBroken = (act: BreachAct): BreachAct => (act.breach.rooms === undefined || act.level.land?.below === undefined ? act : { ...act, breach: { ...act.breach, rooms: { ...act.breach.rooms, grates: act.level.land.below.grates.map((g) => ({ cell: g.cell, is: 'broken' as const, at: tickOf(0) })) } } })
function holes(given: BreachAct): Found[] {
  const act = allBroken(given), { level } = act, dug = level.land?.below
  if (dug === undefined || act.breach.rooms === undefined) return []
  const nobody: BreachAct = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
  return holesIn(level, act.breach.rooms).flatMap(({ g, earth }): Found[] => {
    const out: Found[] = [], sides = [{ x: 5, z: 0 }, { x: -5, z: 0 }, { x: 0, z: 5 }, { x: 0, z: -5 }].map((d) => add(g.at, d)).filter((p) => floorBelow(dug, p.x, p.z) !== undefined && tunnelMetres(level, p, g.at) < 8), its = `the hole over ${g.cell}`
    for (const a of sides) for (const b of sides) {
      if (a === b) continue
      const start = stoodAt(nobody, a, turnTo(a, 0, b), floorBelow(dug, a.x, a.z)), went = goesOn(start, 9 * TICK_HZ, (x) => { const p = x.breach.player; return distance(p.at, b) < 0.8 ? null : { moveZ: 1, yawDelta: Math.max(-0.4, Math.min(0.4, turnTo(p.at, p.yaw, onwardInTunnel(level, p.at, b, 2, x.breach.rooms)))) } }).act
      if (distance(went.breach.player.at, b) > 0.9) out.push({ what: `by the earth under ${its} he does not come along the tunnel`, at: went.breach.player.at, why: `${distance(went.breach.player.at, b).toFixed(1)} m short; ${earth.wall === null ? 'it lies in the middle' : 'against a wall'}`, act: start })
    }
    const rim = rimOf(level, g)
    // One that goes nowhere up there is no way out, and none in: that is no fault as long as he comes along under it.
    for (const to of rim) {
      const start = stoodAt(nobody, earth.foot, turnTo(earth.foot, 0, add(earth.foot, scale({ x: to.x - g.at.x, z: to.z - g.at.z }, 1))), earth.foot.y)
      // His hand may be at something else there that he looks at: the door of a hall is as near under some.
      if (usableOf(level, goesOn(start, 2, () => ({})).act.breach)?.kind !== 'hole') continue
      const up = goesOn(start, 3 * TICK_HZ, (x) => ({ use: x.breach.tick - start.breach.tick < 4 })).act
      if (isBelow(up)) { out.push({ what: `E at the earth under ${its} does not take him up`, at: earth.foot, why: 'below', act: start }); continue }
      if (!steps(up)) out.push({ what: `up out of ${its} he cannot take a step`, at: up.breach.player.at, why: standing(up, up.breach.player.at, 1).join(', '), act: up })
      const p = up.breach.player, faces: BreachAct = { ...up, breach: { ...up.breach, useHeld: false, player: { ...p, yaw: turnTo(p.at, 0, g.at) } } }, down = goesOn(faces, 3 * TICK_HZ, (x) => ({ use: x.breach.tick - up.breach.tick < 4 })).act
      if (!isBelow(down)) out.push({ what: `from the edge of ${its} he does not get down again`, at: p.at, why: `${usableOf(level, faces.breach)?.kind ?? 'nothing'} is at his hand`, act: faces })
    }
    if (rim.length > 0 && !rim.some((to) => { const start = stoodAt(nobody, earth.foot, turnTo(earth.foot, 0, add(earth.foot, { x: to.x - g.at.x, z: to.z - g.at.z })), earth.foot.y); return !isBelow(goesOn({ ...start, breach: { ...start.breach, player: { ...start.breach.player, yaw: turnTo(earth.foot, 0, earth.at) } } }, 3 * TICK_HZ, (x) => ({ use: x.breach.tick - start.breach.tick < 4 })).act) })) out.push({ what: `looking at the earth under ${its}, E does not take him up`, at: earth.foot, why: 'below', act: nobody })
    return out
  })
}

function tunnels(given: BreachAct): Found[] {
  // With the zone's sensors out: till then the bars of an arch that leads past its shut gate are held (roomPlace.ts opensToHim), and he goes back by the door he came by.
  const broken = allBroken(given), act: BreachAct = { ...broken, breach: { ...broken.breach, ...(broken.breach.mapNight === undefined ? {} : { mapNight: { ...broken.breach.mapNight, gateUnlocked: broken.breach.tick } }) } }, { level } = act, dug = level.land?.below
  if (dug === undefined) return []
  // A hall whose only door is in a tunnel is come to by a pen he can go into (six of ninety-six nights had one that was not, 2026-12-30).
  const shut = (level.rooms ?? []).flatMap((r, z) => (r.ways.some((w) => w.own !== undefined || (beforeDoor(level, w) ?? 0) > -1) || r.ways.some((w) => (level.rooms ?? []).flatMap((q) => q.pens).some((h) => h.comesUp === true && (h.front !== undefined || h.fence === 'broken') && tunnelMetres(level, h.gate.outside, w.door.before) < Infinity)) ? [] : [{ what: `no way in to the hall of zone ${z}`, at: r.ways[0]!.door.before, why: 'below', act }]))
  if (shut.length > 0) return shut
  const caught = followed(act)
  if (caught.length > 0) return caught
  const from = [...dug.doors.map((d) => ({ name: `the round door of pen ${d.pen}`, at: add(d.at, scale(d.out, -1.3)) })), ...(level.rooms ?? []).flatMap((r) => r.ways).filter((w) => w.own === undefined && (beforeDoor(level, w) ?? 0) < -1).map((w) => ({ name: `the hall's door ${w.id}`, at: w.door.before }))]
  return from.flatMap(({ name, at }): Found[] => {
    const arches = dug.mouths.map((m) => ({ m, inside: add(m.at, scale(m.out, -1.1)) })).map((x) => ({ ...x, metres: tunnelMetres(level, at, x.inside) })).sort((p, q) => p.metres - q.metres), first = arches[0], start = stoodAt(act, at, 0, floorBelow(dug, at.x, at.z)), ends = (first?.metres ?? 0) / 2 + 40
    if (first === undefined || !(first.metres < 5000)) return [{ what: `from ${name} no arch is come to`, at, why: 'below', act: start }]
    const { act: out, over } = goesOn(start, ends * TICK_HZ, (a) => {
      const p = a.breach.player
      if (a.breach.rooms?.move !== undefined) return {}
      if (!isBelow(a)) return null
      if ((a.breach.rooms?.arches?.[dug.mouths.indexOf(first.m)] ?? 0) >= 1) return { moveZ: 1, yawDelta: Math.max(-0.4, Math.min(0.4, turnTo(p.at, p.yaw, add(first.m.at, scale(first.m.out, 2))))) }
      // The winch within his hand's reach, and he looks at it: a hall's door may be as near.
      if (distance(p.at, first.inside) < 0.35 || (distance(p.at, first.m.at) < 1.5 && a.breach.rooms?.arches !== undefined)) return { use: usableOf(level, a.breach)?.kind === 'arch', yawDelta: Math.max(-0.4, Math.min(0.4, turnTo(p.at, p.yaw, first.m.at))) }
      const to = onwardInTunnel(level, p.at, first.inside, 2, a.breach.rooms)
      return { moveZ: 1, yawDelta: Math.max(-0.4, Math.min(0.4, turnTo(p.at, p.yaw, distance(p.at, first.inside) < 2 ? first.inside : to))) }
    }), p = out.breach.player
    if (isBelow(out)) return [{ what: `from ${name}, ${Math.round(first.metres)} m from an arch, he does not get out`, at: p.at, why: `at ${distance(p.at, first.m.at).toFixed(1)} m from it, bars ${JSON.stringify(out.breach.rooms?.arches)}, ${((out.breach.tick - start.breach.tick) / TICK_HZ).toFixed(0)} s of ${ends.toFixed(0)}${over ? ', the night went on' : ''}; ${standing(out, p.at, 0.6).join(', ')}; feet ${p.feet?.toFixed(2)} stopped ${p.stoppedMetres?.toFixed(2)} ${p.stance}${out.breach.rooms?.move === undefined ? '' : `, ${out.breach.rooms.move.kind}`}`, act: start }]
    // Up its ramp, from its foot.
    if (!getsAway(out, mean(act))) return [{ what: `out by the arch of ${first.m.cell} he does not get away`, at: p.at, why: standing(act, p.at, 1.2).join(', '), act: out }]
    return []
  })
}

function again(act: BreachAct): Found[] {
  const out: Found[] = [], { level } = act
  const gone = goesOn(act, TICK_HZ, () => ({ moveZ: 1 })).act, woke: BreachAct = { ...act, breach: nightLost(gone.breach, level) }, here = goesOn(woke, WAKES, () => ({})).act
  if (here.breach.player.underground === null && (!leadsHome(here) || !getsAway(here, mean(act)))) out.push({ what: 'where this leg begins again he does not get away', at: here.breach.player.at, why: standing(act, here.breach.player.at, 1.2).join(', '), act: here })
  for (const room of level.rooms ?? []) for (const w of room.ways) {
    // In by its door, as he comes the first time; the night is lost there.
    const [mouth, on] = tunnelLegs(w)[0]!, long = Math.max(1e-6, distance(mouth, on)), from = add(mouth, scale({ x: on.x - mouth.x, z: on.z - mouth.z }, Math.min(3, long) / long)), s = stoodAt(act, from)
    const inTunnel: BreachAct = { ...s, breach: { ...s.breach, player: { ...s.breach.player, underground: w.id, yaw: turnTo(from, 0, room.room.at) } } }
    const came = goesOn(inTunnel, 12 * TICK_HZ, (a) => (a.breach.rooms?.last === undefined ? { moveZ: 1, yawDelta: turnTo(a.breach.player.at, a.breach.player.yaw, distance(a.breach.player.at, mouth) > 0.8 ? mouth : room.room.at) } : null)).act
    if (came.breach.rooms?.last === undefined) { out.push({ what: `from the passage of way ${w.id} he does not come into the hall`, at: mouth, why: 'below', act: inTunnel }); continue }
    const lost: BreachAct = { ...came, breach: nightLost(came.breach, level) }
    for (const what of [...shutBelow(lost, room), ...(steps(lost) ? [] : ['he cannot take a step'])]) out.push({ what: `begun again in the hall, in by way ${w.id}: ${what}`, at: lost.breach.player.at, why: room.hall ?? 'the keepers’ room', act: lost })
  }
  return out
}

function jeeps(act: BreachAct): Found[] {
  const { level } = act, { road } = level
  if (road === undefined) return []
  return road.jeeps.flatMap((j) => road.lines.flatMap((line, arm): Found[] => {
    const out: Found[] = []
    for (let along = j.along; along < road.blocks[arm]!.along + JEEP_EVERY; along += JEEP_EVERY) {
      const at = Math.min(along, road.blocks[arm]!.along - 2.5), p = pointAlong(line, at), yaw = Math.atan2(-p.along.x, -p.along.z), s = stoodAt(act, p.at, yaw), tick = Math.max(s.breach.tick as number, 60 * TICK_HZ) as BreachState['tick'], since = (tick - 10 * TICK_HZ) as BreachState['tick']
      const sits: BreachAct = { ...s, breach: { ...s.breach, tick, player: { ...s.breach.player, jeep: { id: j.id, since, door: p.at } }, jeeps: s.breach.jeeps!.map((n, id) => (id === j.id ? { ...n, at: p.at, yaw, runs: false, dead: since, road: { arm, along: at, off: 0, pace: 0 } } : n)) } }
      const down = goesOn(sits, 6 * TICK_HZ, (a, t) => (a.breach.player.jeep === undefined ? null : { use: t % 30 > 5 && t % 30 < 10 })).act
      if (down.breach.player.jeep !== undefined) out.push({ what: `he does not get down from the jeep ${at.toFixed(0)} m along the arm to ${road.ends[arm + 1]!.to}`, at: p.at, why: '', act: sits })
      else if (!leadsHome(down) || !getsAway(down, road.ends[arm + 1]!.at)) out.push({ what: `down from the jeep ${at.toFixed(0)} m along the arm to ${road.ends[arm + 1]!.to} he does not get away`, at: down.breach.player.at, why: standing(act, down.breach.player.at, 1.2).join(', '), act: down })
    }
    return out
  }))
}

/** What stands within so many metres of a place, at the height of a body so tall. */
function standing(act: BreachAct, p: Vec2, metres: number, tall = 1.6): string[] {
  const { level } = act, y = groundAt(level, p)
  return [...new Set(collidersIn(worldOf(level).set, { min: { x: p.x - metres, z: p.z - metres }, max: { x: p.x + metres, z: p.z + metres } }, (c) => c.blocksMove && c.lets !== 'person' && !isEdge(c) && inTheWay(c, y, tall)).filter((c) => signedDistance(c.shape, p).distance < metres).map((c) => c.id))]
}
/** What is a gate's, a door's or a pen's own. */
const OWN_GATE = /^(way:gate|road:gate|seen:way:gate|seen:road:gate|signBoard:way|land:sign:road)/, OWN_LID = /^(hatch|zone|room|seen:room|seen:zone|seen:hatch|wicket|gate|fence|torn|pen|seen:pen|keeper)/
function covers(act: BreachAct): Found[] {
  const { level } = act, out: Found[] = [], told = (what: string, at: Vec2, by: string[]): void => { if (by.length > 0) out.push({ what, at, why: by.join(', '), only: true, act: stoodAt(act, add(at, { x: 0, z: 6 })) }) }
  for (const e of level.road?.ends ?? [{ to: 'the road', ...level.way!.town.gate }]) for (const d of [-4, -2, 0, 2, 4]) { const p = add(e.at, scale(forward(e.yaw), d)); told(`in the way of the gate to ${e.to}, ${d} m before it`, p, standing(act, p, 0.9).filter((id) => !OWN_GATE.test(id))) }
  for (const w of (level.rooms ?? []).flatMap((r) => r.ways)) if ((beforeDoor(level, w) ?? 0) > -1) told(`before the hall's door ${w.id}`, w.door.before, standing(act, w.door.before, 0.35).filter((id) => !OWN_LID.test(id)))
  for (const h of (level.rooms ?? []).flatMap((r) => r.pens)) {
    // A house's own stall may be gone into on hands and knees, as the lodge's cold room is: told of one who stands it was told on nearly every safari (673).
    if (h.fence === 'whole') for (const [side, p] of [['outside', onFoot(h).outside], ['inside', onFoot(h).inside]] as const) told(`before the keepers' gate of pen ${h.pen}, ${side}`, p, standing(act, p, 0.35, h.stall === undefined ? undefined : HEIGHTS.you.crouch).filter((id) => !OWN_LID.test(id)))
  }
  return out
}

/** The high land's cable (R402), from its gate with nobody about: by plain steps and E to its stair, over the land, down into the hall and to the siren's wheel, wound. And that he is shown the way. */
function cable(act: BreachAct): Found[] {
  const { level } = act, leg = act.journey?.leg
  if (leg?.kind !== 'area' || WAY_OF[kindOf(leg.area)] !== 'cable' || level.rooms?.[0]?.plan !== undefined) return []
  const line = level.own?.lines?.find(isLift), gate = level.way!.town.gate
  if (line === undefined) return [{ what: 'no cable goes to the hall', at: gate.at, why: `${level.own?.lines?.length ?? 0} lines of his own`, /** His map marks none then, and the hall has a door of its own then. */ ...(act.journey?.noCable === true ? { only: true as const } : {}) }]
  const { foot } = line.stations[line.lift.station]!.stair, from = add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres))
  const went = goesOn(stoodAt(act, from, turnTo(from, 0, foot)), 420 * TICK_HZ, (a) => {
    if (a.breach.rooms!.zones[0]!.thrownAt !== undefined) return null
    const step = roomsStep(a.level, a.breach, undefined, 0, 'own', false), p = a.breach.player
    if (step.input !== null || step.goal === undefined) return step.input ?? {}
    const aim = onwardTo(a.level, { ...p.at, y: feetOf(a.level, p) }, { ...foot, y: groundAt(a.level, foot) })?.aim ?? foot
    return { moveZ: 1, yawDelta: turnTo(p.at, p.yaw, aim) }
  }).act, b = went.breach, does = b.cables![level.own!.lines!.indexOf(line)]!.chair!.does
  const signs: Found[] = (level.waySigns?.length ?? 0) > 0 ? [] : [{ what: 'no board shows the way to the cable', at: gate.at, why: `its stair ${Math.round(distance(gate.at, foot))} m off`, only: true }]
  if (b.rooms!.zones[0]!.thrownAt !== undefined) return signs
  return [...signs, { what: `the cable does not take him to the wheel (${b.player.underground !== null ? 'in the hall' : b.player.up !== undefined ? `in its cabin, which ${does}` : distance(b.player.at, foot) < 12 ? 'by its stair' : 'on the way to it'})`, at: b.player.at, why: standing(act, b.player.at, 1).join(', ') || 'nothing stands there', act: went }]
}

const CHECKS: Readonly<Record<Check, (act: BreachAct) => Found[]>> = { reach, gates, keepers, ways, tunnels, holes, cable, again, jeeps, covers }

/** The legs of one night on the island, from each fork by the arm to the zone that is next in `walked`; past its end, or without it, by the arm its number says. */
function* legsOf(isle: Isle, seed: number, walked: readonly string[] = []): Generator<readonly [string, BreachAct]> {
  const cut = cutJourney(isle)
  if (cut === null) return
  // The landing as he has it once its first scene is over: where he begins again there is before the guard post.
  const landed: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  let act = onToLeg(isle, landed, 0)
  for (let n = 0; ; n++) {
    const { leg } = act.journey!
    yield [leg.kind === 'area' ? leg.area : `road from ${leg.road.from}`, act]
    if (leg.kind === 'road' && leg.road.to[0] === 'town') return
    // The arm he takes stands first, for `onToLeg` goes by the first.
    if (leg.kind === 'road') { const to = goalsOf(act.journey!), next = walked[act.journey!.seen.length], k = next === undefined ? (seed + n) % to.length : to.findIndex((t) => t === next); if (k < 0) throw new Error(`that night went on to ${next}, and this road goes to ${to.join(' and ')}: another island?`); act = { ...act, journey: { ...act.journey!, leg: { ...leg, road: { ...leg.road, to: [to[k]!, ...to.filter((_, i) => i !== k)] } } } } }
    if (DROVE !== '') act = { ...act, journey: { ...act.journey!, cars: { drove: Number(DROVE), died: true } } }
    act = onToLeg(isle, act, 1)
  }
}

/** Each area of his a night can go to that is not in that night, come to by road as its second; and one bought of each kind he has none of there, with two pens on it. */
function* restOf(given: Isle): Generator<readonly [string, BreachAct]> {
  const first = cutJourney(given)?.act
  if (first === undefined) return
  const start = onToLeg(given, first, 0), { areas } = start.journey!, goes = given.areas.filter(nightGoesTo)
  // Where his own of a kind has no room for the pens there is none a night goes to: said, and not passed over.
  const with2 = (k: Kind): readonly { readonly isle: Isle; readonly id: HeartId }[] => { try { return [withKind(given, k, 2)] } catch (e) { console.log(`--  ${k} not asked: ${(e as Error).message}`); return [] } }
  const rest = [...goes.filter((a) => !areas.includes(a.id)).map((a) => ({ isle: given, id: a.id })), ...KINDS.filter((k) => k !== 'landing' && !goes.some((a) => kindOf(a.id) === k)).flatMap(with2)]
  for (const { isle, id: area } of rest) {
    const j: Journey = { ...start.journey!, areas: [areas[0]!, area, ...areas.slice(1, 3)], seen: [areas[0]!, area], done: [areas[0]!], leg: { kind: 'area', area } }
    yield [`${area}, not in that night`, stepInto({ ...start, journey: { ...j, seen: [areas[0]!] } }, layLeg(isle, j))]
  }
}

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const only = arg('only', Object.keys(CHECKS).join(',')).split(',') as Check[], states = arg('states', ''), DROVE = arg('drove', ''), FAR = Number(arg('far', '0')), KEEPERS = arg('keepers', '')

if (process.argv.includes('--one')) {
  const [seed, days, player] = arg('what', '').split(':') as [string, string, IslePlayer]
  const kept = `${process.env.ISLES}/${seed}-${days}.v8`, played = process.env.ISLES && existsSync(kept) ? deserialize(readFileSync(kept)) as Isle : playIsle(Number(seed), landingZoo(Number(seed)), player, Number(days), { desk: 'good', ...(KEEPERS === '' ? {} : { keepers: KEEPERS as 'tunnel' | 'back' }) }).isle, isle = FAR ? withFar(played, FAR).isle : played
  if (FAR) console.log(`${seed} on ${days}: ${isle.far?.length ?? 0} gondolas from zone to zone, ${(isle.far ?? []).map((l) => l.posts.length).join(' and ')} posts`)
  let last = performance.now()
  try {
    for (const [name, act] of process.argv.includes('--rest') ? restOf(isle) : legsOf(isle, Number(seed), arg('by', '').split(' ').filter(Boolean))) {
      const found = only.flatMap((c) => { try { return CHECKS[c](act) } catch (e) { return [{ what: `the ${c} check broke`, at: { x: 0, z: 0 }, why: String((e as Error).stack).slice(0, 300) } as Found] } })
      console.log(`${found.every((f) => f.only) ? 'ok ' : 'BAD'} ${seed}:${days}:${player} ${name} ${((performance.now() - last) / 1000).toFixed(0)} s`)
      found.forEach((f, i) => {
        console.log(`      ${f.only ? 'note: ' : ''}${f.what} at ${f.at.x.toFixed(1)},${f.at.z.toFixed(1)}: ${f.why.slice(0, 400)}`)
        if (states !== '' && f.act !== undefined) { mkdirSync(states, { recursive: true }); writeFileSync(`${states}/${seed}-${name.replaceAll(' ', '-')}-${i}.json`, JSON.stringify(f.act)) }
      })
      last = performance.now()
    }
  } catch (e) { console.log(`ERR ${seed}:${days}:${player} ${String((e as Error).stack).slice(0, 400)}`) }
  process.exit(0)
}

const days = arg('days', '18,20,22,24').split(','), players = arg('players', 'sensible').split(',')
/** A night to ask, and the zones it went through, in their order; none: the search's own way. */
interface Asked { readonly what: string; readonly by: readonly string[] }
const nights = (file: string): Asked[] => readFileSync(file, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as { seed: number; days: number; legs: readonly { leg: string }[] }).map((r) => ({ what: `${r.seed}:${r.days}:${players[0]}`, by: r.legs.map((x) => x.leg).filter((x) => x !== 'road') }))
const todo = arg('walked', '') !== '' ? nights(arg('walked', '')) : seedsOf(arg('islands', '1001-1030')).map((s): Asked => ({ what: `${s}:${days[s! % days.length]}:${players[s! % players.length]}`, by: [] })), asked = { legs: 0, bad: 0 }
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--what=${next.what}`, ...(next.by.length === 0 ? [] : [`--by=${next.by.join(' ')}`]), `--only=${only.join(',')}`, ...(process.argv.includes('--rest') ? ['--rest'] : []), ...(DROVE === '' ? [] : [`--drove=${DROVE}`]), ...(FAR ? [`--far=${FAR}`] : []), ...(KEEPERS === '' ? [] : [`--keepers=${KEEPERS}`]), ...(states === '' ? [] : [`--states=${states}`])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    process.stdout.write(out)
    asked.legs += out.split('\n').filter((l) => /^(BAD|ok |ERR)/.test(l)).length
    asked.bad += out.split('\n').filter((l) => /^(BAD|ERR)/.test(l)).length
  }
}))
console.log(`${asked.legs} legs laid, ${asked.bad} with a place that holds him`)
