/** Every screen of a whole run says what to do next once: the help line, or the advisor where it speaks (R35, R36). */
import { describe, expect, it } from 'vitest'
import type { BreachAct, GameState } from '../../contract/game.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import { cellX, cellY, tickOf } from '../ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { breachView } from './firstPersonView.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { scriptedInput } from '../scripted/run.ts'
import { helpLine } from './help.ts'
import { keycapLine, keycapsOf } from './keycaps.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { IDLE_UI, viewOf } from './screen.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { PLAYER } from '../data/breach.ts'
import { signedDistance } from '../geom/shapes.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'

/** What one screen says: how many of the help line, the advisor and a card's own button speak at once. */
interface Moment {
  readonly act: GameState['act']
  readonly line: string
  readonly said: number
  /** A day after the first running with no siren up: nothing to do but watch, so nothing need be said (R93; the builder's 03:10Z ask). */
  readonly quiet: boolean
}

/** What the tests below read from the thrill-seeker's whole run on seed 1. */
interface Watched {
  /** A moment wherever the act or the help line changes, and every 16th step between. */
  readonly moments: readonly Moment[]
  /** The help line in the breach after the opening, at those moments. */
  readonly breachLines: readonly string[]
  /** Every help line the breach gives a touch screen. */
  readonly touchLines: ReadonlySet<string>
  readonly final: GameState
}

/**
 * The thrill-seeker's whole run on seed 1, played once and watched once for every test below:
 * choosing an input and modelling a whole view cost far more than the assertions, and both tests read
 * the same run.
 */
let watched: Watched | null = null
function watch(): Watched {
  if (watched !== null) return watched
  const moments: Moment[] = []
  const breachLines: string[] = []
  const touchLines = new Set<string>()
  let state: GameState = newGame(seedOf(1))
  let last = ''
  for (let i = 0; i < 200_000 && state.act !== 'ending'; i++) {
    const line = helpLine(state, IDLE_UI)
    if (state.act === 'breach') touchLines.add(helpLine(state, IDLE_UI, 'touch'))
    // A whole view every step of the operations days costs a minute; look at every step where the
    // act or the help line changes, and every 16th step between.
    const moment = `${state.act} ${line}`
    const look = moment !== last || i % 16 === 0
    last = moment
    if (look) {
      const view = viewOf(state, IDLE_UI, [])
      const advice = view.screen === 'builder' || view.screen === 'console' ? view.view.advice.text : ''
      const said = [line.length > 5, advice.length > 10, view.screen === 'card'].filter(Boolean).length
      const quiet = state.act === 'operations' && state.ops.phase.phase === 'day' && state.ops.day > 1 && state.ops.alarms.length === 0
      moments.push({ act: state.act, line, said, quiet })
      if (state.act === 'breach' && state.breach.opening === null) breachLines.push(line)
    }
    const result = advanceGame(state, scriptedInput(state, 'thrillSeeker'))
    if (!result.ok) throw new Error(`the scripted run was refused in ${state.act}`)
    state = result.state
  }
  watched = { moments, breachLines, touchLines, final: state }
  return watched
}

describe('helpLine', () => {
  it('R34: a new game opens with the visitor center and the lab built and one instruction, to pick the demo\'s animal', () => {
    const state = newGame(seedOf(1))
    expect([state.park.visitorCenter, state.park.lab].every((c) => c !== null)).toBe(true)
    const view = viewOf(state, IDLE_UI, [])
    expect(view.screen === 'builder' ? view.view.advice.key : null).toBe('demoPen')
    expect(helpLine(state, IDLE_UI)).toBe('')
  })

  it('r1, R35: every act of a scripted run says one next step, never two at once', () => {
    const { moments, breachLines, final } = watch()
    // Exactly one of: the help line, the advisor, a card's own button. The opening (R41) says at
    // most one, and nothing where the scene itself shows the way (2026-12-17: its first seconds need no words).
    // The breach after it says what the world cannot, so it may say nothing too (R35, R57: a relay is
    // found by its light), and only briefly.
    for (const m of moments) {
      // A quiet day after the first says nothing: the player has read 'Guests in' and the day passes by itself (R93).
      if (m.act === 'breach' || m.quiet) expect(m.said, m.line).toBeLessThanOrEqual(1)
      else expect(m.said, `${m.act}: ${m.line}`).toBe(1)
    }
    expect(final.act).toBe('ending')
    // The night's end has one button and no line that explains it (R370).
    expect(helpLine(final, IDLE_UI)).toBe('')
    expect([...new Set([...moments.map((m) => m.act), final.act])]).toEqual(['seed', 'demoDay', 'build', 'operations', 'ipo', 'breach', 'ending'])
    // The owner: "There's way too much text." In the breach, a short line, and none for most of it.
    expect(Math.max(...breachLines.map((l) => l.length))).toBeLessThanOrEqual(60)
    expect(breachLines.filter((l) => l === '').length).toBeGreaterThan(breachLines.length / 2)
  }, 720_000)

  it('on a touch screen, names the touch controls, never W A S D, the mouse or a key', () => {
    const lines = watch().touchLines
    expect(lines.size).toBeGreaterThanOrEqual(3)
    // Any case: a touch line that begins 'Hold E' names a key as surely as one that says 'hold E'.
    for (const line of lines) expect(line).not.toMatch(/W A S D|mouse|click|hold [EM]\b|\(F\)|Press [12]/i)
    // The opening names the left thumb only where a touch player is stuck (src/core/view/opening.test.ts);
    // the scripted player never is, so here the touch controls are named by the later lines.
    expect([...lines].join(' ')).toMatch(/[Hh]old Use/)
  }, 720_000)
})

describe('the hold at a relay, from every side', () => {
  // Stranger F (notes/play/breach-f/README.md, R126 (d)): "HOLD E shows only from a metre away on one side". On the
  // three reference nights it says Hold E wherever you stand within the hand's reach of a dead relay's box, on
  // every side you can stand.
  it.each(REFERENCE_PARK_NAMES)('says Hold E all round every relay of %s at the hand\'s reach', (name) => {
    const door = atTheDoor(cutAt(buildReferencePark(name)).act)
    const level = door.level
    const blocks = level.geometry.colliders.filter((c) => c.blocksMove)
    let spots = 0
    for (const relay of level.relays)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * Math.PI
        const at = { x: relay.box.x + Math.cos(a) * (PLAYER.useRangeMetres - 0.2), z: relay.box.z + Math.sin(a) * (PLAYER.useRangeMetres - 0.2) }
        if (blocks.some((c) => signedDistance(c.shape, at).distance < PLAYER.radius)) continue
        spots++
        const b = { ...door.breach, phase: 'crossing' as const, opening: null, player: { ...door.breach.player, at, walkedMetres: 100 } }
        expect(keycapLine({ ...door, breach: b }), `relay ${relay.id} from ${(k * 360) / 16} degrees`).toBe('Hold E')
      }
    expect(spots).toBeGreaterThan(level.relays.length * 12)
  })
})

// Look round twenty-two (local-6: "A grey key box with no letter floated over the dead woman"; local-7: "you must touch the
// booth's grey square"): the empty cap of round twenty is gone; a lever shows its key from where E works, and nothing beyond.
describe('a relay two steps away', () => {
  it.each(REFERENCE_PARK_NAMES)('shows its key on %s\'s levers within the reach and nothing beyond it', (name) => {
    const door = atTheDoor(cutAt(buildReferencePark(name)).act)
    const relay = door.level.relays[0]!
    const caps = (metres: number) => {
      const at = { x: relay.box.x + metres, z: relay.box.z }
      const b = { ...door.breach, phase: 'crossing' as const, opening: null, player: { ...door.breach.player, at, walkedMetres: 100 } }
      return keycapsOf({ ...door, breach: b }).filter((k) => k.at !== null && k.at.x === relay.box.x && k.at.z === relay.box.z)
    }
    const gap = relayBoxGap(relay, { x: relay.box.x, z: relay.box.z }) // inside the box: 0
    expect(gap).toBe(0)
    const half = relayBoxGap(relay, { x: relay.box.x + 10, z: relay.box.z }) - 10
    const at = (beyond: number) => -half + PLAYER.relayReachMetres + beyond
    expect(caps(at(-0.2))).toMatchObject([{ keys: ['E'], hold: true }])
    expect(caps(at(0.5))).toEqual([])
    expect(caps(at(2))).toEqual([])
  })
})

describe('a relay and a station answer from all four sides, as a person meets them', () => {
  // Stranger H (notes/play/breach-h, finding 5): "It answers HOLD E from one face only, the one with the lever. Finding
  // that face took ~40 s ... and ~10 tries". The check above stands a person anywhere within reach; a person walks
  // up. From 6 m out square to each of the box's four faces (its front is the way its lever faces, as drawn), the
  // view level, W held: wherever the walk stops against the box, or at its nearest as it slides round, Hold E is up.
  // And a station's door takes you in from each of its four sides.
  const walkAt = (door: BreachAct, at: { x: number; z: number }, to: { x: number; z: number }, seconds: number, done: (s: BreachAct) => boolean): boolean => {
    const yaw = Math.atan2(-(to.x - at.x), -(to.z - at.z))
    let s: BreachAct = { ...door, breach: { ...door.breach, actors: [], phase: 'crossing', opening: null, player: { ...door.breach.player, at, yaw, pitch: 0, walkedMetres: 100 } } }
    for (let t = 0; t < seconds * TICK_HZ; t++) {
      if (done(s)) return true
      const next = advanceGame(s, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1 } })
      if (!next.ok || next.state.act !== 'breach') return false
      s = next.state
    }
    return done(s)
  }
  it.each(REFERENCE_PARK_NAMES)('on %s', (name) => {
    const door = atTheDoor(cutAt(buildReferencePark(name)).act)
    const level = door.level
    const entities = breachView(door, []).entities
    const blocks = level.geometry.colliders.filter((c) => c.blocksMove)
    const m = level.cellWorldMetres
    // Open ground a person stands on: no collider, and not inside a building's walls, a pen or a ground's fence (core
    // round eleven: with the park's grounds handed to the night, a station may stand against a ground's fence).
    const fenced = new Set<number>((door.park.grounds ?? []).flatMap((g) => g.cells))
    const free = (p: { x: number; z: number }) =>
      ['path', 'open', 'forest', 'glass', 'station'].includes(level.grid[Math.floor(p.z / m) * SITE.width + Math.floor(p.x / m)] ?? '') && !fenced.has(Math.floor(p.z / m) * SITE.width + Math.floor(p.x / m)) && !blocks.some((c) => signedDistance(c.shape, p).distance < PLAYER.radius)
    let faces = 0
    for (const r of level.relays) {
      const facing = entities.find((e) => e.key === `relay:${r.id}`)!.facing
      for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const out = { x: Math.sin(facing + turn), z: Math.cos(facing + turn) }
        const at = { x: r.box.x + out.x * 6, z: r.box.z + out.z * 6 }
        // A face with something in the way of a straight walk (a fence, the site's edge) is met from elsewhere.
        if (![2, 3, 4, 5, 6].every((d) => free({ x: r.box.x + out.x * d, z: r.box.z + out.z * d }))) continue
        faces++
        expect(walkAt(door, at, r.box, 6, (s) => keycapLine(s) === 'Hold E'), `${name} relay ${r.id} from its ${['front', 'left', 'back', 'right'][[0, Math.PI / 2, Math.PI, -Math.PI / 2].indexOf(turn)]}`).toBe(true)
      }
    }
    expect(faces).toBeGreaterThan(level.relays.length * 2)
    for (const st of level.stations) {
      const c = { x: (cellX(st.cell) + 0.5) * m, z: (cellY(st.cell) + 0.5) * m }
      for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
        const at = { x: c.x + dx * m, z: c.z + dz * m }
        if (!free(at)) continue
        // R212: as a relay's face above, a side with something in the way of the straight walk to the station's cell (a
        // deck's exhibit sign, a palm, now solid) is met from elsewhere.
        if (!Array.from({ length: Math.floor(m / 2) }, (_, k) => ({ x: at.x - dx * k, z: at.z - dz * k })).every(free)) continue
        expect(walkAt(door, at, c, 10, (s) => s.breach.player.inside === st.cell), `${name} station ${st.cell} from ${dx},${dz}`).toBe(true)
      }
    }
  })
})

describe('a hold through a member stepping in', () => {
  // Stranger H (breach-h): the hold "stopped and started with E still down" and read as a broken lever. R132 (1):
  // nothing breaks a pull but letting go or going down, so the hold runs on while a member is in front of you.
  it('runs on with its bar and its words while he is in front of you, and ends when you let go', () => {
    const door = atTheDoor(cutAt(buildReferencePark(REFERENCE_PARK_NAMES[0]!)).act)
    const level = door.level
    const relay = level.relays.find((r) => !(door.breach.relaysOn[r.id] ?? false))!
    const blocks = level.geometry.colliders.filter((c) => c.blocksMove)
    const at = Array.from({ length: 16 }, (_, k) => (k / 16) * 2 * Math.PI)
      .map((a) => ({ x: relay.box.x + Math.cos(a) * (PLAYER.useRangeMetres - 0.4), z: relay.box.z + Math.sin(a) * (PLAYER.useRangeMetres - 0.4) }))
      .find((p) => !blocks.some((c) => signedDistance(c.shape, p).distance < PLAYER.radius))!
    const tick = tickOf(door.breach.tick + 10 * TICK_HZ)
    const member = door.breach.withYou[0]!
    const b = {
      ...door.breach,
      tick,
      phase: 'crossing' as const,
      opening: null,
      player: { ...door.breach.player, at, walkedMetres: 100 },
      relayProgress: door.breach.relayProgress.map((s, id) => (id === relay.id ? 1.5 : s)),
      // A member took a hit for you a moment ago: the shield is up.
      hits: [...door.breach.hits, { tick: tickOf(tick - 1), cause: { kind: 'headline' as const }, takenBy: member, died: false }],
    }
    const held = advanceBreach({ ...door, breach: b }, { ...IDLE_INPUT, use: true })
    if (!held.ok || held.state.act !== 'breach') throw new Error('the hold went wrong')
    const after = held.state
    expect(after.breach.holding).not.toBeNull()
    expect(after.breach.relayProgress[relay.id]).toBeGreaterThan(1.5)
    const hud = breachView(after, held.events).hud
    expect(hud.hold).toBeGreaterThan(0)
    expect(hud.prompt?.text).toMatch(/^Restoring the relay: 1 of/)
    // Let go, and it is only the relay's own words again.
    const off = advanceBreach(after, IDLE_INPUT)
    if (!off.ok || off.state.act !== 'breach') throw new Error('the hold went wrong')
    expect(breachView(off.state, off.events).hud).toMatchObject({ hold: null })
  })
})
