/**
 * R436: a death above ground costs him a minute and not six. As he goes he comes to things he can name: a hut, a camp, the road's car, a fork, a gate, the hatch he came out of, and between them a house, a footbridge, a lamp that burns. The last few of them are kept, each with the night as he
 * left it there (`BreachState.reached`), and killed, he wakes before the last one that is not where he fell, looking at it. Before him it is as it was; behind him what he had done stands. Those that killed him are up ahead, looking for him.
 * With none kept he wakes as he always did: in the keepers' hall he has been in, else at the gate he came in by (hits.ts atTheDoorAgain). Pure.
 */
import { onFoot as goesInBy } from './roomPlace.ts'
import type { Actor, BreachState, PlayerState, Reached } from '../../contract/breach.ts'
import type { PackId } from '../../contract/ids.ts'
import type { Journey } from '../../contract/journey.ts'
import type { LandThing } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { inHut } from '../../level/hutTurn.ts'
import { PLAYER, REACHED } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { REVOLVER } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, dot, scale, sub, type Spot, type Vec2 } from '../geom/vec2.ts'
import { openBetween } from '../ground/sight.ts'
import { fitOf, netOf, openNear, PERSON, walksStraight } from '../ground/ways.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { deedsOf } from '../journey/deeds.ts'
import { metresOf, pointAlong } from '../journey/roadLine.ts'
import { putDown } from './animals/bigOneNight.ts'
import { looksWhereHeFell } from './animals/prowl.ts'
import { prowlStart, roundOf, slotOf, startAlong, yawOf } from './animals/prowlRounds.ts'
import { againFrom, nightNow } from './begunAgain.ts'
import { gunRounds } from './ownHands.ts'
import { goneAgain } from './tide.ts'
import { underGround } from './aloft.ts'

const R = REACHED
/** A hut's door, from its middle (the art's own: station.security). */
const HUT_DOOR = { x: -1.9, z: 1.9 } as const

/** Of the land's furniture what one remembers a place by. */
const STANDS_ABOUT: Partial<Record<LandThing['asset'], Reached['what']>> = { 'prop.ices': 'stall', 'prop.sign.pip': 'sign', 'prop.flags': 'flags', 'prop.parasol': 'table' }

// ---------------------------------------------------------------- coming to them

/** One that stays where it is. `side`: he has to be on that side of it. `after`: only once he has been in the hall. `size`: how far its body goes from its middle, metres. `between`: one of those that stand between the ones a night is told by. */
interface Place extends Pick<Reached, 'what' | 'id' | 'at'> { readonly side?: Vec2; readonly after?: true; readonly size?: number; readonly between?: true }
const memo = new WeakMap<BreachLevel, readonly Place[]>()
function placesOf(level: BreachLevel): readonly Place[] {
  const had = memo.get(level)
  if (had !== undefined) return had
  const { road, land } = level, pens = (level.rooms ?? []).flatMap((r) => r.pens)
  const first: readonly Place[] = [
    ...level.stations.filter((s) => s.cell !== level.strongpoint).map((s): Place => ({ what: 'hut', id: `hut:${s.cell}`, at: inHut(level, s.cell, HUT_DOOR.x, HUT_DOOR.z) })),
    ...(level.finds ?? []).map((f, i): Place => ({ what: 'camp', id: `camp:${i}`, at: f.at })),
    ...(road?.fork == null ? [] : [{ what: 'fork' as const, id: 'fork', at: road.fork }]),
    ...(road?.shut ?? []).map((g, i): Place => ({ what: 'gate', id: `gate:${i}`, at: g.at })),
    ...pens.flatMap((h): Place[] => [{ what: 'gate', id: `pen:${h.pen}`, at: goesInBy(h).at, side: sub(goesInBy(h).outside, goesInBy(h).at) }]),
  ]
  const between: readonly Place[] = [
    ...(level.houses?.houses ?? []).map((h): Place => ({ what: 'house', id: `house:${h.key}`, at: h.at })),
    ...(land?.crossings ?? []).map((c): Place => ({ what: 'bridge', id: `bridge:${c.id}`, at: scale(add(c.a, c.b), 0.5) })),
    ...(land?.things ?? []).flatMap((t): Place[] => { const what = STANDS_ABOUT[t.asset]; return what === undefined ? [] : [{ what, id: `${what}:${t.id}`, at: t.at, size: 1.5 }] }),
    ...(land?.stands ?? []).filter((s) => s.kind === 'mark' || s.kind === 'place').map((s): Place => ({ what: 'mark', id: `mark:${s.id}`, at: s.at, size: Math.max(s.radius, s.half ?? 0) + 0.5 })),
    ...(land?.lamps ?? []).flatMap((l, i): Place[] => (l.on ? [{ what: 'lamp', id: `lamp:${i}`, at: l.at, size: 0.5 }] : [])),
  ]
  const places = [...first, ...between.filter((p) => first.every((q) => distance(p.at, q.at) >= R.apart)).map((p): Place => ({ ...p, between: true }))]
  memo.set(level, places)
  return places
}

const jeepsOf = (jeeps: BreachState['jeeps']): readonly Place[] => (jeeps ?? []).map((n, i): Place => ({ what: 'jeep', id: `jeep:${i}`, at: n.at }))

/** Those of a night opened on ground laid anew that stand there yet, each where it does now (keep/nightKeep.ts). */
export function standYet(level: BreachLevel, jeeps: BreachState['jeeps'], was: readonly Reached[]): readonly Reached[] {
  const places = [...placesOf(level), ...jeepsOf(jeeps)]
  return was.flatMap((r) => { const now = places.find((p) => p.id === r.id); return now === undefined || distance(now.at, r.at) > 12 ? [] : [{ ...r, at: now.at }] })
}

/** The thing he stands at now, the nearest for its kind; with nothing new for a while, one he sees a way off; null: at none. */
function placeHere(level: BreachLevel, b: BreachState): Place | null {
  const { at } = b.player, last = b.reached?.at(-1)?.id, nearest = (times: number): Place | null => {
    let best: Place | null = null, least = times
    for (const p of [...placesOf(level), ...jeepsOf(b.jeeps)]) {
      const off = distance(p.at, at) / R.near[p.what]
      if (off > least || (off > 1 && b.reached?.some((r) => r.id === p.id) === true) || (p.side !== undefined && dot(sub(at, p.at), p.side) < 0) || (p.after === true && b.rooms?.last === undefined)) continue
      // A lamp on the other side of a wall he did not come to. (A hut's door he may stand beside, and a house he may be in.)
      if ((off > 1 || (p.between === true && p.what !== 'house' && p.id !== last)) && !sees(level, at, p, off > 1 ? TOPS[p.what] : 1)) continue
      best = p
      least = off
    }
    return best
  }
  const here = nearest(1)
  // Twice a second is often enough to look about.
  if (here !== null || b.tick % (TICK_HZ / 2) !== 0) return here
  // Counted from his waking too, or what he sees from there would be a second thing at the same place.
  const since = Math.max(b.reached?.at(-1)?.snapshot.tick ?? b.rooms?.last?.snapshot.tick ?? b.arrived?.snapshot.tick ?? b.cut?.tick ?? 0, b.wokeAt ?? 0)
  const wide = R.wide.find((w) => b.tick - since > w.after * TICK_HZ)
  return wide === undefined ? null : nearest(wide.times)
}

/** What stands over a hedge or a bank, and is seen by its top from a way off: metres over the ground. */
const TOPS: Partial<Record<Reached['what'], number>> = { lamp: 3, mark: 3, house: 3, hut: 2.5, flags: 2.4, gate: 2, sign: 2, stall: 2, bridge: 2 }
/** Whether a thing is in open sight from there: its near side, `over` the ground. */
const sees = (level: BreachLevel, from: Vec2, { what, at, size = what === 'house' ? 8 : 0 }: Pick<Place, 'what' | 'at' | 'size'>, over = 1): boolean =>
  openBetween(level, from, size === 0 ? at : add(at, scale(sub(from, at), Math.min(1, size / Math.max(1e-6, distance(from, at))))), over)

/** On his own feet above ground, in the night's own hands. */
const onFoot = (level: BreachLevel, b: BreachState): boolean =>
  b.opening === null && b.phase === 'crossing' && b.armed && b.hands !== undefined && b.leaving === undefined && b.rooms?.move === undefined && !underGround(level, b.player) && b.player.up === undefined
  && (b.player.jeep === undefined || b.jeeps?.[b.player.jeep.id]?.runs !== true)

/** One tick of it: at one of them, the night as it is now is what he wakes to there, till he goes on. */
export function stepReached(level: BreachLevel, b: BreachState, journey?: Journey): BreachState {
  if (!R.on || !onFoot(level, b)) return b
  const here = placeHere(level, b)
  if (here === null) return b
  const { what, id, at } = here, was = b.reached ?? [], last = was.at(-1), fell = was.find((r) => r.id === id)?.fell
  const came = last?.id === id && last.snapshot.tick === b.tick - 1 ? last.came : { ...b.player.at, y: b.player.feet ?? groundAt(level, b.player.at) }
  const now: Reached = {
    what, id, at, came, ...nightNow(b), ...(journey === undefined ? {} : { deeds: deedsOf(journey) }),
    ...(b.jeeps === undefined ? {} : { jeeps: b.jeeps }), ...(b.part === undefined ? {} : { part: b.part }), ...(b.aidUsed === undefined ? {} : { aidUsed: b.aidUsed }), ...(fell === undefined ? {} : { fell }),
  }
  const all = [...was.filter((r) => r.id !== id && (distance(r.at, at) >= R.apart || distance(r.came, came) >= R.apart)), now]
  // The oldest goes; but about a square, with every other one near him, it stays, and the next does.
  if (all.length > R.keeps) all.splice(all.slice(1).some((r) => distance(r.came, came) >= R.least + R.apart) ? 0 : 1, 1)
  return { ...b, reached: all }
}

// ---------------------------------------------------------------- waking at one

/** Before it, on the side he came from, where he can stand and sees it; before a house, one he only saw, or where there is no such place, where he was as he came. */
function standsAt(level: BreachLevel, { what, id, at, came, snapshot }: Reached): Pick<PlayerState, 'at' | 'yaw' | 'feet'> {
  const world = worldOf(level), { size = 0, side } = placesOf(level).find((p) => p.id === id) ?? {}
  // Up against it, or in its seat, no straight way goes from where he was: from the nearest open ground.
  const from = openNear(level, 'person', came, what === 'jeep' && snapshot.player.jeep !== undefined ? 4 : 1.5) ?? came
  if (what !== 'house' && distance(came, at) <= R.near[what] + 1) for (const metres of R.stands) {
    const round = Array.from({ length: 16 }, (_, k): Spot => { const p = add(at, { x: exact.cos((k * Math.PI) / 8) * (size + metres), z: exact.sin((k * Math.PI) / 8) * (size + metres) }); return { ...p, y: groundAt(level, p) } })
    const best = round.filter((p) => (side === undefined || dot(sub(p, at), side) > 0) && fitsAt(world, p, p.y, PLAYER.radius, HEIGHTS.you.stand) && walksStraight(netOf(level), PERSON, from, p) && sees(level, p, { what, at, size })).sort((p, q) => distance(p, from) - distance(q, from))[0]
    if (best !== undefined) return { at: { x: best.x, z: best.z }, feet: best.y, yaw: yawOf(best, at) }
  }
  return { at: { x: from.x, z: from.z }, feet: from.y, yaw: yawOf(from, at) }
}

/** With no fewer rounds than let him live: what is wanting to six, or to what his gate or his hall would give him, is in the revolver, and past its chambers in his coat. */
function armed(b: BreachState, base: BreachState): BreachState {
  const had = (of: BreachState): number => { const g = gunRounds(of); return g.revolver + (g.rifle ?? 0) + (of.hands?.loose ?? 0) }
  const wants = Math.min(R.rounds, had(base)) - had(b), h = b.hands
  if (wants <= 0 || h === undefined) return b
  const { revolver } = gunRounds(b), loaded = Math.min(wants, REVOLVER.chambers - revolver)
  let left = loaded
  const hands = { ...h, chambers: h.chambers.map((c) => (c !== 'live' && left > 0 ? (left--, 'live' as const) : c)), loose: h.loose + wants - loaded }, holds = b.mapNight?.holstered
  return b.mapNight?.gun !== 'rifle' ? { ...b, hands, rounds: b.rounds + loaded } : holds == null ? b : { ...b, hands, mapNight: { ...b.mapNight, holstered: { ...holds, rounds: holds.rounds + loaded } } }
}

/** The pair that killed him, or the big one. Null: something else did. */
function killers(b: BreachState): PackId | 'headline' | null {
  const last = b.hits.at(-1)
  return last?.takenBy !== 'player' ? null : last.by === 'headline' ? 'headline' : typeof last.by === 'number' ? (b.actors[last.by]?.pack ?? null) : null
}

/** The big one that has the road to the town, about again: where it was as he came on it, or, too near there or his killer, on the road by where he fell. */
function bigAbout(level: BreachLevel, b: BreachState, fell: Vec2, killed: boolean): BreachState['headline'] {
  const { headline: h, player: { at: you } } = b, line = level.road?.lines[0]
  if (line === undefined || h.phase !== 'called') return h
  const on = Array.from({ length: Math.floor(metresOf(line) / 8) }, (_, i) => pointAlong(line, i * 8).at).filter((p) => distance(p, you) >= R.big), want = killed ? fell : h.at
  const at = (!killed && distance(h.at, you) >= R.big) || on.length === 0 ? h.at : putDown(level, on.reduce((p, q) => (distance(q, want) < distance(p, want) ? q : p)), you)
  return { ...h, at, ...(h.goal === undefined ? {} : { goal: at }), ...(h.hunt === undefined ? {} : { hunt: { ...h.hunt, since: b.tick } }) }
}

/** What walks about by night, none of it near where he wakes, and those that killed him where he fell, looking for him. */
function about(level: BreachLevel, b: BreachState, fell: PlayerState, killer: PackId | 'headline' | null): BreachState {
  const by = killer === 'headline' ? null : killer, you = b.player.at, tick = b.tick
  let { actors } = b
  let prowl = (b.prowl ?? []).map((m) => {
    const round = roundOf(level, m.pack)
    if (round === undefined || round.habit !== 'rounds' || distance(slotOf(round, m.along, 0), you) >= R.clear || actors.some((a) => a.pack === m.pack && a.gone !== undefined)) return m
    const all = Array.from({ length: Math.max(1, Math.floor(round.metres / 6)) }, (_, k) => startAlong(round) + k * 6), off = (along: number): number => distance(slotOf(round, along, 0), you)
    const along = (all.find((s) => off(s) >= R.clear) ?? all.reduce((a, s) => (off(s) > off(a) ? s : a))) % round.metres
    let i = 0
    actors = actors.map((a): Actor => (a.pack === m.pack && a.mode !== 'dead' ? { ...a, ...prowlStart(round, i++, along) } : a))
    return { ...m, along }
  })
  const round = by === null ? undefined : roundOf(level, by), pair = actors.filter((a) => a.pack === by && a.mode !== 'dead')
  // In a pen it stays in that.
  if (round !== undefined && round.pen === undefined && fell.underground === null && pair.length > 0) {
    const d = distance(fell.at, you), way = scale(sub(fell.at, you), 1 / Math.max(1e-6, d)), side = { x: -way.z, z: way.x }
    const spots = pair.map((a, i): Spot | null => {
      const p = add(add(you, scale(way, Math.max(d + R.past, R.off))), scale(side, i === 0 ? 1.5 : -1.5)), at = openNear(level, fitOf(a.kind), { ...p, y: groundAt(level, p) }, 9)
      return at === null || distance(at, you) < R.off - 8 ? null : at
    })
    if (spots.every((s) => s !== null)) {
      const put = new Map(pair.map((a, i): [Actor['id'], Actor] => { const s = spots[i]!; return [a.id, { ...a, at: { x: s.x, z: s.z }, feet: s.y, facing: yawOf(s, fell.at), mode: 'prowl' }] }))
      actors = actors.map((a) => put.get(a.id) ?? a)
      prowl = [...looksWhereHeFell(prowl, by!, { ...fell.at, y: fell.feet ?? groundAt(level, fell.at) }, R.sure, [...put.values()], tick)]
    }
  }
  return { ...b, actors, headline: bigAbout(level, b, fell.at, killer === 'headline'), ...(b.prowl === undefined ? {} : { prowl }) }
}

/** Killed: before the last thing he came to that is not where he fell, or, fallen there twice, the one before it. Null: there is none; `base` is the night begun again as it was till then. */
export function atTheLastThing(b: BreachState, level: BreachLevel, base: BreachState): BreachState | null {
  const things = b.reached ?? [], fell = b.player
  if (!R.on) return null
  for (let i = things.length - 1; i >= 0; i--) {
    const r = things[i]!
    if (r.fell !== undefined && distance(r.fell, fell.at) < R.same) continue
    const { up: _up, jeep: _jeep, fell: _fell, lip: _lip, peers: _peers, brink: _brink, landed: _landed, shoved: _shoved, stoop: _stoop, stoppedMetres: _stopped, fireHeld: _held, ...body } = r.snapshot.player
    const player: PlayerState = { ...body, ...standsAt(level, r), pitch: 0, stance: 'walk', inside: null, cooldown: 0 }
    if (distance(player.at, fell.at) < R.least) continue
    const { part: _part, aidUsed: _aid, jeeps: _jeeps, ...then } = againFrom(level, b, r, player)
    const whole = armed({ ...then, ...(r.part === undefined ? {} : { part: r.part }), ...(r.aidUsed === undefined ? {} : { aidUsed: r.aidUsed }), ...(r.jeeps === undefined ? {} : { jeeps: r.jeeps }) }, base)
    const again = goneAgain(level, about(level, whole, fell, killers(b)), b.tide)
    // What is kept in a pen stays in it, and what sleeps or eats there did so as he came by.
    if (again.actors.some((a) => { const round = a.mode === 'dead' ? undefined : roundOf(level, a.pack); return round !== undefined && round.pen === undefined && distance(a.at, player.at) < (round.habit === 'rounds' ? R.tooNear : R.tooNear / 2) })) continue
    return { ...again, reached: [...things.slice(0, i), { ...r, fell: fell.at }] }
  }
  return null
}
