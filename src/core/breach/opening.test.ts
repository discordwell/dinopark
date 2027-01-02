/**
 * R41, R51, R52: the opening scene, beat by beat, played on a real level with scripted inputs.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { CHOMP, OPENING, OPENING_PLAN } from '../data/opening.ts'
import { STRIKE_WARNING } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY, seedOf } from '../ids.ts'
import { distance, forward } from '../geom/vec2.ts'
import { GRAB_AT, mapReadyAt, openingPoint, planPoint, RAPTOR_AT, raptorAt } from './opening.ts'
import { startBreach } from './start.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const level = generateBreachLevel(park, risk, seedOf(1))
const fresh = (): BreachAct => ({ version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) })

function step(act: BreachAct, input: FirstPersonInput): { act: BreachAct; events: readonly GameEvent[] } {
  const next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') throw new Error('the breach ended in the opening')
  return { act: next.state, events: next.events }
}

const yawTo = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

/** Run (or walk) for the door: to the tunnel's mouth, down the tunnel, then hold use at the door. */
function flee(b: BreachState, sprint = true): FirstPersonInput {
  const here = planPoint(level, b.player.at)
  const goal = here.v > OPENING_PLAN.tunnel.lengthMetres - 1 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: OPENING_PLAN.tunnel.lengthMetres }) : level.opening.door
  if (b.opening?.beat === 'door') return { ...IDLE_INPUT, use: true }
  return { ...IDLE_INPUT, yawDelta: yawTo(b.player.at, goal) - b.player.yaw, moveZ: 1, sprint }
}

/** Stand still for `hesitate` seconds after the grab, then run; play until the door is shut or you die. Also the raptor's last distance from the doorway. */
function playTunnel(hesitate: number, sprint = true, twitch = false): BreachAct & { readonly lastGap: number; readonly events: readonly GameEvent[] } {
  let act = fresh()
  let lastGap = Infinity
  const events: GameEvent[] = []
  for (let i = 0; i < 30 * TICK_HZ; i++) {
    const o = act.breach.opening
    if (o === null || o.beat === 'outside' || o.deaths > 0) break
    if (o.raptor) lastGap = distance(o.raptor.at, openingPoint(level, { u: 0, v: 0 }))
    // `twitch`: a step at the grab, then still (round ten: the raptor stands off until you first move).
    const still = o.sinceCut < GRAB_AT + hesitate && !(twitch && o.sinceCut < GRAB_AT + 0.2)
    const s = step(act, still ? IDLE_INPUT : flee(act.breach, sprint))
    act = s.act
    events.push(...s.events)
  }
  return { ...act, lastGap, events }
}

/**
 * Run for the door after `hesitate` seconds, then at the door let go of everything for `wait` seconds
 * before holding use. Seconds from reaching the door to the catch (null: not caught), and the raptor's
 * distance from the doorway each whole second at the door.
 */
function playDoor(hesitate: number, wait: number, look = false): { act: BreachAct; caughtAfter: number | null; gaps: number[]; seenFor: number } {
  let act = fresh()
  let doorAt: number | null = null
  const gaps: number[] = []
  // `look`: waiting at the door, you turn to face the raptor; the seconds it has stood in a 90 degree view since.
  let seenFor = 0
  for (let i = 0; i < 40 * TICK_HZ; i++) {
    const o = act.breach.opening
    if (o === null || o.beat === 'outside') break
    if (o.deaths > 0) return { act, caughtAfter: doorAt === null ? null : i / TICK_HZ - doorAt, gaps, seenFor }
    if (o.beat === 'door' && doorAt === null) doorAt = i / TICK_HZ
    const at = doorAt === null ? null : i / TICK_HZ - doorAt
    if (at !== null && i % TICK_HZ === 0 && o.raptor) gaps.push(distance(o.raptor.at, openingPoint(level, { u: 0, v: 0 })))
    const p = act.breach.player
    if (o.raptor && Math.abs(Math.atan2(Math.sin(yawTo(p.at, o.raptor.at) - p.yaw), Math.cos(yawTo(p.at, o.raptor.at) - p.yaw))) < Math.PI / 4) seenFor += 1 / TICK_HZ
    else seenFor = 0
    const turn = look && at !== null && o.raptor ? { yawDelta: yawTo(p.at, o.raptor.at) - p.yaw } : {}
    const input = o.sinceCut < GRAB_AT + hesitate ? IDLE_INPUT : at === null ? flee(act.breach) : at < wait ? { ...IDLE_INPUT, ...turn } : { ...IDLE_INPUT, use: true }
    act = step(act, input).act
  }
  return { act, caughtAfter: null, gaps, seenFor }
}

describe('R51 dome: the claw', () => {
  test('comes about a second after the cut and takes the member who was in the room', () => {
    let act = fresh()
    expect(act.breach.phase).toBe('bunker')
    expect(act.breach.opening?.beat).toBe('dome')
    expect(act.breach.withYou).toEqual([])
    const seen: { t: number; claw: boolean; held: boolean }[] = []
    for (let i = 0; i < 2 * TICK_HZ; i++) {
      act = step(act, IDLE_INPUT).act
      const o = act.breach.opening
      seen.push({ t: o?.sinceCut ?? 0, claw: o?.claw != null, held: o?.taken?.held ?? false })
    }
    const first = seen.find((s) => s.claw)
    expect(first?.t).toBeCloseTo(OPENING.clawSeconds, 1)
    expect(seen.find((s) => s.held)?.t).toBeCloseTo(GRAB_AT, 1)
    expect(act.breach.opening?.taken?.member).toBe(level.detail.inRoom)
    expect(level.detail.culled[0]).toBe(level.detail.inRoom)
  })

  test('you can look from the cut but move only from the grab', () => {
    let act = fresh()
    const start = act.breach.player.at
    while ((act.breach.opening?.sinceCut ?? 0) < GRAB_AT - 0.1) act = step(act, { ...IDLE_INPUT, moveZ: 1, yawDelta: 0.01 }).act
    expect(act.breach.player.at).toEqual(start)
    expect(act.breach.player.yaw).not.toBe(startBreach(park, risk, level).player.yaw)
    for (let i = 0; i < 6; i++) act = step(act, { ...IDLE_INPUT, moveZ: 1 }).act
    expect(distance(act.breach.player.at, start)).toBeGreaterThan(0)
  })

  test('staying is death; it restarts the opening at the grab, costs no member and is not on the card', () => {
    let act = fresh()
    let events: GameEvent[] = []
    // Crouched where you stand: a key (the feel lane: one who presses none is never caught).
    while ((act.breach.opening?.deaths ?? 0) === 0 && (act.breach.opening?.sinceCut ?? 99) < 20) {
      const s = step(act, { ...IDLE_INPUT, crouch: true })
      act = s.act
      events = [...events, ...s.events]
    }
    const o = act.breach.opening
    expect(o?.deaths).toBe(1)
    expect(o?.sinceCut).toBeCloseTo(GRAB_AT, 5)
    expect(o?.taken?.held).toBe(true)
    expect(o?.raptor).toBeNull()
    expect(act.breach.player.at).toEqual(startBreach(park, risk, level).player.at)
    expect(act.breach.hits).toEqual([])
    expect(act.breach.reloads).toBe(0)
    expect(act.breach.dead).toEqual([])
    expect(events.some((e) => e.kind === 'hit' || e.kind === 'reloaded')).toBe(false)
  })
})

describe('R51 tunnel and door: the raptor', () => {
  test('a player who runs at once reaches the door and shuts it', () => {
    const act = playTunnel(0)
    expect(act.breach.opening?.deaths).toBe(0)
    expect(act.breach.opening?.beat).toBe('outside')
    expect(act.breach.opening?.doorShut).toBe(1)
  })

  test('R64: running at once, the door shuts with the raptor well behind', () => {
    const act = playTunnel(0)
    expect(act.breach.opening?.beat).toBe('outside')
    expect(act.lastGap).toBeGreaterThan(15)
  })

  test('R64: hesitating three seconds still makes the door, with the raptor close behind in the tunnel; a second more does not', () => {
    const late = playTunnel(3)
    expect(late.breach.opening?.beat).toBe('outside')
    expect(late.breach.opening?.deaths).toBe(0)
    // Round ten: at your heels it was under 5 m; the door's grace slows it, so it is in the tunnel's first third.
    expect(late.lastGap).toBeLessThan(OPENING_PLAN.tunnel.lengthMetres / 3)
    // Round ten (OPENING.stillSeconds): standing stock still, it stands off until you move. Round sixteen (R139, the
    // owner's, and the coordinator's (c): six catches "with nothing ever seen"): a second more and it is at your back,
    // but what you have not seen does not catch you; you make the door with it at your heels.
    const later = playTunnel(4, true, true)
    expect(later.breach.opening?.deaths).toBe(0)
    expect(later.breach.opening?.beat).toBe('outside')
  })

  // Round eight, the two strangers of 2026-12-18: both let go of W at the door to hold E and woke at the
  // EXIT sign with no word why (the raptor reached them while the door shut). Holding use at the door now
  // shuts it on the raptor: the player who hesitated 3.5 s and reached the door was caught there before.
  test('holding use at the door is never caught there: what reaches the door meets it', () => {
    const atDoor = playTunnel(3.5)
    expect(atDoor.breach.opening?.deaths).toBe(0)
    expect(atDoor.breach.opening?.beat).toBe('outside')
    // Round ten: it reached the door as it shut; the door's grace now keeps it a few metres down the tunnel.
    expect(atDoor.lastGap).toBeLessThan(OPENING.raptorSpeed * OPENING.doorShutSeconds)
  })

  // Round ten (2026-12-18, strangers D, E and F): letting go of the keys at the door's prompt and pressing
  // E two seconds later had you caught, back at the EXIT sign with nothing seen. From reaching the door
  // the raptor needs OPENING.doorGraceSeconds to reach its doorway, coming on down the tunnel behind you.
  test('at the door, a player who reads the prompt for two seconds and then holds E shuts it', () => {
    for (const hesitate of [0, 3, 3.5]) {
      const { act, caughtAfter } = playDoor(hesitate, 2)
      expect(caughtAfter).toBeNull()
      expect(act.breach.opening?.beat).toBe('outside')
    }
  })

  // Round sixteen (R139 as the owner's; the coordinator's (c)): at the door with your back to the tunnel it is never seen,
  // so it never catches you; turned to face it, it catches you once it has stood a second in your view, and no sooner
  // than the grace.
  test('at the door, one who never presses E is caught by the raptor only once it has stood a second in view, no sooner than the grace', () => {
    const away = playDoor(3, Infinity)
    expect(away.caughtAfter).toBeNull()
    const { caughtAfter, gaps, seenFor } = playDoor(3, Infinity, true)
    if (caughtAfter === null) throw new Error('never caught')
    expect(caughtAfter).toBeGreaterThanOrEqual(OPENING.doorGraceSeconds - 0.05)
    expect(seenFor).toBeGreaterThanOrEqual(STRIKE_WARNING.framedSeconds - 1e-9)
    // It came on all the while: nearer the doorway each second, never standing.
    for (let k = 1; k < gaps.length; k++) expect(gaps[k]!).toBeLessThan(gaps[k - 1]!)
  })

  // Round twenty-two (sound's 17:12Z; stranger W, sprawling f266-f268: caught facing the tunnel's wall after a second of
  // "coming" with nothing to see): the raptor stands in your frame only where it is drawn, the plan's walls whole.
  test('a raptor in the dome behind the tunnel\'s wall is not in your frame; the same raptor in the tunnel ahead is', () => {
    const framedAt = (you: { u: number; v: number }, it: { u: number; v: number }): number | undefined => {
      const act = fresh()
      const o = act.breach.opening!
      const at = openingPoint(level, you)
      const raptorAt = openingPoint(level, it)
      const breach: BreachState = {
        ...act.breach,
        player: { ...act.breach.player, at, yaw: yawTo(at, raptorAt) },
        opening: { ...o, beat: 'tunnel', sinceCut: RAPTOR_AT + 1, movedAt: GRAB_AT, keyAt: GRAB_AT, raptor: { kind: 'velociraptor', at: raptorAt, facing: 0, clip: 'run', clipSeconds: 0 } },
      }
      return step({ ...act, breach }, IDLE_INPUT).act.breach.opening?.raptorFramed
    }
    // Near the tunnel's right wall at its mouth, looking through that wall at the dome beyond it.
    expect(framedAt({ u: 1, v: 20 }, { u: 6, v: 27 })).toBeUndefined()
    // In the tunnel's air, ahead and in the dome through the mouth, it is framed.
    expect(framedAt({ u: 0, v: 10 }, { u: 0, v: 16 })).toBeGreaterThan(0)
    expect(framedAt({ u: 0, v: 18 }, { u: 0, v: 30 })).toBeGreaterThan(0)
  })

  test('R64: walking the tunnel never makes the door', () => {
    expect(playTunnel(0, false).breach.opening?.deaths).toBe(1)
  })

  test('R64: at the door you step out through the doorway, and shut it from outside', () => {
    let act = fresh()
    while (act.breach.opening?.beat !== 'door') act = step(act, act.breach.opening!.sinceCut < GRAB_AT ? IDLE_INPUT : flee(act.breach)).act
    expect(planPoint(level, act.breach.player.at).v).toBeCloseTo(OPENING_PLAN.outside.v, 5)
    // Pushing on does not walk you away from the door, nor back in.
    const pushed = step(step(act, { ...IDLE_INPUT, moveZ: 1 }).act, { ...IDLE_INPUT, moveZ: -1 }).act
    expect(pushed.breach.player.at).toEqual(act.breach.player.at)
    expect(pushed.breach.opening?.beat).toBe('door')
  })

  test('the rules say each moment of the opening, in order, for sound', () => {
    const act = playTunnel(0)
    let after: BreachAct = act
    const events = [...act.events]
    for (let i = 0; i < (OPENING.viewTurnSeconds + 1) * TICK_HZ; i++) {
      const s = step(after, IDLE_INPUT)
      after = s.act
      events.push(...s.events)
    }
    // R89: the pair's large one looks at you after the bite.
    const moments = ['clawTear', 'grab', 'raptorDrop', 'doorSlam', 'chomp', 'pairLooks']
    expect(events.filter((e) => moments.includes(e.kind)).map((e) => e.kind)).toEqual(moments)
  })

  test('the raptor is faster than a walk and slower than a sprint', () => {
    expect(OPENING.raptorSpeed).toBeGreaterThan(3)
    expect(OPENING.raptorSpeed).toBeLessThan(6)
  })

  test('the door is shut only by holding use at it', () => {
    let act = fresh()
    while (act.breach.opening?.beat !== 'door') act = step(act, act.breach.opening!.sinceCut < GRAB_AT ? IDLE_INPUT : flee(act.breach)).act
    const at = act.breach.opening.doorShut
    const idle = step(act, IDLE_INPUT).act
    expect(idle.breach.opening?.doorShut).toBe(at)
    const held = step(idle, { ...IDLE_INPUT, use: true }).act
    expect(held.breach.opening?.doorShut).toBeCloseTo(at + 1 / (OPENING.doorShutSeconds * TICK_HZ), 6)
  })
})

describe('Round ten, stranger G: a calm first second in the dark before anything can catch you', () => {
  // Stranger G (notes/play/first-half-g, 068 to 070): "caught before I touched a key".
  /** Stands still from the cut, pressing (and letting go of) a key that does not move you at `keyAt` seconds, if any. */
  const standStill = (keyAt: number | null, seconds: number): { caughtAt: number | null; nearest: number } => {
    let act = fresh()
    let caughtAt: number | null = null
    let nearest = Infinity
    for (let i = 0; i < seconds * TICK_HZ && caughtAt === null; i++) {
      const before = act.breach.opening!
      const pressed = keyAt !== null && Math.abs(before.sinceCut - keyAt) < 0.5 / TICK_HZ
      act = step(act, pressed ? { ...IDLE_INPUT, crouch: true } : IDLE_INPUT).act
      const o = act.breach.opening!
      if (o.deaths > 0) caughtAt = before.sinceCut
      else if (o.raptor) nearest = Math.min(nearest, distance(o.raptor.at, act.breach.player.at))
    }
    return { caughtAt, nearest }
  }
  test('pressing a key at the grab and standing still, it drops, comes to OPENING.stillHoldMetres and stands; it catches you no sooner than OPENING.stillSeconds', () => {
    const { caughtAt, nearest } = standStill(GRAB_AT, 30)
    expect(caughtAt).toBeGreaterThanOrEqual(GRAB_AT + OPENING.stillSeconds - 0.05)
    expect(caughtAt).toBeLessThan(GRAB_AT + OPENING.stillSeconds + 1)
    expect(nearest).toBeLessThan(OPENING.raptorReachMetres + 0.2)
  })
  // The feel lane, round one: strangers local-3 and local-4, at a real frame rate, were both sent back ("CAUGHT. BACK
  // AT THE EXIT SIGN") "before I had pressed a key", two seconds after the first click: the grace counted from the grab.
  test('one who clicks in and reads for twenty seconds without a key is not caught; the grace counts from the first key', () => {
    const reader = standStill(null, 20)
    expect(reader.caughtAt).toBeNull()
    expect(reader.nearest).toBeGreaterThanOrEqual(OPENING.stillHoldMetres - 0.01)
    const late = standStill(20, 30)
    expect(late.caughtAt).toBeGreaterThanOrEqual(20 + OPENING.stillSeconds - 0.05)
    expect(late.caughtAt).toBeLessThan(20 + OPENING.stillSeconds + 1)
  })
  // Round twenty-one (actors' 17:25Z ask; stranger W on sprawling turned the view for 17 s pressing no key, and the
  // raptor stood at their face, never biting, for as long as they looked): a look holds it a while, not for ever.
  test('one who only looks round is held OPENING.lookHoldSeconds after the drop, then caught; one who touches nothing is not', () => {
    let act = fresh()
    let caughtAt: number | null = null
    for (let i = 0; i < 40 * TICK_HZ && caughtAt === null; i++) {
      const before = act.breach.opening!
      act = step(act, { ...IDLE_INPUT, yawDelta: 0.01 }).act
      if (act.breach.opening!.deaths > 0) caughtAt = before.sinceCut
    }
    expect(caughtAt).not.toBeNull()
    expect(caughtAt).toBeGreaterThanOrEqual(raptorAt(0) + OPENING.lookHoldSeconds - 0.05)
    expect(caughtAt).toBeLessThan(raptorAt(0) + OPENING.lookHoldSeconds + 3)
    expect(standStill(null, 40).caughtAt).toBeNull()
  })
  test('a turn of the head is not a move; one who stood four seconds then runs has it at their heels and makes the door', () => {
    let act = fresh()
    for (let i = 0; i < 5 * TICK_HZ; i++) act = step(act, { ...IDLE_INPUT, yawDelta: 0.01 }).act
    expect(act.breach.opening?.deaths).toBe(0)
    expect(act.breach.opening?.raptor).not.toBeNull()
    const late = playTunnel(4)
    expect(late.breach.opening?.deaths).toBe(0)
    expect(late.breach.opening?.beat).toBe('outside')
  })
})

describe('R51 outside and map', () => {
  const outside: BreachAct = playTunnel(0)

  test('the door opens onto the cell outside the command center, facing away from it', () => {
    const here = cellOfWorld(outside.breach.player.at, level.cellWorldMetres)
    expect(here).toBe(level.door)
    const f = forward(level.opening.outward)
    const out = { x: cellX(level.door) - cellX(level.bunker), z: cellY(level.door) - cellY(level.bunker) }
    expect(f.x * out.x + f.z * out.z).toBeGreaterThan(0.99)
  })

  test('the bite lands 13 m beyond where you stand outside, straight out from the door, in the cell outside it', () => {
    const bite = openingPoint(level, OPENING_PLAN.bite)
    expect(level.opening.pairCell).toBe(level.door)
    expect(cellOfWorld(bite, level.cellWorldMetres)).toBe(level.door)
    const you = openingPoint(level, OPENING_PLAN.outside)
    const f = forward(level.opening.outward)
    const d = { x: bite.x - you.x, z: bite.z - you.z }
    expect(d.x * f.x + d.z * f.z).toBeCloseTo(13, 5)
    expect(Math.abs(d.x * f.z - d.z * f.x)).toBeLessThan(1e-9)
  })

  test('the map lies 3.5 m ahead of you along the view the game turned you to', () => {
    const you = openingPoint(level, OPENING_PLAN.outside)
    const map = openingPoint(level, OPENING_PLAN.map)
    const f = forward(level.opening.outward)
    expect((map.x - you.x) * f.x + (map.z - you.z) * f.z).toBeCloseTo(3.5, 5)
  })

  test('the game turns the view to the pair over about four seconds; you cannot move or look', () => {
    let act = outside
    const at = act.breach.player.at
    const ticks = Math.round(OPENING.viewTurnSeconds * TICK_HZ)
    for (let i = 0; i < ticks - 1; i++) act = step(act, { ...IDLE_INPUT, moveZ: 1, moveX: 1, yawDelta: 0.3, sprint: true }).act
    expect(act.breach.player.at).toEqual(at)
    expect(act.breach.opening?.beat).toBe('outside')
    expect(act.breach.opening?.view?.share).toBeGreaterThan(0.95)
    act = step(act, IDLE_INPUT).act
    expect(act.breach.opening?.beat).toBe('map')
    const bite = openingPoint(level, OPENING_PLAN.bite)
    const face = forward(act.breach.player.yaw)
    const to = { x: bite.x - at.x, z: bite.z - at.z }
    expect((face.x * to.x + face.z * to.z) / Math.hypot(to.x, to.z)).toBeGreaterThan(0.999)
    // The large one has taken the small one by now.
    expect(act.breach.opening?.pair?.small.clip).toBe('death')
    expect(act.breach.opening?.pair?.large.at).toEqual(bite)
  })

  test('R89: after the bite the large one lifts its head, looks at you for a long second, and goes back to eating', () => {
    let act = outside
    const seen: { t: number; clip: string; facesYou: boolean }[] = []
    const looks: GameEvent[] = []
    for (let i = 0; i < 7 * TICK_HZ; i++) {
      const s = step(act, IDLE_INPUT)
      act = s.act
      looks.push(...s.events.filter((e) => e.kind === 'pairLooks'))
      const large = act.breach.opening?.pair?.large
      if (!large) continue
      const you = act.breach.player.at
      seen.push({ t: (i + 1) / TICK_HZ, clip: large.clip, facesYou: Math.abs(Math.atan2(Math.sin(large.facing - yawTo(large.at, you)), Math.cos(large.facing - yawTo(large.at, you)))) < 0.01 })
    }
    expect(looks).toEqual([{ kind: 'pairLooks', at: openingPoint(level, OPENING_PLAN.bite), toward: outside.breach.player.at, seconds: CHOMP.lookSeconds }])
    const lookFrom = CHOMP.biteSeconds + CHOMP.lookAfterSeconds
    const during = seen.filter((x) => x.t > lookFrom + 0.05 && x.t < lookFrom + CHOMP.lookSeconds - 0.05)
    expect(during.length).toBeGreaterThan(0)
    expect(during.every((x) => x.clip === 'idle' && x.facesYou)).toBe(true)
    // By the time the game gives your view back, facing it: it looks before you can have turned away.
    expect(lookFrom).toBeLessThanOrEqual(OPENING.viewTurnSeconds)
    expect(CHOMP.lookSeconds).toBeGreaterThanOrEqual(1)
    const after = seen.filter((x) => x.t > lookFrom + CHOMP.lookSeconds + 0.05)
    expect(after.length).toBeGreaterThan(0)
    expect(after.every((x) => x.clip === 'eat')).toBe(true)
  })

  // R151 (2026-12-19): the rifle cannot be left at the door: no E; the opening ends by itself once the scene has played.
  test('once the bite and the look have played the opening ends with no key; the breach proper starts with the roll call and the door save', () => {
    let act = outside
    const events: GameEvent[] = []
    for (let i = 0; i < 20 * TICK_HZ && act.breach.opening !== null; i++) {
      const s = step(act, IDLE_INPUT)
      events.push(...s.events)
      act = s.act
    }
    expect(act.breach.opening).toBeNull()
    expect(act.breach.phase).toBe('crossing')
    expect(act.breach.armed).toBe(true)
    expect(events.some((e) => e.kind === 'rollCall')).toBe(true)
    expect(act.breach.save.at).toBe('door')
    expect(act.breach.save.snapshot.player.at).toEqual(act.breach.player.at)
  })

  // Stranger F (round ten, both parks, breach-f 015 to 016): "just after taking the map, the view pointed
  // at the sky". Looking down at the map at your feet, the take snapped your look level.
  test('the map is taken with the look you have: looking down at it, you still look down after', () => {
    let act = outside
    while (act.breach.opening?.beat !== 'map') act = step(act, IDLE_INPUT).act
    for (let i = 0; i < 10; i++) act = step(act, { ...IDLE_INPUT, pitchDelta: -0.06 }).act
    const down = act.breach.player.pitch
    expect(down).toBeLessThan(-0.5)
    for (let i = 0; i < 20 * TICK_HZ && act.breach.opening !== null; i++) act = step(act, IDLE_INPUT).act
    expect(act.breach.opening).toBeNull()
    expect(act.breach.player.pitch).toBeCloseTo(down, 6)
    expect(step(act, IDLE_INPUT).act.breach.player.pitch).toBeCloseTo(down, 6)
  })
})

describe("R100: the truce's first scene cannot be skipped", () => {
  // The fifth stranger (2026-12-18): "Holding E from the tunnel through the door picks up the map at once,
  // so I never saw the bite outside or the animal looking at me: the truce's first scene was a map."
  test('E held from the door through the scene takes nothing early: the opening ends once the bite and the look have played (R151: by itself)', () => {
    let act = fresh()
    for (let i = 0; i < 30 * TICK_HZ && act.breach.opening?.beat !== 'outside'; i++) act = step(act, flee(act.breach)).act
    expect(act.breach.opening?.beat).toBe('outside')
    const held = { ...IDLE_INPUT, use: true }
    let endedAt: number | null = null
    for (let i = 0; i < 12 * TICK_HZ && act.breach.opening !== null; i++) {
      const o = act.breach.opening
      const scene = o.beat === 'outside' ? o.beatSeconds : OPENING.viewTurnSeconds + o.beatSeconds
      const s = step(act, held)
      if (s.act.breach.opening === null) endedAt = scene
      act = s.act
    }
    expect(endedAt).not.toBeNull()
    expect(endedAt!).toBeGreaterThanOrEqual(mapReadyAt() - 1 / TICK_HZ - 1e-9)
  })

  test('a press before the look is over does nothing; the opening ends once, when the look has played', () => {
    let act = playTunnel(0) as BreachAct
    const seen: number[] = []
    for (let i = 0; i < 12 * TICK_HZ && act.breach.opening !== null; i++) {
      const o = act.breach.opening
      const scene = o.beat === 'outside' ? o.beatSeconds : OPENING.viewTurnSeconds + o.beatSeconds
      const s = step(act, { ...IDLE_INPUT, use: o.beat === 'map' })
      if (s.act.breach.opening === null) seen.push(scene)
      act = s.act
    }
    expect(seen).toHaveLength(1)
    expect(seen[0]).toBeGreaterThanOrEqual(mapReadyAt() - 1 / TICK_HZ - 1e-9)
    expect(mapReadyAt()).toBeCloseTo(CHOMP.biteSeconds + CHOMP.lookAfterSeconds + CHOMP.lookSeconds)
  })
})

describe('R71: the dome is a room, and a second try is easier than the first', () => {
  test('walking straight on from the cut, the console stops you short of the front wall', () => {
    let act = fresh()
    for (let i = 0; i < 3 * TICK_HZ; i++) act = step(act, { ...IDLE_INPUT, moveZ: 1, sprint: true }).act
    const here = planPoint(level, act.breach.player.at)
    expect(here.v).toBeLessThan(OPENING_PLAN.console.v - OPENING_PLAN.console.halfDepth)
    expect(here.v).toBeGreaterThan(OPENING_PLAN.spawn.v)
  })

  /** Stand still, crouched (a key: the feel lane's grace counts from it), until caught `catches` times; the opening as it restarts after the last. */
  function caught(catches: number): BreachAct {
    let act = fresh()
    for (let i = 0; (act.breach.opening?.deaths ?? 0) < catches; i++) {
      if (i > 60 * TICK_HZ * catches) throw new Error('never caught')
      // R139: what catches you is seen first; so this player turns to face it once it is in.
      const { raptor } = act.breach.opening!
      const p = act.breach.player
      act = step(act, { ...IDLE_INPUT, crouch: true, ...(raptor ? { yawDelta: yawTo(p.at, raptor.at) - p.yaw } : {}) }).act
    }
    return act
  }

  test('after a catch you stand where you stood, turned to face the tunnel', () => {
    const again = caught(1)
    const f = forward(again.breach.player.yaw)
    const out = forward(level.opening.outward)
    expect(f.x * out.x + f.z * out.z).toBeGreaterThan(0.999)
    expect(again.breach.player.at).toEqual(fresh().breach.player.at)
  })

  // The coordinator, 2026-12-19 09:16Z: each try after a catch is kinder, from the first (R71 had the second try the same).
  test('the raptor drops later on each try after a catch, from the first', () => {
    const dropAt = (act: BreachAct): number => {
      let a = act
      while (a.breach.opening?.raptor == null) a = step(a, IDLE_INPUT).act
      return a.breach.opening!.sinceCut
    }
    expect(dropAt(caught(0))).toBeCloseTo(RAPTOR_AT, 1)
    expect(dropAt(caught(1))).toBeCloseTo(RAPTOR_AT + OPENING.dropLaterPerCatchSeconds, 1)
  })

  // Round eighteen (the coordinator: "four catches of the same scene before the fifth try lets them out is too many: two
  // at most"): after OPENING.catchesMost catches the raptor waits for you at the door, and you shut the door on it.
  test('after the second catch the raptor drops only once you reach the door, and never catches you', () => {
    expect(OPENING.catchesMost).toBe(2)
    let act = caught(OPENING.catchesMost)
    for (let i = 0; i < 30 * TICK_HZ; i++) {
      // Standing in the dome facing the tunnel, the longest any try waited before: nothing drops.
      act = step(act, { ...IDLE_INPUT, crouch: true }).act
      expect(act.breach.opening?.raptor ?? null).toBeNull()
    }
    // Walk to the door, then stand there without E, turned round to face what comes: it comes, and does not catch.
    let dropped = false
    for (let i = 0; i < 60 * TICK_HZ && act.breach.opening?.beat !== 'outside'; i++) {
      const o = act.breach.opening!
      const p = act.breach.player
      const atDoor = o.doorAt !== undefined
      const input = atDoor ? { ...IDLE_INPUT, ...(o.raptor ? { yawDelta: yawTo(p.at, o.raptor.at) - p.yaw } : {}), use: i % (20 * TICK_HZ) > 15 * TICK_HZ } : { ...IDLE_INPUT, moveZ: 1, sprint: true }
      act = step(act, input).act
      if (act.breach.opening?.raptor) dropped = true
      expect(act.breach.opening?.deaths).toBe(OPENING.catchesMost)
    }
    expect(dropped).toBe(true)
    expect(act.breach.opening?.beat).toBe('outside')
  })
})
