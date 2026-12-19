/**
 * Unit `fp-view`: the opening scene as the player sees it (R41, R51), played on a real level by the
 * scripted runner, read frame by frame from `viewOf` and the help line, as the screen reads them.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { openingRunner } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { openingPoint, planPoint } from '../breach/opening.ts'
import { startBreach } from '../breach/start.ts'
import { CHOMP, OPENING, OPENING_PLAN } from '../data/opening.ts'
import { BITE_STAGE, CLAW_WAIT, DOOR_WHEEL, HANDS, KEYCAP_AT, TELL } from '../data/look.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { dot, forward, normalize, sub } from '../geom/vec2.ts'
import { seedOf } from '../ids.ts'
import { breachScenery } from './firstPersonView.ts'
import { helpLine } from './help.ts'
import { keycapLine } from './keycaps.ts'
import { doorWheel, SET } from './opening.ts'
import { IDLE_UI, viewOf } from './screen.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const level = generateBreachLevel(park, risk, seedOf(1))
const fresh = (): BreachAct => ({ version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) })

const frameOf = (act: GameState, events: readonly GameEvent[] = []): FirstPersonView => {
  const v = viewOf(act, IDLE_UI, events)
  if (v.screen !== 'firstPerson') throw new Error(`not first person: ${v.screen}`)
  return v.view
}
const keyed = (v: FirstPersonView, key: string): EntityView | undefined => v.entities.find((e) => e.key === key)

interface Seen {
  readonly act: BreachAct
  readonly view: FirstPersonView
  readonly line: string
}

/** Plays the opening with `input` (the skilled runner by default) until the map has been held up, keeping every frame. */
function play(input: (a: BreachAct) => FirstPersonInput = openingRunner, ticks = 60 * 30): Seen[] {
  let act = fresh()
  const seen: Seen[] = [{ act, view: frameOf(act), line: keycapLine(act) }]
  for (let i = 0; i < ticks; i++) {
    const next = advanceBreach(act, input(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the breach left the opening badly')
    act = next.state
    const view = frameOf(act, next.events)
    seen.push({ act, view, line: keycapLine(act) })
    if (act.breach.opening === null && !view.opening) break
  }
  return seen
}

const run = play()
const at = (pred: (s: Seen) => boolean): Seen => {
  const s = run.find(pred)
  if (!s) throw new Error('the run never got there')
  return s
}

describe('R41 the opening, beat by beat on screen', () => {
  test('1, the cut: in the dome facing the console, the member beside it, nothing on the HUD and no words', () => {
    const { view, line } = run[0]!
    expect(view.opening?.beat).toBe('dome')
    expect(keyed(view, 'opening:dome')?.clip).toBe('idle')
    const member = view.entities.find((e) => e.key.startsWith('opening:member:'))
    expect(member).toMatchObject({ asset: 'person.detail', at: { y: 0 } })
    // In sight: within the staged angle of straight ahead.
    const p = planPoint(level, { x: member!.at.x, z: member!.at.z })
    expect(Math.abs(Math.atan2(p.u, p.v - OPENING_PLAN.spawn.v))).toBeLessThanOrEqual(SET.inViewRadians + 1e-9)
    expect(view.hud).toMatchObject({ prompt: null, crosshair: false, caption: null })
    expect(view.entities.filter((e) => e.key.startsWith('held:')).map((e) => e.asset)).toEqual(['fp.hands'])
    expect(view.rain).toBe(false)
    expect(line).toBe('')
  })

  test('2, the claw: it tears the dome open above the console and lifts the member, who is gone with it', () => {
    const grabbed = at((s) => (s.act.breach.opening?.claw?.sweep ?? 0) >= 0.7)
    expect(keyed(grabbed.view, 'opening:dome')?.clip).toBe('breached')
    expect(keyed(grabbed.view, 'opening:claw')).toMatchObject({ asset: 'opening.claw', clip: 'attack' })
    const member = grabbed.view.entities.find((e) => e.key.startsWith('opening:member:'))
    expect(member?.at.y).toBeGreaterThan(0.5)
    const gone = at((s) => s.act.breach.opening?.claw === null && (s.act.breach.opening?.sinceCut ?? 0) > 2.5)
    expect(gone.view.entities.some((e) => e.key.startsWith('opening:member:'))).toBe(false)
    // The camera shakes at the tear.
    const tear = at((s) => (s.act.breach.opening?.sinceCut ?? 0) >= 1.05)
    expect(tear.view.camera.yaw).not.toBe(tear.act.breach.player.yaw)
  })

  test('3 and 4, the tunnel: the raptor drops through the tear and runs behind you; you hear it', () => {
    const dropped = at((s) => s.act.breach.opening?.raptor != null)
    expect(keyed(dropped.view, 'opening:raptor')).toMatchObject({ asset: 'animal.velociraptor', clip: 'leap' })
    expect(keyed(dropped.view, 'opening:raptor')!.at.y).toBeGreaterThan(1)
    // R64 (gameplay, 2026-12-17): running at once you reach the door before the raptor is far down the tunnel, so it runs there while you shut the door.
    const chased = at((s) => (s.act.breach.opening?.beat === 'tunnel' || s.act.breach.opening?.beat === 'door') && s.act.breach.opening.raptor !== null && planPoint(level, s.act.breach.opening.raptor.at).v < 20)
    expect(keyed(chased.view, 'opening:raptor')?.clip).toBe('run')
    // Each moment is heard once: the rules' events for the tear, the grab, the raptor's drop and the slam, the staged bite from the scene.
    const sounds = run.flatMap((s) => s.view.sounds.map((c) => c.sound))
    for (const sound of ['animal.roar', 'member.shout', 'pack.chitter', 'animal.charge'] as const) expect(sounds, sound).toContain(sound)
    const heard = run.flatMap((s) => s.view.opening?.moments.map((m) => m.key) ?? [])
    expect(heard).toContain('bite:0')
    for (const twice of ['tear', 'grab', 'raptor', 'slam']) expect(heard.some((k) => k.startsWith(`${twice}:`)), twice).toBe(false)
    expect(sounds.filter((c) => c === 'animal.die').length).toBe(0)
  })

  // Stranger R (first-half-r, 09:01:15): "pack.chitter repeats about once a second (a pack of small animals chattering)".
  test('look round twenty-three: the loose raptor chitters now and then, never a second apart and not on a beat', () => {
    // Standing still: the raptor is loose until it catches you.
    const stood = play(() => IDLE_INPUT, 60 * 12)
    const first = new Map<string, number>()
    for (const s of stood) for (const m of s.view.opening?.moments ?? []) if (m.key.startsWith('chitter') && !first.has(m.key)) first.set(m.key, s.act.breach.opening!.sinceCut)
    const times = [...first.values()]
    expect(times.length).toBeGreaterThanOrEqual(3)
    const gaps = times.slice(1).map((t, i) => t - times[i]!)
    for (const gap of gaps) expect(gap).toBeGreaterThan(1.4)
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.5)
  })

  test('lane/actors round seventeen (CLAW_WAIT; stranger W f256, "stands at your face and never bites or moves"): held at bay, the raptor is never idle', () => {
    // Standing still, only turning the head: the rules hold it OPENING.stillHoldMetres off; it waits warning and coiling.
    const stood = play((a) => ({ ...IDLE_INPUT, yawDelta: a.breach.tick % 60 < 30 ? 0.01 : -0.01 }), 60 * 12)
    const held = stood.filter((s) => s.act.breach.opening?.raptor?.clip === 'idle')
    expect(held.length).toBeGreaterThan(30 * 3)
    // Landed (dropping through the tear it leaps).
    const drawn = held.map((s) => keyed(s.view, 'opening:raptor')!).filter((e) => e.clip !== 'leap')
    expect(drawn.some((e) => e.clip === 'idle')).toBe(false)
    // Round eighteen (art/night-bodies): a velociraptor feints in place of the coil, the whole of her clip and no more; any
    // other coils, its coil the tell's (its windup's last TELL.seconds), sunk near to the spring and up again.
    const feints = drawn[0]!.asset === 'animal.velociraptor'
    expect(new Set(drawn.map((e) => e.clip))).toEqual(new Set(['warn', feints ? 'feint' : 'attack']))
    const coils = drawn.filter((e) => e.clip !== 'warn').map((e) => e.clipTime)
    expect(Math.max(...coils)).toBeLessThanOrEqual(feints ? CLAW_WAIT.feintSeconds : TELL.seconds)
    expect(Math.min(...coils)).toBeLessThan(0.1)
    if (feints) expect(Math.max(...coils)).toBeGreaterThan(CLAW_WAIT.feintSeconds - 0.1)
  })

  test('5, the door: one instruction and a bar while use is held; it swings shut', () => {
    const door = at((s) => s.act.breach.opening?.beat === 'door')
    expect(door.line).toBe('Hold E')
    // Round fifteen (05 section 6): the E stands on the door's wheel.
    // Round fifteen: on the open leaf beside the doorway, not in it (its first frames floated it in the empty doorway),
    // and with the leaf as it swings: shut, the wheel is in the doorway's frame, on the leaf's outer face.
    const wheel = door.view.keycaps?.[0]?.at
    expect(wheel?.y).toBeCloseTo(DOOR_WHEEL.onLeaf.y)
    const open = planPoint(level, { x: wheel!.x, z: wheel!.z })
    expect(open.u).toBeGreaterThan(1.2)
    expect(open.v).toBeLessThan(-0.5)
    const shut = planPoint(level, { x: doorWheel(level, 1).x, z: doorWheel(level, 1).z })
    expect(shut.u).toBeCloseTo(DOOR_WHEEL.hinge.x + DOOR_WHEEL.onLeaf.x)
    expect(shut.v).toBeCloseTo(-(DOOR_WHEEL.hinge.z + DOOR_WHEEL.onLeaf.z))
    expect(helpLine(door.act, IDLE_UI, 'touch')).toBe('Hold Use to shut the door.')
    const half = at((s) => (s.act.breach.opening?.doorShut ?? 0) >= 0.5)
    expect(half.view.opening?.doorShut).toBeCloseTo(half.act.breach.opening!.doorShut)
    expect(keyed(half.view, 'opening:door')).toMatchObject({ clip: 'closed', clipTime: half.act.breach.opening!.doorShut })
    expect(keyed(half.view, 'held:hands')?.clip).toBe('interact')
    // You shut it on the raptor: the eye has stepped out through the doorway and looks back in.
    const eye = { x: half.view.camera.at.x, z: half.view.camera.at.z }
    expect(planPoint(level, eye).v).toBeLessThan(-SET.doorEyeMetres + 0.1)
    const inward = normalize(sub(openingPoint(level, { u: 0, v: 10 }), eye))
    expect(dot(forward(half.view.camera.yaw), inward)).toBeGreaterThan(0.9)
  })

  test('6, outside: no words; the turned view ends on the large animal and the small one at scale 1, on a fixed mark lit by one lamp post', () => {
    const outside = run.filter((s) => s.act.breach.opening?.beat === 'outside')
    expect(outside.length).toBeGreaterThan(0)
    for (const s of outside) expect(s.line).toBe('')
    const last = outside.at(-1)!
    const large = keyed(last.view, 'opening:large')!
    expect(large.asset).toBe(assetSpec('animal.apex').name)
    // art/night-life: both at scale 1 (no enlarged prey), staged by the kit from the view's mark, facing and clock.
    for (const s of outside) for (const key of ['opening:large', 'opening:small']) expect(keyed(s.view, key)?.scale).toBe(1)
    const bite = last.view.opening!.bite!
    expect(bite.large).toBe(level.opening.pair.large)
    // The mark: 10 m (BITE_STAGE.compyMarkMetres for compy prey) out along the door's axis from where you stand outside, facing back at the door.
    const out = forward(level.opening.outward)
    const from = openingPoint(level, OPENING_PLAN.outside)
    const metres = level.opening.pair.small === 'compy' ? BITE_STAGE.compyMarkMetres : BITE_STAGE.markMetres
    expect(bite.mark.x).toBeCloseTo(from.x + out.x * metres)
    expect(bite.mark.z).toBeCloseTo(from.z + out.z * metres)
    expect(dot({ x: Math.sin(bite.facing), z: Math.cos(bite.facing) }, out)).toBeCloseTo(-1)
    // Fixed however you move, and the clock runs on from outside into the map beat.
    const marks = run.filter((s) => s.view.opening?.bite).map((s) => s.view.opening!.bite!)
    for (const m of marks) expect(m.mark).toEqual(bite.mark)
    const map = run.find((s) => s.act.breach.opening?.beat === 'map')!
    expect(map.view.opening!.bite!.seconds).toBeCloseTo(OPENING.viewTurnSeconds + map.act.breach.opening!.beatSeconds)
    // One walk lamp lights it, in place of the two stage lamps: 3.2 m to the mark's right, 1.35 m toward the door, its arm over the mark.
    expect(last.view.lamps.some((l) => l.key.startsWith('lamp:opening:pair'))).toBe(false)
    const post = keyed(last.view, 'opening:post')!
    expect(post).toMatchObject({ asset: 'prop.lamp', clip: 'on' })
    const r = { x: Math.cos(bite.facing), z: -Math.sin(bite.facing) }
    expect(post.at.x - bite.mark.x).toBeCloseTo(-BITE_STAGE.postAcross * r.x + BITE_STAGE.postBack * out.x)
    expect(post.at.z - bite.mark.z).toBeCloseTo(-BITE_STAGE.postAcross * r.z + BITE_STAGE.postBack * out.z)
    expect(post.facing).toBeCloseTo(bite.facing + Math.PI / 2)
    // The bite is drawn after the view has turned far enough to show it, and before the turn ends: a
    // player who takes the map at once has seen it.
    const bitten = outside.find((s) => keyed(s.view, 'opening:small')?.clip === 'death')
    expect(bitten?.act.breach.opening!.view!.share ?? 0).toBeGreaterThan(SET.biteShare - 0.05)
    expect(bitten?.act.breach.opening!.view!.share ?? 1).toBeLessThan(1)
    expect(dot(forward(bitten!.act.breach.player.yaw), normalize(sub(bite.mark, { x: bitten!.view.camera.at.x, z: bitten!.view.camera.at.z })))).toBeGreaterThan(0.9)
  })

  // R151 (2026-12-19, gameplay round sixteen): the rifle and the map come to hand with no key once the scene has played.
  test('7, the map: it lies at the door with no words and no cap; once the drawn look is over it is in your hand', () => {
    const lying = at((s) => s.act.breach.opening?.beat === 'map')
    expect(keyed(lying.view, 'opening:map')).toMatchObject({ asset: 'opening.map' })
    for (const s of run.filter((x) => x.act.breach.opening?.beat === 'map')) expect(s.line).toBe('')
    // The hands are out of the frame while the scene plays.
    expect(keyed(frameOf(lying.act), 'held:hands')?.at.y).toBe(-HANDS.stagedDrop)
    const held = at((s) => s.act.breach.opening === null)
    expect(held.view.opening).toMatchObject({ beat: 'inHand', mapRaised: true })
    expect(keyed(held.view, 'held:map')?.asset).toBe('fp.map')
    expect(keyed(held.view, 'opening:map')).toBeUndefined()
    expect(run.at(-1)!.view.opening).toBeNull()
  })

  test('wherever you stand at the map, E or no E, the opening ends at the same moment: once the drawn look is over', () => {
    const first = at((s) => s.act.breach.opening?.beat === 'map').act
    const endsAt = (input: FirstPersonInput): number => {
      let act = first
      for (let i = 0; i < 10 * 30; i++) {
        const o = act.breach.opening!
        const scene = OPENING.viewTurnSeconds + o.beatSeconds
        const next = advanceBreach(act, input)
        if (!next.ok || next.state.act !== 'breach') throw new Error('left the night')
        expect(keycapLine(act)).toBe('')
        if (next.state.breach.opening === null) return scene
        act = next.state
      }
      throw new Error('the opening never ended')
    }
    const standing = endsAt(IDLE_INPUT)
    expect(standing).toBeGreaterThanOrEqual(CHOMP.biteSeconds + CHOMP.lookAfterSeconds + CHOMP.lookSeconds + BITE_STAGE.lookEndsAfterSeconds - 1 / 30 - 1e-9)
    expect(endsAt({ ...IDLE_INPUT, use: true })).toBeCloseTo(standing, 6)
    expect(endsAt({ ...IDLE_INPUT, moveZ: -1, sprint: true })).toBeCloseTo(standing, 6)
  })

  test('the help line never says more than one thing, and nothing before the raptor is in', () => {
    for (const s of run) {
      const o = s.act.breach.opening
      if (o && o.raptor === null && o.beat === 'dome') expect(s.line).toBe('')
      expect(s.line.split('.').length - 1).toBeLessThanOrEqual(1)
    }
  })
})

describe('R160, lane/actors round seventeen: no body lies in the night of a man the row does not hold', () => {
  // Stranger W (docs/play/breach-w, f281): "in front of me lies a guard in a purple uniform in a pool of blood ... No portrait
  // was X'd": a man the cut took (round nine's bodies by the kill) whose face R160 keeps out of the row. The cull is fewer
  // men, never a death shown: every man drawn lying is one whose face the row holds.
  test('every man drawn dead, from the cut to the map, is one the row holds', () => {
    expect((level.detail.cuts ?? []).some((c) => c.beat === 'outside')).toBe(true)
    expect(run.at(-1)!.act.breach.opening).toBeNull()
    for (const s of run) {
      const row = new Set(s.view.hud.detail.map((d) => `member:${d.member}`))
      const unheld = s.view.entities.filter((e) => e.asset === 'person.detail' && e.clip === 'death' && !row.has(e.key)).map((e) => e.key)
      expect([s.act.breach.opening?.beat ?? 'after', ...unheld]).toEqual([s.act.breach.opening?.beat ?? 'after'])
    }
  })
})

describe('R51 a death in the opening', () => {
  test('standing still: caught, the frame goes red, the scene starts again at the grab and says how to run', () => {
    // Crouched: a key (the feel lane: one who presses none is never caught).
    const still = play(() => ({ ...IDLE_INPUT, crouch: true }), 8 * 30)
    const caught = still.find((s) => (s.act.breach.opening?.deaths ?? 0) > 0)!
    expect(caught.view.opening!.caught).toBeGreaterThan(0.9)
    // R71 (gameplay, 2026-12-17): after a catch the rules turn you to face the tunnel, so the line says it is ahead.
    expect(caught.line).toBe('Hold Shift W')
    expect(helpLine(caught.act, IDLE_UI, 'touch')).toMatch(/push the stick under your left thumb all the way to run/)
    const later = still.find((s) => (s.act.breach.opening?.deaths ?? 0) > 0 && s.view.opening!.caught === 0)
    expect(later).toBeDefined()
  })
})

describe('R51 the command center is the set', () => {
  test('nothing of the park stands inside the dome or the tunnel; the old bunker is gone', () => {
    const s = breachScenery(level, park)
    expect(s.entities.some((e) => e.asset === 'building.bunker' || e.asset === 'bunker.interior')).toBe(false)
    // Nor its door's dressing, which stood ten metres out on the way to the pair and hid the small one.
    expect(s.entities.filter((e) => e.key.startsWith('door:')).map((e) => e.key)).toEqual([])
    const inside = s.entities.filter((e) => {
      if (e.key.startsWith('opening:') || assetSpec(e.asset).size[1] * e.scale <= 0.1) return false
      const p = planPoint(level, { x: e.at.x, z: e.at.z })
      return (Math.abs(p.u) < 1.2 && p.v > 0 && p.v < 24) || p.u ** 2 + (p.v - SET.domeCentre) ** 2 < 64
    })
    expect(inside.map((e) => e.key)).toEqual([])
    expect(s.entities.find((e) => e.key === 'opening:tunnel')?.at).toMatchObject(openingPoint(level, { u: 0, v: SET.tunnelMiddle }))
  })
})
