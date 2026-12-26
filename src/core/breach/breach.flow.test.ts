/**
 * Unit `breach-core`: the breach tick (`advanceBreach`) and the start (`startBreach`) on the
 * corridor level, with breach-animals' `spawnActors` and `stepAnimals` stood in by a pass-through
 * that lands only the hits a test queues. It tests breach-core's half of the seam alone; the
 * architect's tests in breach.test.ts run the real animals once that unit lands.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IDLE_INPUT, type Actor, type ActorAttention, type AnimalTickInput, type AnimalTickResult, type BreachState, type FirstPersonInput, type HeadlineState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { AMMO, FOUNDER_SHARE, HELI_BOARD, HOLDS, PLAYER, SAVE, WAKE } from '../data/breach.ts'
import { WITNESS } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { actorId, cellCentreWorld, memberId, penId, relayId, seedOf, tickOf, viewId } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { soundsFor } from '../view/sounds.ts'

const animals = vi.hoisted(() => ({
  queued: [] as AnimalTickResult['hits'][],
  inputs: [] as AnimalTickInput[],
}))

vi.mock('./animals/spawn.ts', () => ({
  spawnActors: (): Actor[] => [],
  startHeadline: (level: BreachLevel) => ({ phase: 'away', at: level.spawn.at, facing: 0, unseenFor: 0 }),
}))
vi.mock('./animals/step.ts', () => ({
  stepAnimals: (_level: BreachLevel, input: AnimalTickInput): AnimalTickResult => {
    animals.inputs.push(input)
    return { actors: input.actors, attention: input.attention, headline: input.headline, hits: animals.queued.shift() ?? [], events: [] }
  },
  // 05 rules 8 and 11: the big one's hearing and the siren's waking are breach-animals' too: nothing heard here.
  bigOneHears: (_level: BreachLevel, headline: HeadlineState) => ({ headline, events: [] }),
  sirenWakes: (_level: BreachLevel, actors: readonly Actor[], attention: readonly ActorAttention[]) => ({ actors, attention }),
}))

const { advanceBreach } = await import('../acts/breach.ts')
const { startBreach } = await import('./start.ts')
const { playOpening } = await import('../../testing/opening.ts')

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const level = corridorLevel()

beforeEach(() => {
  animals.queued = []
  animals.inputs = []
})

/** The breach at the cut (R51), before the opening scene. */
function cutAct(lvl: BreachLevel = level): BreachAct {
  return { version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level: lvl, breach: startBreach(park, risk, lvl) }
}

/** The breach proper, the opening played (R51): the map in hand outside the bunker's door, alone (R52). */
function startAct(lvl: BreachLevel = level, over: Partial<BreachState> = {}): BreachAct {
  const opened = playOpening(cutAct(lvl)).act
  return { ...opened, breach: { ...opened.breach, ...over } }
}

interface Run {
  readonly state: GameState
  readonly events: GameEvent[]
}

function play(act: BreachAct, input: (a: BreachAct) => FirstPersonInput, done: (a: BreachAct) => boolean, maxTicks: number): Run {
  let state: GameState = act
  const events: GameEvent[] = []
  for (let i = 0; i < maxTicks && state.act === 'breach' && !done(state); i++) {
    const next = advanceBreach(state, input(state))
    if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
    events.push(...next.events)
    state = next.state
  }
  return { state, events }
}

/** One tick that must be accepted. */
function step(act: BreachAct, input: FirstPersonInput): Run {
  const next = advanceBreach(act, input)
  if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
  return { state: next.state, events: [...next.events] }
}

/**
 * Round nineteen, step 5 (HELI_BOARD): an escape chosen at the pad boards the helicopter, input ignored, and the night
 * ends HELI_BOARD.seconds later: one tick that must be accepted, then idle ticks to the end, the events of all of them.
 */
function escape(act: BreachAct, input: FirstPersonInput): Run {
  const first = step(act, input)
  if (first.state.act !== 'breach') return first
  const rest = play(first.state, () => IDLE_INPUT, () => false, HELI_BOARD.seconds * TICK_HZ + 2)
  return { state: rest.state, events: [...first.events, ...rest.events] }
}

function breachOf(state: GameState): BreachAct {
  if (state.act !== 'breach') throw new Error(`left the breach for ${state.act}`)
  return state
}

/** Yaw 0 faces -z and a positive yaw turns left, so east is -PI/2. */
const faceEast = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })
const at = (x: number, y: number) => corridorPoint(x, y)
/** At (x, y) facing east, armed with 12 rounds as if from a station (R53 starts you unarmed). */
const ARMED = { armed: true, rounds: 12 }
const placed = (act: BreachAct, x: number, y: number): BreachAct => ({ ...act, breach: { ...act.breach, ...ARMED, player: { ...act.breach.player, at: at(x, y), yaw: -Math.PI / 2 } } })

describe('the bell (r62 to r67, R51, R52)', () => {
  it('r62 to r67, R52: the starting kit, nobody with you, Dana waiting, relays off, the opening at the cut', () => {
    const b = startBreach(park, risk, level)
    expect(b.rounds).toBe(level.start.rounds)
    expect(b.withYou).toEqual([])
    expect(b.waiting).toEqual([{ station: cell(10, 10), members: [memberId(2)] }])
    expect(b.relaysOn).toEqual([false])
    expect(b.phase).toBe('bunker')
    expect(b.opening?.beat).toBe('dome')
    expect(JSON.parse(JSON.stringify(b))).toEqual(b)
  })

  it('r66, R12, R51: the roll call plays as you take the map, and the door save is where you stand outside the door', () => {
    const { act: out, events } = playOpening(cutAct())
    expect(events.filter((e) => e.kind === 'rollCall')).toEqual([{ kind: 'rollCall', lines: level.rollCall }])
    expect(out.breach.phase).toBe('crossing')
    expect(out.breach.save.at).toBe('door')
    expect(out.breach.save.snapshot.player.at).toEqual(out.breach.player.at)
    expect(out.breach.save.snapshot.player.at.x).toBeGreaterThan(level.spawn.at.x)
  })

  // Regression (careful park, seed 59): the save taken as you stepped out held what was under way
  // then. Out of rounds with a pack mid-leap, every reload died in the same leap, without end. The
  // park now waits through the opening, so the door save holds the animals and headline as they began.
  it('R12, R51: the door save holds the opening kit and the animals and headline as the breach began', () => {
    const cut = cutAct()
    const out = playOpening(cut).act.breach
    expect(out.save.snapshot.rounds).toBe(level.start.rounds)
    expect(out.save.snapshot.actors).toEqual(cut.breach.actors)
    expect(out.save.snapshot.headline).toEqual(cut.breach.headline)
  })
})

describe('stations (r83)', () => {
  // R116 (2026-12-18): the station hands over nobody of its own. 05 rule 3 (2026-12-18): Dana, whom the
  // cut cut off (level.detail.scattered), waits there undrawn and joins as you come in; nothing saves.
  it('r83: in the station, use refills to its rack (round nineteen), and it does not save; 05 rule 3: Dana, cut off, waits there and joins', () => {
    const spent = startAct(level, { rounds: 3 })
    expect(spent.breach.withYou).toEqual([])
    expect(spent.breach.waiting).toEqual([{ station: cell(10, 10), members: [memberId(2)] }])
    const walked = play(spent, faceEast, (a) => a.breach.player.inside !== null, 60 * TICK_HZ)
    // Round nineteen (RACK): walking in gives nothing; use inside asks the rack.
    expect(breachOf(walked.state).breach.rounds).toBe(3)
    const asked = step(breachOf(walked.state), { ...IDLE_INPUT, use: true })
    const state = asked.state
    const events = [...walked.events, ...asked.events]
    const b = breachOf(state).breach
    expect(b.player.inside).toBe(cell(10, 10))
    expect(b.save.at).toBe('door')
    expect(b.rounds).toBe(AMMO.doorRifle.holds)
    expect(b.withYou).toEqual([memberId(2)])
    expect(b.waiting).toEqual([{ station: cell(10, 10), members: [] }])
    expect(events.filter((e) => e.kind === 'memberJoined')).toEqual([{ kind: 'memberJoined', member: memberId(2), station: cell(10, 10) }])
    expect(events.some((e) => e.kind === 'saved')).toBe(false)
  })

  // Amended round nine (R121, 2026-12-18): its rack gives once and then says it is empty. 05 step 4: no save.
  it('r83: every time you enter, not only the first', () => {
    // 05 rule 1: come in with an empty rifle, so the rack (a rifle's load) gives all it holds.
    const walkedIn = play(startAct(level, { rounds: 0 }), faceEast, (a) => a.breach.player.inside !== null, 60 * TICK_HZ)
    expect(breachOf(walkedIn.state).breach.player.inside).toBe(cell(10, 10))
    // Round nineteen (RACK): use inside asks the rack, once.
    const inStation = step(breachOf(walkedIn.state), { ...IDLE_INPUT, use: true })
    expect(breachOf(inStation.state).breach.rounds).toBeGreaterThan(0)
    const out = play(breachOf(inStation.state), faceEast, (a) => a.breach.player.inside === null, 30 * TICK_HZ)
    const drained = breachOf(out.state)
    const back = { ...drained, breach: { ...drained.breach, rounds: 1 } }
    const west = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: Math.PI / 2 - a.breach.player.yaw })
    const walkedBack = play(back, west, (a) => a.breach.player.inside !== null, 30 * TICK_HZ)
    const again = step(breachOf(walkedBack.state), { ...IDLE_INPUT, use: true })
    expect(breachOf(again.state).breach.rounds).toBe(1)
    expect(breachOf(again.state).breach.save.at).toBe('door')
    expect(again.events.map((e) => e.kind)).toContain('rackEmpty')
  })
})

describe('the detail as lives (r84 to r87, R12)', () => {
  it('r86, R12, R80, 05 rule 3: alone and hurt, a hit loses the night, and it begins again outside the bunker door, whole', () => {
    // R116: alone means the detail is spent (Dana is with you from the door). R129 (1): spent at the
    // door's save too, or the death costs her (she would come back with the reload).
    const opened = startAct(level)
    const spent = [...opened.breach.dead, ...opened.breach.withYou]
    // 05 rule 3 (Addendum 15): hurt already, so the hit is the night's end, not a hurt.
    const alone = startAct(level, { withYou: [], dead: spent, hurt: { at: opened.breach.tick, by: 'headline' }, save: { ...opened.breach.save, snapshot: { ...opened.breach.save.snapshot, withYou: [], dead: spent } } })
    expect(alone.breach.withYou).toEqual([])
    const walked = breachOf(play(alone, faceEast, () => false, 2 * TICK_HZ).state)
    animals.queued = [[{ by: 'headline', at: { x: 3, z: 4 }, cause: { kind: 'headline' }, large: true }]]
    const hit = step(walked, IDLE_INPUT)
    const b = breachOf(hit.state).breach
    // R80: the death names the animal and where it stood, so the view can turn you to it; the restart
    // says whether you wake with a rifle, and none is heard by a player who has none.
    expect(hit.events).toContainEqual(expect.objectContaining({ kind: 'hit', by: 'headline', at: { x: 3, z: 4 }, you: { at: walked.breach.player.at, yaw: walked.breach.player.yaw } }))
    // Asked by look (R80's death beat): while the screen shows the death and its red beat, W does nothing.
    const held = { ...IDLE_INPUT, moveZ: 1, yawDelta: 0.3 }
    let waking = hit.state
    for (let i = 0; i < Math.round((WAKE.holdSeconds + WAKE.darkSeconds + WAKE.redSeconds) * TICK_HZ); i++) waking = step(breachOf(waking), held).state
    expect(breachOf(waking).breach.player.at).toEqual(b.player.at)
    expect(breachOf(waking).breach.player.yaw).toBe(b.player.yaw)
    const awake = step(breachOf(step(breachOf(waking), held).state), held)
    expect(breachOf(awake.state).breach.player.at).not.toEqual(b.player.at)
    expect(hit.events).toContainEqual({ kind: 'reloaded', at: 'door', armed: b.armed, nightLost: true })
    expect(soundsFor(hit.events.filter((e) => e.kind === 'reloaded').map((e) => ({ ...e, armed: false }))).map((c) => c.sound)).not.toContain('rifle.reload')
    expect(soundsFor(hit.events.filter((e) => e.kind === 'reloaded').map((e) => ({ ...e, armed: true }))).map((c) => c.sound)).toContain('rifle.reload')
    expect(b.reloads).toBe(1)
    expect(b.player.at).toEqual(alone.breach.save.snapshot.player.at)
    expect(b.hits).toEqual([expect.objectContaining({ takenBy: 'player', died: true, cause: { kind: 'headline' } })])
    expect(b.tick).toBe(walked.breach.tick + 1)
  })

  // Asked by actors (2026-12-18 05:20Z): a member who dies for you lies where he fell, facing where you
  // stood, for the walk back (the fifth stranger never knew three of the detail had died).
  const hurtAct = (): BreachAct => {
    const met = startAct(level, { withYou: [memberId(0)] })
    return { ...met, breach: { ...met.breach, hurt: { at: met.breach.tick, by: 'headline' } } }
  }

  it('hurt, a member who dies taking a pack hunter\'s hit fell SAVE.stepInMetres toward it (kept as by), facing you; the scene says the same place', () => {
    const met = hurtAct()
    const you = met.breach.player.at
    const from = { x: you.x + 10, z: you.z }
    animals.queued = [[{ by: actorId(4), at: from, cause: { kind: 'fence', pen: penId(1) }, large: false }]]
    const r = step(met, IDLE_INPUT)
    const hit = breachOf(r.state).breach.hits[0]
    expect(hit?.died).toBe(true)
    expect(hit?.by).toBe(actorId(4))
    expect(hit?.fell?.at.x).toBeCloseTo(you.x + SAVE.stepInMetres, 6)
    expect(hit?.fell?.at.z).toBeCloseTo(you.z, 6)
    // Facing back to you: yaw pi/2 looks toward -x.
    expect(hit?.fell?.yaw).toBeCloseTo(Math.PI / 2, 6)
    expect(r.events).toContainEqual(expect.objectContaining({ kind: 'guardSaves', member: memberId(0), by: actorId(4), at: hit?.fell?.at }))
    // Round twelve: nothing else lands until both are down and the screen's hold after.
    const save = r.events.find((e) => e.kind === 'guardSaves')
    if (save?.kind !== 'guardSaves') throw new Error('no scene')
    expect(save.sceneSeconds).toBeCloseTo(save.downInSeconds + WITNESS.outSeconds, 9)
  })

  it('05 rule 3, Addendum 15: well, a hit hurts you: no man is spent, nothing is logged as a Hit, and nobody falls', () => {
    const met = startAct(level, { withYou: [memberId(0)] })
    animals.queued = [[{ by: actorId(4), at: { x: 0, z: 0 }, cause: { kind: 'fence', pen: penId(1) }, large: false }]]
    const r = step(met, IDLE_INPUT)
    const b = breachOf(r.state).breach
    expect(r.events).toContainEqual({ kind: 'hurt', by: actorId(4), at: { x: 0, z: 0 }, first: true })
    expect(b.hits).toEqual([])
    expect(b.hurt).toEqual({ at: tickOf(met.breach.tick + 1), by: actorId(4) })
    expect(b.withYou).toEqual([memberId(0)])
    expect(b.longerWindow).toBeUndefined()
  })

  it('r84, r87, 05 rule 3: hurt, a member with you takes the hit and dies, the hit keeps its cause, and the next raptor gives longer to shoot it in', () => {
    animals.queued = [[{ by: actorId(4), at: { x: 0, z: 0 }, cause: { kind: 'fence', pen: penId(1) }, large: false }]]
    const met = hurtAct()
    const hit = step(met, IDLE_INPUT)
    const b = breachOf(hit.state).breach
    expect(b.hits).toEqual([expect.objectContaining({ tick: tickOf(met.breach.tick + 1), cause: { kind: 'fence', pen: penId(1) }, takenBy: memberId(0), died: true, by: actorId(4) })])
    expect(b.dead).toContain(memberId(0))
    expect(b.withYou).not.toContain(memberId(0))
    expect(b.longerWindow).toBe(true)
    expect(b.hurt).toBeUndefined()
    expect(b.reloads).toBe(0)
  })
})

describe('the rifle (r81)', () => {
  const compy = (id: number, x: number): Actor => ({
    id: actorId(id), kind: 'compy', at: { x, z: at(8, 10).z }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: null, pen: null, cause: { kind: 'scatter' },
  })

  it('r81: a shot hits the first standing actor along your line, within range, and spends a round', () => {
    const from = placed(startAct(), 7, 10)
    const x = from.breach.player.at.x
    const actors = [compy(1, x + 20), compy(2, x + 10), { ...compy(3, x + 5), mode: 'dead' as const }, compy(4, x + AMMO.rangeCells * level.cellWorldMetres + 5)]
    // R135 (1): the sight down on the near compy's body (a compy stands under half a metre).
    const player = { ...from.breach.player, pitch: Math.atan2(0.25 - PLAYER.eyeHeight, 10) }
    const shot = step({ ...from, breach: { ...from.breach, actors, player } }, { ...IDLE_INPUT, fire: true })
    expect(shot.events).toContainEqual(expect.objectContaining({ kind: 'shot', hit: actorId(2) }))
    expect(animals.inputs.at(-1)).toMatchObject({ shotHit: actorId(2), shotFrom: from.breach.player.at })
    expect(breachOf(shot.state).breach.rounds).toBe(ARMED.rounds - 1)
  })

  it('r81: past range the shot hits nothing; with no rounds the rifle clicks; it cannot fire every tick', () => {
    const from = placed(startAct(), 7, 10)
    const far = [compy(1, from.breach.player.at.x + AMMO.rangeCells * level.cellWorldMetres + 5)]
    const miss = step({ ...from, breach: { ...from.breach, actors: far } }, { ...IDLE_INPUT, fire: true })
    expect(miss.events).toContainEqual(expect.objectContaining({ kind: 'shot', hit: null }))
    const again = step(breachOf(miss.state), { ...IDLE_INPUT, fire: true })
    expect(again.events.some((e) => e.kind === 'shot')).toBe(false)
    const empty = step({ ...from, breach: { ...from.breach, rounds: 0 } }, { ...IDLE_INPUT, fire: true })
    expect(empty.events).toContainEqual({ kind: 'dryFire' })
  })
})

describe('relays, the strongpoint and the ending (r75, r77, r92 to r94)', () => {
  const relay = at(12, 10)
  const toRelay = (act: BreachAct) => breachOf(play(act, faceEast, (a) => distance(a.breach.player.at, relay) < PLAYER.useRangeMetres / 2, 120 * TICK_HZ).state)
  const hold = { ...IDLE_INPUT, use: true }

  it('r77, R19: holding use at a relay for 30 seconds turns it on, and the door opens when all are on (r75)', () => {
    const there = toRelay(startAct())
    const almost = play(there, () => hold, () => false, HOLDS.relaySeconds * TICK_HZ - 1)
    expect(breachOf(almost.state).breach.relaysOn).toEqual([false])
    const done = play(breachOf(almost.state), () => hold, () => false, 1)
    expect(breachOf(done.state).breach.relaysOn).toEqual([true])
    expect(done.events).toContainEqual({ kind: 'doorOpen' })
  })

  // R115 (2026-12-18) amends R87's running down: "letting go of E to shoot or to back away keeps the
  // progress made, and the hold finishes when the player comes back to it".
  it('R19, R115: letting go of use keeps all the relay\'s progress, and coming back finishes it', () => {
    const there = toRelay(startAct())
    const half = breachOf(play(there, () => hold, () => false, (HOLDS.relaySeconds / 2) * TICK_HZ).state)
    const let_go = breachOf(play(half, () => IDLE_INPUT, () => false, 10 * TICK_HZ).state)
    expect(let_go.breach.holding).toBeNull()
    expect(let_go.breach.relayProgress[0]).toBeCloseTo(HOLDS.relaySeconds / 2, 9)
    const short = play(let_go, () => hold, () => false, (HOLDS.relaySeconds / 2) * TICK_HZ - 1)
    expect(breachOf(short.state).breach.relaysOn).toEqual([false])
    const rest = play(breachOf(short.state), () => hold, () => false, 1)
    expect(breachOf(rest.state).breach.relaysOn).toEqual([true])
  })

  it('r75: the strongpoint stays shut until every relay is on', () => {
    const before = placed(startAct(level, { phase: 'crossing' }), 14, 10)
    const shut = breachOf(play(before, faceEast, () => false, 10 * TICK_HZ).state)
    expect(shut.breach.player.inside).toBeNull()
    expect(shut.breach.phase).toBe('crossing')
  })

  // R90: the way out needs the relays the level names (at most six), not every relay in the park.
  const twoRelays: BreachLevel = {
    ...level,
    relays: [...level.relays, { id: relayId(1), cell: cell(19, 13), view: viewId(1), pen: (level.relays[0] as BreachLevel['relays'][number]).pen, kind: 'exhibit', box: cellCentreWorld(cell(19, 13), level.cellWorldMetres), lamps: [] }],
    doorRelays: [relayId(0)],
  }

  it('R90: the door opens once the relays the way out needs are on, with the others still off', () => {
    const before = placed(startAct(twoRelays, { phase: 'crossing', relaysOn: [true, false] }), 14, 10)
    const inside = breachOf(play(before, faceEast, (a) => a.breach.phase !== 'crossing', 10 * TICK_HZ).state)
    expect(inside.breach.player.inside).toBe(twoRelays.strongpoint)
    const shut = placed(startAct(twoRelays, { phase: 'crossing', relaysOn: [false, true] }), 14, 10)
    expect(breachOf(play(shut, faceEast, () => false, 10 * TICK_HZ).state).breach.player.inside).toBeNull()
  })

  it('R90: the relay that opens the door says so once, as it comes on', () => {
    const there = toRelay(startAct(twoRelays, { phase: 'crossing', relaysOn: [false, false] }))
    const nearly = { ...there, breach: { ...there.breach, relayProgress: [HOLDS.relaySeconds - 0.5, 0] } }
    const { state, events } = play(nearly, () => hold, () => false, 2 * TICK_HZ)
    expect(breachOf(state).breach.relaysOn).toEqual([true, false])
    expect(events.filter((e) => e.kind === 'doorOpen')).toHaveLength(1)
  })

  it('R90: use at the barred door is a locked door; 05 step 4: reaching its step saves nothing', () => {
    const before = placed(startAct(level, { phase: 'crossing' }), 14, 10)
    const walked = play(before, faceEast, () => false, 10 * TICK_HZ)
    const atStep = breachOf(walked.state)
    expect(atStep.breach.player.inside).toBeNull()
    expect(atStep.breach.save.at).toBe('door')
    expect(walked.events.filter((e) => e.kind === 'saved')).toEqual([])
    const tried = step(atStep, { ...IDLE_INPUT, use: true })
    expect(tried.events).toContainEqual({ kind: 'doorBarred' })
    // Held, it sounds once; pressed again, again.
    const held = step(breachOf(tried.state), { ...IDLE_INPUT, use: true })
    expect(held.events).not.toContainEqual({ kind: 'doorBarred' })
    // Away from the step, use is not the door.
    expect(step(placed(startAct(level, { phase: 'crossing' }), 12, 10), { ...IDLE_INPUT, use: true }).events).not.toContainEqual({ kind: 'doorBarred' })
  })

  it('r83, r92: the strongpoint is a station; a park past the contain line chooses, and escape ends it', () => {
    const before = placed(startAct(level, { phase: 'crossing', relaysOn: [true] }), 14, 10)
    const inside = breachOf(play(before, faceEast, (a) => a.breach.phase !== 'crossing', 10 * TICK_HZ).state)
    expect(inside.breach.phase).toBe('atStrongpoint')
    expect(inside.breach.save.at).toBe('door')
    const waiting = step(inside, IDLE_INPUT)
    expect(waiting.state.act).toBe('breach')
    // Round nineteen, step 5 (stranger T: "the night ended while I ran at the stairs, with no helicopter on screen"): the
    // escape boards the helicopter, your input ignored, and ends HELI_BOARD.seconds later.
    const boarding = breachOf(step(inside, { ...IDLE_INPUT, choose: 'escape' }).state)
    expect(boarding.breach.boarding).toBe(boarding.breach.tick)
    const nearly = play(boarding, () => ({ ...IDLE_INPUT, moveZ: -1, fire: true }), () => false, HELI_BOARD.seconds * TICK_HZ - 1)
    expect(breachOf(nearly.state).breach.player.at).toEqual(boarding.breach.player.at)
    expect(nearly.events.filter((e) => e.kind === 'shot')).toEqual([])
    const out = escape(inside, { ...IDLE_INPUT, choose: 'escape' })
    if (out.state.act !== 'ending') throw new Error('did not end')
    expect(out.state.card).toMatchObject({ ending: 'escape', sharePercent: FOUNDER_SHARE.escapePercent, valuationM: park.ipo.valuationM, sold: false })
    expect(out.events).toContainEqual({ kind: 'ended', ending: 'escape' })
    expect(out.events).toContainEqual({ kind: 'actChanged', from: 'breach', to: 'ending' })
  })

  it('R97 (economy, 2026-12-18): choosing contain records its first tick, kept when chosen again', () => {
    const before = placed(startAct(level, { phase: 'crossing', relaysOn: [true] }), 14, 10)
    const inside = breachOf(play(before, faceEast, (a) => a.breach.phase !== 'crossing', 10 * TICK_HZ).state)
    expect(inside.breach.containFrom).toBeUndefined()
    const chose = breachOf(step(inside, { ...IDLE_INPUT, choose: 'contain' }).state)
    expect(chose.breach.phase).toBe('contain')
    expect(chose.breach.containFrom).toBe(chose.breach.tick)
    const again = breachOf(step({ ...chose, breach: { ...chose.breach, phase: 'atStrongpoint', tick: (chose.breach.tick + 300) as never } }, { ...IDLE_INPUT, choose: 'contain' }).state)
    expect(again.breach.containFrom).toBe(chose.breach.tick)
  })

  it('R97: a death on the contain walk, nobody left to take the blow, is the contain failed: once, kept, and the night ends in escape', () => {
    // R116: nobody left means the detail spent before the contain walk.
    const before = placed(startAct(level, { phase: 'crossing', relaysOn: [true], withYou: [] }), 14, 10)
    const inside = breachOf(play(before, faceEast, (a) => a.breach.phase !== 'crossing', 10 * TICK_HZ).state)
    const chose = breachOf(step(inside, { ...IDLE_INPUT, choose: 'contain' }).state)
    expect(chose.breach.withYou).toEqual([])
    // The headline's blow lands on you on the contain walk, hurt already (05 rule 3, Addendum 15).
    animals.queued = [[{ by: 'headline', at: { x: 0, z: 0 }, cause: { kind: 'headline' }, large: true }]]
    const died = step({ ...chose, breach: { ...chose.breach, hurt: { at: chose.breach.tick, by: 'headline' } } }, IDLE_INPUT)
    const back = breachOf(died.state)
    expect(died.events).toContainEqual({ kind: 'containFailed', at: chose.breach.player.at })
    expect(back.breach.containFailed).toBe(back.breach.tick)
    expect(back.breach.containFailed).toBeGreaterThan(chose.breach.tick)
    expect(back.breach.containFrom).toBe(chose.breach.tick)
    // Back in the strongpoint (no save: 05 keeps contain as built), choosing contain again is not open: the night ends in escape.
    expect(back.breach.phase).toBe('atStrongpoint')
    expect(back.breach.player.inside).toBe(level.strongpoint)
    expect(back.breach.lostNights ?? []).toEqual([])
    const out = escape(back, { ...IDLE_INPUT, choose: 'contain' })
    if (out.state.act !== 'ending') throw new Error('did not end')
    expect(out.state.card.ending).toBe('escape')
    expect(out.events.filter((e) => e.kind === 'containFailed')).toEqual([])
  })

  it('R97: choosing escape after contain was chosen (walked back, r92) is the contain failed, said once', () => {
    const before = placed(startAct(level, { phase: 'crossing', relaysOn: [true] }), 14, 10)
    const inside = breachOf(play(before, faceEast, (a) => a.breach.phase !== 'crossing', 10 * TICK_HZ).state)
    const chose = breachOf(step(inside, { ...IDLE_INPUT, choose: 'contain' }).state)
    const back = { ...chose, breach: { ...chose.breach, phase: 'atStrongpoint' as const } }
    const out = escape(back, { ...IDLE_INPUT, choose: 'escape' })
    if (out.state.act !== 'ending') throw new Error('did not end')
    expect(out.state.card.ending).toBe('escape')
    expect(out.events.filter((e) => e.kind === 'containFailed')).toEqual([{ kind: 'containFailed', at: chose.breach.player.at }])
    // Never chosen, an escape is only an escape.
    const plain = step(inside, { ...IDLE_INPUT, choose: 'escape' })
    expect(plain.events.filter((e) => e.kind === 'containFailed')).toEqual([])
  })

  it('R97: a death on the way to the strongpoint is not a failed contain', () => {
    const before = placed(startAct(level, { phase: 'crossing', relaysOn: [true] }), 12, 10)
    animals.queued = [[{ by: 'headline', at: { x: 0, z: 0 }, cause: { kind: 'headline' }, large: true }]]
    const died = step(before, IDLE_INPUT)
    expect(died.events.some((e) => e.kind === 'containFailed')).toBe(false)
    expect(breachOf(died.state).breach.containFailed).toBeUndefined()
  })

  it('r92: any other park escapes as it reaches the strongpoint', () => {
    const noLine: BreachLevel = { ...level, ending: { ...level.ending, containOffered: false } }
    const before = placed(startAct(noLine, { phase: 'crossing', relaysOn: [true] }), 14, 10)
    const { state } = play(before, faceEast, () => false, (10 + HELI_BOARD.seconds) * TICK_HZ)
    if (state.act !== 'ending') throw new Error('did not end')
    expect(state.card.ending).toBe('escape')
  })

  // R153 (2026-12-19): the flare in its pen went with the flares; contain is not offered until the shell is built.
  it('r93: contain is a 10-second hold at the headline gate', () => {
    const gate = cellCentreWorld(level.ending.headlineGate, level.cellWorldMetres)
    const contain = startAct(level, { phase: 'contain', relaysOn: [true] })
    const atGate: BreachAct = { ...contain, breach: { ...contain.breach, player: { ...contain.breach.player, at: gate } } }
    const hold10 = HOLDS.containSeconds * TICK_HZ + 1
    const short = play(atGate, () => hold, () => false, hold10 - 2)
    expect(short.state.act).toBe('breach')
    const { state } = play(atGate, () => hold, () => false, hold10)
    if (state.act !== 'ending') throw new Error('did not end')
    expect(state.card.ending).toBe('contain')
    expect(state.card.sharePercent).toBe(FOUNDER_SHARE.containPercent)
  })

  it('r94: the card counts every death against the share and names each member fate', () => {
    const before = placed(startAct(level, { phase: 'crossing', relaysOn: [true], withYou: [memberId(0)] }), 14, 10)
    // 05 rule 3 (Addendum 15): the first blow hurts you, the second is Okafor's, and he dies.
    const blow = { by: 'headline' as const, at: { x: 0, z: 0 }, cause: { kind: 'headline' as const }, large: true }
    animals.queued = [[blow], [blow]]
    const { state } = play(before, (a) => (a.breach.phase === 'atStrongpoint' ? { ...IDLE_INPUT, choose: 'escape' } : faceEast(a)), () => false, (10 + HELI_BOARD.seconds) * TICK_HZ)
    if (state.act !== 'ending') throw new Error('did not end')
    expect(state.card.hits).toEqual([expect.objectContaining({ takenBy: memberId(0), died: true })])
    expect(state.card.sharePercent).toBe(FOUNDER_SHARE.escapePercent - FOUNDER_SHARE.perDeathPercent)
    expect(state.card.fates.map((f) => f.fate)).toEqual(['died', 'injured', 'survived', 'culled', 'culled', 'culled'])
    expect(state.card.causedShare).toBe(1)
  })
})
