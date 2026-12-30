/**
 * R335: after the last all-clear the opening's animal has the walk to the town's gate, on every park; the gate opens before his eyes, his last steps are his own, and
 * the dark holds a while after the leaves shut. "Nothing chased me through the gate, my hands were taken away for the last steps, and the bright card came a second after the slam."
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachEvent, type FirstPersonInput, type HeadlineState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { BIG_ONE_NIGHT as N } from '../../data/animals.ts'
import { GATE_LEAVE } from '../../data/mapNight.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { wayDown } from '../../ground/ways.ts'
import { collidersIn } from '../../geom/colliders.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { fitsAt, groundAt, worldOf } from '../../ground/world.ts'
import { atTheLastRoom } from '../../testing/lastRoom.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../testing/referenceParks.ts'
import { breachView } from '../../view/firstPersonView.ts'
import { gateFrame } from '../gateWay.ts'
import { wayOut } from '../power.ts'
import { bigOneWalks } from './bigOneNight.ts'
import { bigComesTo, bigGoes, bigHasGone, bigPasses } from './bigWay.ts'

const last = new Map<ReferenceParkName, BreachAct>()
/** The night with the last all-clear given and he still below, its hunters out of it, `seconds` on. */
function sounded(name: ReferenceParkName, seconds = 60): BreachAct {
  let act = last.get(name)
  if (act === undefined) {
    act = atTheLastRoom(oneNight(name))
    act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
    for (let i = 0; i < 40 * TICK_HZ && act.breach.mapNight!.gateUnlocked === undefined; i++) act = stepNight(act, { ...IDLE_INPUT, use: true }).act
    expect(act.breach.mapNight!.gateUnlocked, 'the bolts are drawn').toBeDefined()
    for (let i = 0; i < seconds * TICK_HZ; i++) act = stepNight(act).act
    last.set(name, act)
  }
  return act
}
/** He comes up by the room's door farthest from the town, or `metres` before the town's gate on his way out. */
function up(act: BreachAct, metres?: number): BreachAct {
  const { level } = act, out = wayOut(level), spot = (p: Vec2) => ({ ...p, y: groundAt(level, p) })
  const room = level.rooms!.reduce((a, b) => (distance(b.room.at, act.breach.player.at) < distance(a.room.at, act.breach.player.at) ? b : a))
  const from = room.ways.map((w) => wayDown(level, spot(w.door.before), spot(out))).filter((w) => w !== null).sort((a, b) => a.at(-1)!.metres - b.at(-1)!.metres).at(-1)!
  const long = from.at(-1)!.metres
  const at = metres === undefined ? from[0]!.at : from.findLast((w) => long - w.metres >= metres)!.at
  return { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: at.x, z: at.z }, feet: at.y, underground: null, inside: null, stance: 'walk' } } }
}

describe.each(REFERENCE_PARK_NAMES)('the last walk on %s', (name) => {
  it('it calls as he comes up, comes to meet him between there and the gate, heard for most of it, and treads nowhere on the spot', () => {
    let act = up(sounded(name))
    const { level } = act, you = act.breach.player.at, out = wayOut(level)
    const events: BreachEvent[] = []
    let [heard, nearest, between, still] = [0, Infinity, 0, 0]
    let was = act.breach.headline.at
    // On the last of the three he comes up at the far end of the park.
    const seconds = name === 'exposed' ? 110 : 75
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      const r = stepNight(act, { ...IDLE_INPUT, crouch: i === 0 })
      act = r.act
      events.push(...(r.events as BreachEvent[]))
      const h = act.breach.headline, gap = distance(h.at, you), walks = bigOneWalks(h, act.breach.tick)
      if (gap <= N.stepsHeardMetres) heard++
      if (distance(h.at, out) < distance(you, out) && gap <= 100) between++
      nearest = Math.min(nearest, gap)
      if (i % TICK_HZ === 0) { if (walks && distance(was, h.at) < 0.2) still++; was = h.at }
    }
    expect(events.filter((e) => e.kind === 'bigOneCalls').length).toBeGreaterThan(0)
    expect(nearest).toBeLessThan(35)
    expect(heard / TICK_HZ).toBeGreaterThan(seconds * 0.35)
    expect(between / TICK_HZ).toBeGreaterThan(seconds * 0.33)
    expect(still).toBeLessThanOrEqual(2)
  }, 120_000)

  it('the gate stands shut until he comes to it, opens before him, he is out past its line and nowhere before, and it is over once he goes on', () => {
    let act = up(sounded(name), 50)
    const { level } = act, gate = level.way!.town.gate
    // It has had its bite and is gone: the gate alone.
    act = { ...act, breach: { ...act.breach, headline: { ...act.breach.headline, phase: 'away' } } }
    expect(stepNight(act).act.breach.mapNight!.gateOpens).toBeUndefined()
    const before = level.way!.town.at
    act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: before, feet: groundAt(level, before), yaw: gate.yaw + Math.PI } } }
    for (let i = 0; i < 8 * TICK_HZ; i++) act = stepNight(act).act
    expect(act.breach.mapNight!.gateOpens).toBeDefined()
    // Stood before it, open, he is not out yet.
    expect(act.breach.leaving).toBeUndefined()
    const forward: FirstPersonInput = { ...IDLE_INPUT, moveZ: 1 }
    let [shut, ended] = [null as number | null, null as number | null]
    const outs: number[] = []
    for (let i = 0; i < 40 * TICK_HZ && ended === null; i++) {
      // Through, and there he turns round, stands, and walks back at the gate; and long after it has shut he turns again, and goes on along the road.
      const t = act.breach.leaving === undefined ? -1 : (act.breach.tick - act.breach.leaving.since) / TICK_HZ
      if (t >= 20 && t < 20.02) {
        // "He went out by accident", and the black came while he looked about (playtest far-3): it waits for him, and his look and his steps are his.
        expect(breachView(act, []).way!.leaving!.fade).toBe(0)
        expect(Math.abs(Math.atan2(Math.sin(act.breach.player.yaw - gate.yaw), Math.cos(act.breach.player.yaw - gate.yaw)))).toBeLessThan(0.3)
        expect(Math.max(...outs.slice(-60))).toBeLessThanOrEqual(-GATE_LEAVE.free.step + 1e-6)
      }
      const turns = (t >= 2 && t < 3) || (t >= 20 && t < 21)
      const r = advanceBreach(act, turns ? { ...IDLE_INPUT, yawDelta: Math.PI / TICK_HZ } : t >= 3 && t < 5 ? IDLE_INPUT : forward)
      if (!r.ok) throw new Error('refused')
      if (r.events.some((e) => e.kind === 'gateSlams')) shut = i
      if (r.state.act !== 'breach') { ended = i; break }
      act = r.state
      if (act.breach.leaving !== undefined) outs.push(gateFrame(level.way!, act.breach.player.at).out)
    }
    expect(shut).not.toBeNull()
    expect(ended, 'he goes on, and it is over').not.toBeNull()
    expect((ended! - shut!) / TICK_HZ).toBeGreaterThan(17)
    expect(Math.min(...outs)).toBeLessThan(-GATE_LEAVE.free.away)
    // Nothing of a town or a card before the dark is over: its lamps go with the slam and come back late, and the picture is black before the card.
    expect(breachView(act, []).way!.leaving!.fade).toBeGreaterThan(0.8)
    expect(breachView(act, []).moments.map((m) => m.cue.sound).filter((s) => /^(animal|pack)\./.test(s))).toEqual([])
  }, 120_000)
})

it('driven off or having bitten it goes well off, and stands there', () => {
  let act = up(sounded('compact'))
  const you = act.breach.player.at, beside = { x: you.x + 2, z: you.z }
  act = { ...act, breach: { ...act.breach, headline: { ...act.breach.headline, at: beside, feet: groundAt(act.level, beside), phase: 'away', until: (act.breach.tick + 60) as never } } }
  for (let i = 0; i < 40 * TICK_HZ; i++) act = stepNight(act).act
  expect(distance(act.breach.headline.at, you)).toBeGreaterThan(35)
  expect(bigHasGone(act.breach.headline)).toBe(true)
}, 120_000)

// Compact, seeds 1 and 3, 2026-12-23: it met the foot of a bridge at a slant, went under the deck, turned back for it, and paced there to the end of the night.
it('comes up onto a bridge whose foot it meets at a slant', () => {
  const { level } = sounded('compact'), at = { x: 538, z: 234 }, to = { x: 136, z: 410 }
  let h: HeadlineState = { ...sounded('compact').breach.headline, phase: 'called', at, feet: groundAt(level, at), facing: 0 }
  const { way: _w, ...rest } = h
  h = rest
  for (let t = 0; t < 40 * TICK_HZ; t++) h = bigGoes(level, h, to, N.pace.cuts, t)
  expect(distance(at, h.at)).toBeGreaterThan(120)
})

// Exposed seed 4, 2026-12-24: on its straight walk between two good places the cell under it was one of a closed corner beside, and it had no way anywhere from there.
it('goes on from wherever it stands on its way', () => {
  const { level } = sounded('exposed')
  expect(bigPasses(level, { x: 75.9, z: 297 }, { x: 87.9, z: 275.3 }, { x: 254, z: 300 })).toBeGreaterThan(100)
})

// Exposed seeds 2 and 6, 2026-12-24: a charge left it with its shoulder in a footbridge's deck, every step was refused, and it stood under the hut he hid in for twenty minutes.
it('goes on from under a footbridge, wherever its shoulder is in the deck', () => {
  const { level, breach } = sounded('exposed'), w = worldOf(level), out = wayOut(level)
  const stuck: { at: Vec2; y: number }[] = []
  for (let x = 60; x < 600; x += 1.7) for (let z = 60; z < 520 && stuck.length < 5; z += 1.7) {
    const at = { x, z }, y = groundAt(level, at)
    if (y > -1.5 || stuck.some((q) => distance(q.at, at) < 12) || fitsAt(w, at, y, HEIGHTS.moves, HEIGHTS.fits.big.tall) || bigComesTo(level, at) === null) continue
    if (collidersIn(w.set, { min: { x: x - 1, z: z - 1 }, max: { x: x + 1, z: z + 1 } }, (c) => c.id.startsWith('deck:')).some((c) => signedDistance(c.shape, at).distance < HEIGHTS.moves)) stuck.push({ at, y })
  }
  expect(stuck.length).toBeGreaterThan(0)
  for (const { at, y } of stuck) {
    let h: HeadlineState = { ...breach.headline, phase: 'called', at, feet: y, facing: 0 }
    delete (h as { way?: unknown }).way
    // The farthest it comes: its way may lead back over that bridge.
    let far = 0
    for (let i = 0; i < 8 * TICK_HZ; i++) { h = bigGoes(level, h, out, 5, 1000 + i); far = Math.max(far, distance(h.at, at)) }
    expect(far, `${at.x},${at.z}`).toBeGreaterThan(5)
  }
})
