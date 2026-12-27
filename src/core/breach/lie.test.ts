/**
 * lane/way, 2026-12-19: the lie (08 section 4, R175 (3), R178) under the map's night: two rings at the start; the
 * airstrip's wrecks and its radio; the town's gate locked; the lockdown's moment, which rings today's jobs (the stand-ins
 * for his sensors) all at once; a job crossed when pulled; the last opens the gate; the night ends at it. No helicopter.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { advanceBreach } from '../acts/breach.ts'
import { GATE_LEAVE, GATE_WARNS, LOCKDOWN, MAP_LIE, RADIO } from '../data/mapNight.ts'
import { KEYCAP_AT } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { cellCentreWorld } from '../ids.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { cardView } from '../view/cardView.ts'
import { breachView } from '../view/firstPersonView.ts'
import { withWay } from './mapNight.ts'
import { doorOpen, doorRelaysOf } from './power.ts'

function armed(name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct {
  const found = referencePark(name)
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  // Nothing hunts in these tests: the lie's rules, not the animals'.
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

const at = (act: BreachAct, p: Vec2): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: p, inside: null, underground: null } } })

/** `ticks` ticks of `input` (the first only of `first`), gathering events; stops if the night ends. */
function play(act: BreachAct, ticks: number, input: FirstPersonInput = IDLE_INPUT, first: FirstPersonInput = input) {
  let s = act
  const events: GameEvent[] = []
  for (let i = 0; i < ticks; i++) {
    const next = advanceBreach(s, i === 0 ? first : input)
    if (!next.ok) throw new Error('refused')
    events.push(...next.events)
    if (next.state.act !== 'breach') return { act: s, events, ended: next.state }
    s = next.state
  }
  return { act: s, events, ended: null }
}

const kinds = (events: readonly GameEvent[]) => events.map((e) => e.kind)
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const airfieldCrossed = (act: BreachAct): boolean | undefined => act.breach.mapNight!.rings.find((r) => r.kind === 'airfield')?.crossed

describe.each(REFERENCE_PARK_NAMES)('the lie on %s', (name) => {
  const start = armed(name)
  const way = start.level.way!
  const step = cellCentreWorld(start.level.strongpointStep, start.level.cellWorldMetres)
  const jobs = doorRelaysOf(start.level)

  it('starts with two rings, the airstrip and the town, and nothing pointing the way', () => {
    expect(start.breach.mapNight!.rings.map((r) => r.kind)).toEqual(['airfield', 'town'])
    const frame = breachView(start, [])
    expect([frame.jobLights, frame.litAhead, frame.hud.jobs, frame.hud.map?.leads, frame.hud.map?.route]).toEqual([undefined, undefined, undefined, [], []])
    expect(frame.hud.map?.markers.some((m) => m.kind === 'player')).toBe(false)
    expect(frame.way?.prompt).toBe(true)
  })

  // R196, R197 (rulings C and D, 2026-12-20): his words come first, from the radio, and cross the airstrip's ring; as they
  // end the jobs are ringed and the character's line stands with them. Never both lines at once.
  it('at the airstrip: the wrecks; the radio calls and its words cross the ring; as they end, every job is ringed with the character\'s line', () => {
    const there = play(at(start, step), 1)
    expect(kinds(there.events)).toContain('wrecksFound')
    expect(airfieldCrossed(there.act)).toBe(false)
    expect(there.act.breach.mapNight!.rings.some((r) => r.kind === 'job')).toBe(false)
    const called = play(there.act, ticks(MAP_LIE.lockdownAfterSeconds) + 1)
    expect(called.events.filter((e) => e.kind === 'radio')).toEqual([{ kind: 'radio', at: way.airfield.radio, why: 'storm' }])
    expect(airfieldCrossed(called.act)).toBe(true)
    expect(kinds(called.events)).not.toContain('lockdown')
    const saying = breachView(called.act, []).way
    expect(saying?.answer).toMatchObject({ line: RADIO.storm, by: 'radio', from: { x: way.airfield.radio.x, z: way.airfield.radio.z } })
    expect(saying?.lockdown).toBeUndefined()
    const waited = play(called.act, ticks(RADIO.answerSeconds) + 1)
    expect(waited.events.filter((e) => e.kind === 'lockdown')).toEqual([{ kind: 'lockdown', at: 'airfield' }])
    const rings = waited.act.breach.mapNight!.rings.filter((r) => r.kind === 'job')
    expect(rings.map((r) => r.job).sort()).toEqual([...jobs].sort())
    expect(new Set(rings.map((r) => r.since)).size).toBe(1)
    const said = breachView(waited.act, []).way
    expect(said?.lockdown).toMatchObject({ at: 'airfield', line: LOCKDOWN.draftLine, by: 'you' })
    expect(said?.answer).toBeUndefined()
    // The line stands as long as it takes to read, then goes.
    expect(breachView(play(waited.act, ticks(LOCKDOWN.lineSeconds) - 2).act, []).way?.lockdown?.line).toBe(LOCKDOWN.draftLine)
    expect(breachView(play(waited.act, ticks(LOCKDOWN.lineSeconds) + 2).act, []).way?.lockdown).toBeUndefined()
  })

  it('the radio answers a press with his storm line, and the moment comes as the answer ends', () => {
    const there = play(at(start, way.airfield.radio), 2, IDLE_INPUT, { ...IDLE_INPUT, use: true })
    expect(there.events.filter((e) => e.kind === 'radio')).toEqual([{ kind: 'radio', at: way.airfield.radio, why: 'storm' }])
    expect(breachView(there.act, []).way?.answer?.line).toBe(RADIO.storm)
    expect(airfieldCrossed(there.act)).toBe(true)
    const answered = play(there.act, Math.round(RADIO.answerSeconds * TICK_HZ))
    expect(kinds(answered.events)).toContain('lockdown')
    expect(RADIO.storm).toBe('The storm is just too nasty.')
    expect(RADIO.aviary).toBe('Oh we had to turn back')
  })

  // The coordinating session's ruling G (2026-12-20, R200; the checker's frames 296, 302 and 423: at the gate the radio
  // spoke at once from about 400 m away and the airfield was crossed, though the player had never seen a wreck or touched
  // the radio). At the gate the character's line is about the gate before them and the jobs are ringed; the radio and the
  // airfield's cross are the airfield's alone.
  it('at the town first: the gate found shut brings the character\'s line and the job rings, with no radio and no cross', () => {
    const there = play(at(start, way.town.at), 1)
    expect(kinds(there.events)).toContain('gateShut')
    expect(there.events.filter((e) => e.kind === 'lockdown')).toEqual([{ kind: 'lockdown', at: 'town' }])
    expect(kinds(there.events)).not.toContain('radio')
    expect(airfieldCrossed(there.act)).toBe(false)
    expect(there.act.breach.mapNight!.rings.filter((r) => r.kind === 'job').map((r) => r.job).sort()).toEqual([...jobs].sort())
    const said = breachView(there.act, []).way
    expect(said?.lockdown).toMatchObject({ at: 'town', line: LOCKDOWN.draftLine, by: 'you' })
    expect(said?.answer).toBeUndefined()
    // Waiting there brings no radio: the airfield stays ringed and not crossed.
    const waited = play(there.act, ticks(MAP_LIE.lockdownAfterSeconds + RADIO.answerSeconds + LOCKDOWN.lineSeconds) + 2)
    expect(kinds(waited.events)).not.toContain('radio')
    expect(airfieldCrossed(waited.act)).toBe(false)
    expect(breachView(waited.act, []).way?.answer).toBeUndefined()
  })

  it('then the airfield: the radio reached, or used, brings his words and the cross, and no second lockdown', () => {
    // The gate's line has been read and gone by the time you reach the airfield, hundreds of metres off.
    const told = play(at(start, way.town.at), ticks(LOCKDOWN.lineSeconds) + 2).act
    expect(breachView(told, []).way?.lockdown).toBeUndefined()
    // Reached, untried: it calls by itself after the wrecks, as it does at the airfield first.
    const reached = play(at(told, step), 1)
    expect(kinds(reached.events)).toContain('wrecksFound')
    expect(airfieldCrossed(reached.act)).toBe(false)
    const called = play(reached.act, ticks(MAP_LIE.lockdownAfterSeconds) + 1)
    expect(called.events.filter((e) => e.kind === 'radio')).toEqual([{ kind: 'radio', at: way.airfield.radio, why: 'storm' }])
    expect(airfieldCrossed(called.act)).toBe(true)
    expect(breachView(called.act, []).way?.answer).toMatchObject({ line: RADIO.storm, by: 'radio' })
    const after = play(called.act, ticks(RADIO.answerSeconds + LOCKDOWN.lineSeconds) + 2)
    expect(kinds(after.events)).not.toContain('lockdown')
    expect(breachView(after.act, []).way?.lockdown).toBeUndefined()
    // Used: its words and the cross at once, and nothing after them.
    const pressed = play(at(told, way.airfield.radio), 2, IDLE_INPUT, { ...IDLE_INPUT, use: true })
    expect(pressed.events.filter((e) => e.kind === 'radio')).toEqual([{ kind: 'radio', at: way.airfield.radio, why: 'storm' }])
    expect(airfieldCrossed(pressed.act)).toBe(true)
    expect(breachView(pressed.act, []).way?.lockdown).toBeUndefined()
    expect(kinds(play(pressed.act, ticks(RADIO.answerSeconds + LOCKDOWN.lineSeconds) + 2).events)).not.toContain('lockdown')
  })

  it('at the airfield first, the town\'s gate found later brings no radio and no second moment', () => {
    const there = play(at(start, step), 1)
    const told = play(there.act, ticks(MAP_LIE.lockdownAfterSeconds + RADIO.answerSeconds) + 2).act
    expect(told.breach.mapNight!.lockdown?.at).toBe('airfield')
    const gate = play(at(told, way.town.at), ticks(RADIO.answerSeconds) + 2)
    expect(kinds(gate.events)).toContain('gateShut')
    expect(kinds(gate.events)).not.toContain('radio')
    expect(kinds(gate.events)).not.toContain('lockdown')
  })

  it('R191 (2): the lie turns with a sound and his words: untried, the radio calls before the jobs are ringed; tried, it does not call again', () => {
    const there = play(at(start, step), 1)
    const waited = play(there.act, ticks(MAP_LIE.lockdownAfterSeconds + RADIO.answerSeconds) + 2)
    const lockdownAt = waited.events.findIndex((e) => e.kind === 'lockdown')
    const radioAt = waited.events.findIndex((e) => e.kind === 'radio')
    expect(radioAt).toBeGreaterThanOrEqual(0)
    expect(lockdownAt).toBeGreaterThan(radioAt)
    expect(waited.events.filter((e) => e.kind === 'radio')).toEqual([{ kind: 'radio', at: way.airfield.radio, why: 'storm' }])
    const pressed = play(at(start, way.airfield.radio), 2, IDLE_INPUT, { ...IDLE_INPUT, use: true })
    const answered = play(pressed.act, Math.round(RADIO.answerSeconds * TICK_HZ) + 2)
    expect(kinds(answered.events)).toContain('lockdown')
    expect(kinds(answered.events)).not.toContain('radio')
  })

  // The coordinator, joining the way and look lanes (candidate 77): both built this key. The look's stands: its height is
  // the picture's (KEYCAP_AT.radio, set from a frame) and it shows until the radio has answered once, as every verb's key does.
  it('R191 (2): the radio in reach shows E on it, pressed, and not while its answer plays', () => {
    const near = at(start, { x: way.airfield.radio.x + 1, z: way.airfield.radio.z })
    expect(breachView(near, []).keycaps).toEqual([{ keys: ['E'], at: { x: way.airfield.radio.x, y: KEYCAP_AT.radio, z: way.airfield.radio.z } }])
    const answering = play(near, 2, IDLE_INPUT, { ...IDLE_INPUT, use: true }).act
    expect(breachView(answering, []).keycaps ?? []).toEqual([])
    expect(breachView(at(start, { x: way.airfield.radio.x + 10, z: way.airfield.radio.z }), []).keycaps?.some((k) => k.at !== null && k.at.x === way.airfield.radio.x) ?? false).toBe(false)
  })

  it('a job pulled is crossed; the last opens the town\'s gate; the night ends there, and no helicopter comes', () => {
    const locked = play(at(start, way.town.at), ticks(RADIO.answerSeconds) + 2).act
    const one = jobs[0]!
    const pulledOne = play({ ...locked, breach: { ...locked.breach, relaysOn: locked.breach.relaysOn.map((on, id) => on || id === one) } }, 1)
    expect(pulledOne.act.breach.mapNight!.rings.find((r) => r.job === one)?.crossed).toBe(true)
    expect(pulledOne.act.breach.mapNight!.newAt).toBe(pulledOne.act.breach.tick)
    // Standing at the locked gate ends nothing.
    expect(play(pulledOne.act, 3 * TICK_HZ).ended).toBeNull()
    const all = { ...pulledOne.act, breach: { ...pulledOne.act.breach, relaysOn: pulledOne.act.breach.relaysOn.map((on, id) => on || jobs.includes(id as never)) } }
    expect(doorOpen(all.level, all.breach.relaysOn)).toBe(false)
    const opening = play(all, 1)
    expect(kinds(opening.events)).toContain('gateOpens')
    expect(kinds(opening.events)).not.toContain('lastSocket')
    // R222: the night closes by itself behind you (gateLeave.test.ts), and then the card.
    const out = play(opening.act, Math.round((GATE_WARNS.seconds + MAP_LIE.gateOpenSeconds + GATE_LEAVE.seconds.struck) * TICK_HZ) + 2)
    expect(out.ended?.act).toBe('ending')
    expect(out.events.find((e) => e.kind === 'ended')).toEqual({ kind: 'ended', ending: 'escape' })
    expect(out.act.breach.boarding).toBeUndefined()
    // lane/way, 2026-12-20 (the room lane's play: the card said the helicopter took you out): the card names the town's gate.
    const ended = out.ended!
    if (ended.act !== 'ending') throw new Error('not the ending')
    expect(ended.card.out).toBe('town')
    const morning = cardView(ended)
    expect(morning.card === 'ending' ? morning.lines : []).toEqual(["You got out through the town's gate."])
    for (const card of [cardView(ended), morning]) expect(JSON.stringify(card)).not.toMatch(/helicopter/i)
  })

  it('points of interest show on a click with the map up: the racks with rounds', () => {
    const up = { ...IDLE_INPUT, map: true }
    const shown = play(start, 2, up, up)
    const clicked = play(shown.act, 1, { ...up, fire: true })
    const points = breachView(clicked.act, []).hud.map?.way?.points
    expect(points?.length).toBe(start.level.stations.filter((s) => s.cell !== start.level.strongpoint && s.rounds > 0).length)
    expect(breachView(shown.act, []).hud.map?.way?.points).toBeNull()
  })

  // Look's ask (asks/way.md, 22:00Z): under the map's night the airstrip's shelter must never take the player in as
  // today's strongpoint, or with every job on it would board the helicopter and end the night there, not at the town.
  it('the airstrip\'s shelter, every job on, does not take you in: no boarding, the night ends only at the town', () => {
    const zone = start.level.geometry.safeZones.find((z) => z.kind === 'strongpoint')!
    const inside = { x: (zone.bounds.min.x + zone.bounds.max.x) / 2, z: (zone.bounds.min.z + zone.bounds.max.z) / 2 }
    let s = at({ ...start, breach: { ...start.breach, relaysOn: start.breach.relaysOn.map(() => true) } }, inside)
    for (let i = 0; i < 20 * TICK_HZ; i++) {
      const next = advanceBreach(s, IDLE_INPUT)
      expect(next.state.act).toBe('breach')
      if (next.state.act !== 'breach') break
      s = next.state
      expect(s.breach.player.inside).not.toBe(start.level.strongpoint)
      expect(s.breach.phase).toBe('crossing')
      expect(s.breach.boarding).toBeUndefined()
    }
  })

  // Found by a hand-played night (a6f2f738, compact): the paper showed every job's and station's mark from the first raise.
  it('the paper is the park as built: no job, station, pack or ink of the night, before the moment or after', () => {
    const up = play(start, 2 * TICK_HZ, { ...IDLE_INPUT, map: true }).act
    const broken = { ...up, breach: { ...up.breach, map: { ...up.breach.map!, notes: [{ kind: 'fenceDown' as const, at: start.level.strongpoint, tick: up.breach.tick }] } } }
    for (const act of [up, broken]) {
      const map = breachView(act, []).hud.map!
      expect(map.markers.every((k) => k.kind === 'tunnel')).toBe(true)
      expect(map.notes).toEqual([])
      expect(map.pens.every((p) => !p.loose)).toBe(true)
      expect([map.wake, map.refuge, map.shelter]).toEqual([null, undefined, undefined])
      expect(map.way?.rings.map((r) => r.kind)).toEqual(['airfield', 'town'])
    }
  })
})
