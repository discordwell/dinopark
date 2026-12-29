// Every place a night across the island cannot be ended from, looked for by machine on many islands: no night is played, each leg is laid and asked. Run over the newest build before each larger release
// (2026-12-25: three such places in a day, each on a few islands only; whoever came there stood till he closed the page).
//
//   node tools/play/noWayOut.ts --islands=1001-1150 [--days=18,20,22,24] [--players=sensible] [--jobs=6] [--states=DIR] [--only=reach,gates,keepers,hatches,cable,again,jeeps,covers]
//
// An island takes about a minute and a gigabyte; `--jobs` islands go side by side. In parts of ten minutes: --islands=1001-1030, 1031-1060 and so on. One line a leg, `ok` or `BAD` with what holds him,
// where, and why; at the end how many. `--states`: each finding as a night one can open on the page (`?state=`). The legs are those of one night: from each fork he goes on by one arm or the other.
// `--rest`: in place of that night's legs, the areas that are not in it (the scripted players seldom open some of them).
// `--drove=2`: he has driven so many cars on every road behind him: with two, each road ends its car at the large one that feeds across it (R418).
// `--far=2`: with so many gondolas from zone to zone laid over it first (tools/areas/farOn.ts).
// ISLES: a folder of islands ways.ts has kept, asked in place of today's (an island is another one as soon as its days go otherwise).
//
// - reach: a hatch, keepers' gate, hut, road's end or jeep that is not come to from where he enters; ground he gets on to and not off, by the net and by his own body. A gate that is not come to whose hatch is: a `note`.
// - gates: an area's gate, a road's, the town's, open and all its jobs done, that his own body does not get through.
// - keepers: a keepers' gate that E does not take him through, in and out, or that stands open and he does not walk through.
// - hatches: a wheel that does not turn or a lid he does not get down by; no way below from its ladder to the siren's wheel or to another ladder; up again, a place he does not get away from.
// - cable: the high land's own way: from its gate to the stair, over the land and down to the siren's wheel by plain steps and E, nobody about. No board on the way to it: a `note`.
// - again: where a lost night begins again (each leg's gate; the hall, by whichever door he came in, that door bolted and not): no step, no siren's wheel, no other ladder.
// - jeeps: a place on the road where a jeep may stop for good, every so many metres, that he does not get away from as he gets down.
// - covers: something that stands on a gate's middle, on a lid, before a keepers' gate or where he comes up: a `note`, to be read and looked at. A body set
//   down in a block gets out of it by the rules, so the others say nothing of one that lies right on a lid.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { PenId } from '../../src/contract/ids.ts'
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
import { clearBelow, casingAt, ladderAt, terminalAt, tunnelLegs } from '../../src/core/breach/roomPlace.ts'
import { shutOff, walksOf } from '../../src/core/breach/wayThrough.ts'
import { KINDS, kindOf, type HeartId, type Kind } from '../../src/core/data/areas.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { isLift } from '../../src/core/breach/chair.ts'
import { LEG_GATE } from '../../src/core/data/journey.ts'
import { WAY_OF } from '../../src/core/data/waysIn.ts'
import { onwardTo } from '../../src/core/ground/ways.ts'
import { feetOf, groundAt, inTheWay, isEdge, spotOf, worldOf } from '../../src/core/ground/world.ts'
import { roomsStep } from '../../src/core/scripted/roomsBot.ts'
import { netOf, nodeNear } from '../../src/core/ground/ways.ts'
import { goalsOf, nightGoesTo } from '../../src/core/journey/areas.ts'
import { cutJourney, layingOf, layLeg, onToLeg, stepInto } from '../../src/core/journey/legs.ts'
import { pointAlong } from '../../src/core/journey/roadLine.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { getsAway, getsOff, goesOn, stoodAt, turnTo } from './getsOff.ts'
import { seedsOf } from './one-night.ts'

/** `only`: it stands where it should not, and he gets by. */
interface Found { readonly what: string; readonly at: Vec2; readonly why: string; readonly act?: BreachAct; readonly only?: true }
type Check = 'reach' | 'gates' | 'keepers' | 'hatches' | 'cable' | 'again' | 'jeeps' | 'covers'

/** Every so many metres of a road a jeep is stopped, metres; below ground he is asked for on a floor of squares so wide. */
const JEEP_EVERY = 20, FINE = 0.1

const mean = (act: BreachAct): Vec2 => { const { level } = act; return level.road !== undefined ? level.road.ends[1]!.at : level.way!.town.at }
/** The night with every hall sounded and the gates open. */
const allClear = (act: BreachAct): BreachAct => {
  const tick = Math.max(act.breach.tick as number, 60 * TICK_HZ) as BreachState['tick'], long = (tick - 30 * TICK_HZ) as BreachState['tick']
  return { ...act, breach: { ...act.breach, tick, relaysOn: act.breach.relaysOn.map(() => true), mapNight: { ...act.breach.mapNight!, gateFound: long, gateUnlocked: long, gateOpens: long } as BreachState['mapNight'] & object } }
}

function reach(act: BreachAct): Found[] {
  const s = shutOff(act.level), missed = new Set(s.lost.map((g) => g.name))
  // A keepers' gate he does not come to whose hatch he does (527, island 1088: it opened into a stack of crates) holds nobody.
  const byAnother = (g: (typeof s.lost)[number]): boolean => g.pen !== undefined && g.name === `gate of pen ${g.pen}` && !missed.has(`hatch of pen ${g.pen}`)
  return [...s.lost.map((g): Found => ({ what: `not come to: ${g.name}${byAnother(g) ? ', but to the hatch behind it' : ''}`, at: g.at, why: g.through(), ...(byAnother(g) ? { only: true } : {}) })),...s.held.filter((h) => !getsOff(act, h)).map((h) => ({ what: `holds him: ${h.square.toFixed(1)} m2${h.pen === undefined ? '' : ` in pen ${h.pen}`}`, at: h.at, why: h.through(), act: stoodAt(act, h.at, 0, h.at.y) }))]
}

function gates(act: BreachAct): Found[] {
  const { level } = act, open = allClear(act), w = walksOf(level), net = netOf(level)
  return (level.road?.ends.slice(1) ?? [{ to: 'the road', ...level.way!.town.gate }]).flatMap((e): Found[] => {
    const front = forward(e.yaw), side = { x: -front.z, z: front.x }
    // Where he stopped who went for its middle: what bars that may stand well before the gate (a footbridge's end 7.5 m from it was told as the gate's own leaves, island 1031, 2026-12-28).
    let stopped: Vec2 | null = null
    const by = [0, 1.5, -1.5, 3, -3, 4, -4].filter((off) => {
      const from = add(e.at, add(scale(front, 8), scale(side, off))), n = nodeNear(net, 'person', { ...from, y: groundAt(level, from) }, 1)
      if (n === -1 || w.seen[n] !== 1) return false
      const past = add(from, scale(front, -14)), at = stoodAt(open, from, turnTo(from, 0, past))
      const went = goesOn(at, 20 * TICK_HZ, (a) => ({ moveZ: 1, yawDelta: turnTo(a.breach.player.at, a.breach.player.yaw, past) }))
      if (off === 0 && !went.over) stopped = went.act.breach.player.at
      return went.over
    })
    // By its middle, as one walks up to it: a gate with a hut in it let him by at its piers alone, and who went for the middle stood there (island 5, 2026-12-25).
    return by.includes(0) ? [] : [{ what: by.length === 0 ? `the gate to ${e.to} is not gone through` : `the gate to ${e.to} is gone through by its side alone (${by.join(', ')} m off its middle)`, at: stopped ?? e.at, why: standing(act, stopped ?? e.at, 1).join(', ') || 'nothing stands there', act: stoodAt(open, add(e.at, scale(front, 6)), turnTo(front, 0, { x: 0, z: 0 })) }]
  })
}

function keepers(act: BreachAct): Found[] {
  return (act.level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => h.fence === 'whole').flatMap((h): Found[] => {
    for (const [name, from, to] of [['in', h.gate.outside, h.gate.inside], ['out', h.gate.inside, h.gate.outside]] as const) {
      // Where the animal is out it stands open, and he walks: half of one opened on a wall of earth, and nothing here asked (island 1022, 2026-12-27).
      const at = stoodAt(act, from, turnTo(from, 0, h.gate.at)), went = goesOn(at, 6 * TICK_HZ, (a, t) => (distance(a.breach.player.at, to) < 0.6 ? null : h.hold === 'out' ? { moveZ: 1, yawDelta: turnTo(a.breach.player.at, a.breach.player.yaw, to) } : { use: t % 45 > 3 && t % 45 < 9 }))
      if (distance(went.act.breach.player.at, to) >= 0.6) return [{ what: `the keepers' gate of pen ${h.pen} does not take him ${name}`, at: h.gate.at, why: standing(act, h.gate.at, 0.6).join(', '), act: at }]
      // And past it he is not in something's way.
      const here = goesOn(went.act, TICK_HZ, () => ({})).act, goal = name === 'in' ? h.at : mean(act)
      if (!getsAway(here, goal, Math.min(10, distance(to, goal) - 1.6))) return [{ what: `${name} by the keepers' gate of pen ${h.pen} he does not get away`, at: to, why: standing(act, to, 1).join(', '), act: here }]
    }
    return []
  })
}

/** Everywhere he gets to on the floor below from a place of it, by his own body's rule. */
function floorFrom(room: ZoneRoom, from: Vec2, bolted: PenId | undefined): (p: Vec2, within: number) => boolean {
  const key = (i: number, j: number): number => (i + 5000) * 10000 + j + 5000, seen = new Set([key(0, 0)]), queue: (readonly [number, number])[] = [[0, 0]]
  for (let h = 0; h < queue.length; h++) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const [i, j] = [queue[h]![0] + di, queue[h]![1] + dj]
    if (seen.has(key(i, j)) || !clearBelow(room, { x: from.x + i * FINE, z: from.z + j * FINE }, bolted)) continue
    seen.add(key(i, j)); queue.push([i, j])
  }
  return (p, within) => { const [ci, cj, r] = [Math.round((p.x - from.x) / FINE), Math.round((p.z - from.z) / FINE), Math.ceil(within / FINE)]; for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) if (seen.has(key(i, j)) && Math.hypot(from.x + i * FINE - p.x, from.z + j * FINE - p.z) <= within) return true; return false }
}
/** What he does not get to below from where he stands: the terminal, each ladder but the bolted. */
function shutBelow(act: BreachAct, room: ZoneRoom, bolted: PenId | undefined): string[] {
  const at = act.breach.player.at
  if (!clearBelow(room, at, bolted)) return ['he stands inside something']
  const gets = floorFrom(room, at, bolted), out: string[] = []
  // Before it, or as near as it answers from (terminalAt).
  const wheel = casingAt(room), winds = Array.from({ length: 24 }, (_, k) => add(wheel, { x: Math.cos((k * Math.PI) / 12) * 0.9, z: Math.sin((k * Math.PI) / 12) * 0.9 })).some((p) => gets(p, 0.2) && terminalAt(act.level, { ...act.breach, player: { ...act.breach.player, at: p } }) !== null)
  if (!winds) out.push('no way to the terminal')
  for (const h of room.hatches) if (h.pen !== bolted && !gets(ladderAt(h), 1.3)) out.push(`no way to the ladder of pen ${h.pen}`)
  return out
}
/** Whoever begins again lies a while before his feet are his own. */
const WAKES = 3 * TICK_HZ
/** Whether his own body takes some steps there. */
const steps = (act: BreachAct): boolean => Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4).some((yaw) => distance(goesOn({ ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw } } }, WAKES + 3 * TICK_HZ, () => ({ moveZ: 1 })).act.breach.player.at, act.breach.player.at) > 1.5)

const homeGoal = (act: BreachAct, h: ZoneRoom['hatches'][number]): Vec2 => (h.fence === 'whole' ? h.gate.inside : mean(act))
const leadsHome = (act: BreachAct): boolean => { const n = nodeNear(netOf(act.level), 'person', spotOf(act.level, act.breach.player), 1.5); return n !== -1 && walksOf(act.level).home[n] === 1 }

function hatches(act: BreachAct): Found[] {
  return (act.level.rooms ?? []).flatMap((room) => room.hatches.flatMap((h): Found[] => {
    const before = add(h.at, scale(forward(h.facing), 1.3)), at = stoodAt(act, before, turnTo(before, 0, h.at))
    const down = goesOn(at, 40 * TICK_HZ, (a) => (a.breach.player.underground !== null && a.breach.rooms?.move === undefined ? null : { use: a.breach.player.underground === null }))
    if (down.act.breach.player.underground === null) return [{ what: `the hatch of pen ${h.pen} does not let him down`, at: h.at, why: standing(act, h.at, 1).join(', '), act: at }]
    const out: Found[] = shutBelow(down.act, room, undefined).map((what) => ({ what: `down the hatch of pen ${h.pen}: ${what}`, at: h.at, why: 'below', act: down.act }))
    const foot = goesOn(down.act, 6 * TICK_HZ, () => ({}))
    // At the ladder again: up to the lid, and out.
    const ladder = ladderAt(h), up = goesOn(foot.act, 25 * TICK_HZ, (a, t) => { const p = a.breach.player; if (p.underground === null && a.breach.rooms?.move === undefined) return null; return { use: t % 30 > 3 && t % 30 < 8, ...(a.breach.rooms?.move === undefined && a.breach.rooms?.peek === undefined ? { yawDelta: Math.max(-0.3, Math.min(0.3, turnTo(p.at, p.yaw, ladder))) } : {}) } })
    if (up.act.breach.player.underground !== null) out.push({ what: `the ladder of pen ${h.pen} does not take him up`, at: h.at, why: standing(act, h.at, 1).join(', '), act: foot.act })
    else if (!leadsHome(up.act) || !getsAway(up.act, homeGoal(act, h), Math.min(10, distance(up.act.breach.player.at, homeGoal(act, h)) - 1.6))) out.push({ what: `up out of the hatch of pen ${h.pen} he does not get away`, at: up.act.breach.player.at, why: standing(act, up.act.breach.player.at, 1.2).join(', ') || 'no way home by the net', act: up.act })
    return out
  }))
}

function again(act: BreachAct): Found[] {
  const out: Found[] = [], { level } = act
  const gone = goesOn(act, TICK_HZ, () => ({ moveZ: 1 })).act, woke: BreachAct = { ...act, breach: nightLost(gone.breach, level) }, here = goesOn(woke, WAKES, () => ({})).act
  if (here.breach.player.underground === null && (!leadsHome(here) || !getsAway(here, mean(act)))) out.push({ what: 'where this leg begins again he does not get away', at: here.breach.player.at, why: standing(act, here.breach.player.at, 1.2).join(', '), act: here })
  for (const room of level.rooms ?? []) for (const h of room.hatches) {
    // In by its door, as he comes the first time; the night is lost there, or later with that door bolted behind him.
    const [mouth, on] = tunnelLegs(h)[0]!, long = Math.max(1e-6, distance(mouth, on)), from = add(mouth, scale({ x: on.x - mouth.x, z: on.z - mouth.z }, Math.min(3, long) / long)), s = stoodAt(act, from)
    const inTunnel: BreachAct = { ...s, breach: { ...s.breach, player: { ...s.breach.player, underground: h.pen, yaw: turnTo(from, 0, room.room.at) } } }
    const came = goesOn(inTunnel, 12 * TICK_HZ, (a) => (a.breach.rooms?.last === undefined ? { moveZ: 1, yawDelta: turnTo(a.breach.player.at, a.breach.player.yaw, distance(a.breach.player.at, mouth) > 0.8 ? mouth : room.room.at) } : null)).act
    if (came.breach.rooms?.last === undefined) { out.push({ what: `from the tunnel of pen ${h.pen} he does not come into the hall`, at: mouth, why: 'below', act: inTunnel }); continue }
    for (const bolted of [undefined, h.pen]) {
      const rooms = { ...came.breach.rooms, zones: came.breach.rooms.zones.map((z) => (bolted === undefined ? z : { ...z, bolted })) }, lost: BreachAct = { ...came, breach: nightLost({ ...came.breach, rooms }, level) }
      const shut = [...shutBelow(lost, room, bolted), ...(steps(lost) ? [] : ['he cannot take a step'])]
      for (const what of shut) out.push({ what: `begun again in the hall, in by the door of pen ${h.pen}${bolted === undefined ? '' : ', which is bolted'}: ${what}`, at: lost.breach.player.at, why: room.hall ?? 'the keepers’ room', act: lost })
    }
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

/** What stands within so many metres of a place, at the height of a body. */
function standing(act: BreachAct, p: Vec2, metres: number): string[] {
  const { level } = act, y = groundAt(level, p)
  return [...new Set(collidersIn(worldOf(level).set, { min: { x: p.x - metres, z: p.z - metres }, max: { x: p.x + metres, z: p.z + metres } }, (c) => c.blocksMove && c.lets !== 'person' && !isEdge(c) && inTheWay(c, y, 1.6)).filter((c) => signedDistance(c.shape, p).distance < metres).map((c) => c.id))]
}
/** What is a gate's, a hatch's or a pen's own. */
const OWN_GATE = /^(way:gate|road:gate|seen:way:gate|seen:road:gate|signBoard:way|land:sign:road)/, OWN_LID = /^(hatch|zone|room|seen:room|seen:zone|seen:hatch|wicket|gate|fence|torn|pen|seen:pen|keeper)/
function covers(act: BreachAct): Found[] {
  const { level } = act, out: Found[] = [], told = (what: string, at: Vec2, by: string[]): void => { if (by.length > 0) out.push({ what, at, why: by.join(', '), only: true, act: stoodAt(act, add(at, { x: 0, z: 6 })) }) }
  for (const e of level.road?.ends ?? [{ to: 'the road', ...level.way!.town.gate }]) for (const d of [-4, -2, 0, 2, 4]) { const p = add(e.at, scale(forward(e.yaw), d)); told(`in the way of the gate to ${e.to}, ${d} m before it`, p, standing(act, p, 0.9).filter((id) => !OWN_GATE.test(id))) }
  for (const h of (level.rooms ?? []).flatMap((r) => r.hatches)) {
    told(`on the lid of pen ${h.pen}`, h.at, standing(act, h.at, 0.5).filter((id) => !OWN_LID.test(id)))
    const up = add(h.at, scale(forward(h.facing), 1.3))
    told(`where he comes up in pen ${h.pen}`, up, standing(act, up, 0.35).filter((id) => !OWN_LID.test(id)))
    if (h.fence === 'whole') for (const [side, p] of [['outside', h.gate.outside], ['inside', h.gate.inside]] as const) told(`before the keepers' gate of pen ${h.pen}, ${side}`, p, standing(act, p, 0.35).filter((id) => !OWN_LID.test(id)))
  }
  return out
}

/** The high land's cable (R402), from its gate with nobody about: by plain steps and E to its stair, over the land, down into the hall and to the siren's wheel, wound. And that he is shown the way. */
function cable(act: BreachAct): Found[] {
  const { level } = act, leg = act.journey?.leg
  if (leg?.kind !== 'area' || WAY_OF[kindOf(leg.area)] !== 'cable' || level.rooms?.[0]?.plan !== undefined) return []
  const line = level.own?.lines?.find(isLift), gate = level.way!.town.gate
  if (line === undefined) return [{ what: 'no cable goes to the hall', at: gate.at, why: `${level.own?.lines?.length ?? 0} lines of his own` }]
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

const CHECKS: Readonly<Record<Check, (act: BreachAct) => Found[]>> = { reach, gates, keepers, hatches, cable, again, jeeps, covers }

/** The legs of one night on the island, from each fork by the arm its number says. */
function* legsOf(isle: Isle, seed: number): Generator<readonly [string, BreachAct]> {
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
    if (leg.kind === 'road') { const to = goalsOf(act.journey!), k = (seed + n) % to.length; act = { ...act, journey: { ...act.journey!, leg: { ...leg, road: { ...leg.road, to: [to[k]!, ...to.filter((_, i) => i !== k)] } } } } }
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
const only = arg('only', Object.keys(CHECKS).join(',')).split(',') as Check[], states = arg('states', ''), DROVE = arg('drove', ''), FAR = Number(arg('far', '0'))

if (process.argv.includes('--one')) {
  const [seed, days, player] = arg('what', '').split(':') as [string, string, IslePlayer]
  const kept = `${process.env.ISLES}/${seed}-${days}.v8`, played = process.env.ISLES && existsSync(kept) ? deserialize(readFileSync(kept)) as Isle : playIsle(Number(seed), landingZoo(Number(seed)), player, Number(days), { desk: 'good' }).isle, isle = FAR ? withFar(played, FAR).isle : played
  if (FAR) console.log(`${seed} on ${days}: ${isle.far?.length ?? 0} gondolas from zone to zone, ${(isle.far ?? []).map((l) => l.posts.length).join(' and ')} posts`)
  let last = performance.now()
  try {
    for (const [name, act] of process.argv.includes('--rest') ? restOf(isle) : legsOf(isle, Number(seed))) {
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
const todo = seedsOf(arg('islands', '1001-1030')).map((s) => `${s}:${days[s! % days.length]}:${players[s! % players.length]}`), asked = { legs: 0, bad: 0 }
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--what=${next}`, `--only=${only.join(',')}`, ...(process.argv.includes('--rest') ? ['--rest'] : []), ...(DROVE === '' ? [] : [`--drove=${DROVE}`]), ...(FAR ? [`--far=${FAR}`] : []), ...(states === '' ? [] : [`--states=${states}`])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    process.stdout.write(out)
    asked.legs += out.split('\n').filter((l) => /^(BAD|ok |ERR)/.test(l)).length
    asked.bad += out.split('\n').filter((l) => /^(BAD|ERR)/.test(l)).length
  }
}))
console.log(`${asked.legs} legs laid, ${asked.bad} with a place that holds him`)
