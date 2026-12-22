/**
 * The land world (src/contract/land.ts; docs/design/round-11/world-land.md) on compact as the test door lays it: where feet
 * stand and what stops them, what a hunter sees over the ground, the pairs' rounds, and that the zone can be walked through
 * by each of its ways and the night ended. And the switch off: nothing of it without `&world=land`.
 */
import { describe, expect, it } from 'vitest'
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { eventsOf, fromCheckpoint, hold, press, tick, toward, walkTo, type Played } from '../scripted/roomBot.ts'
import { flatNight, landNight } from '../testing/landNight.ts'
import { BY_THE_STREAM, BY_THE_TRACK, BY_THE_WALK, OUT_BY_THE_RAMP } from '../testing/landWays.ts'
import { LAND } from '../data/land.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { nightEye } from './animals.ts'
import { footingAt, groundOf, placedAt, sampleAt } from './ground.ts'
import { withLand } from './lay.ts'
import { legsOf, onRound } from './rounds.ts'
import { animalSees, lampLights } from './sight.ts'

const flat = flatNight()
const act = landNight()
const level = act.level as BreachAct['level'] & { land: NonNullable<BreachAct['level']['land']> }
const g = groundOf(level.land)
const door = fromCheckpoint(act)
/** The night from its checkpoint with nothing alive in it. */
const empty: Played = { ...door, act: { ...door.act, breach: { ...door.act.breach, actors: door.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } } }

const stood = (at: Vec2, stance: PlayerState['stance'] = 'walk', y = placedAt(g, at)): PlayerState => ({ ...door.act.breach.player, at, stance, inside: null, underground: null, land: { y, eye: stance === 'crouch' ? LAND.eye.crouch : LAND.eye.stand } })
const placed = (p: Played, at: Vec2, y?: number): Played => ({ ...p, act: { ...p.act, breach: { ...p.act.breach, player: stood(at, 'walk', y) } } })
const hunter = (at: Vec2, facing = 0): Actor => ({ ...door.act.breach.actors.find((a) => a.kind === 'velociraptor')!, at, foot: placedAt(g, at), facing })
const feet = (p: Played): number => p.act.breach.player.land!.y
const seconds = (p: Played, n: number, to: Vec2): Played => {
  let s = p
  for (let i = 0; i < n * 30; i++) s = tick(s, toward(s, to))
  return s
}

describe('the switch off', () => {
  it('a night without the land has none, and its people and animals stand at no height', () => {
    expect(flat.level.land).toBeUndefined()
    expect(flat.breach.player.land).toBeUndefined()
    expect(flat.breach.actors.every((a) => a.foot === undefined)).toBe(true)
  })
  it('a night without the room is left as it is', () => {
    const { room: _r, ...bare } = flat.level
    const plain = { ...flat, level: bare }
    expect(withLand(plain)).toBe(plain)
  })
})

describe('feet and edges', () => {
  it('a cut is dropped into from its wall and not climbed out of', () => {
    // The west wall of the gallimimus's pen, a ha-ha: level ground at x 94, the pen's floor at x 98.
    const over = placed(empty, { x: 94.2, z: 312 })
    expect(feet(over)).toBeGreaterThan(-0.2)
    const down = seconds(over, 2.5, { x: 101, z: 312 })
    expect(down.act.breach.player.at.x).toBeGreaterThan(97)
    expect(feet(down)).toBeLessThan(-1.5)
    const back = seconds(down, 3, { x: 90, z: 312 })
    expect(back.act.breach.player.at.x).toBeGreaterThan(96)
    expect(feet(back)).toBeLessThan(-1.5)
  })
  it('a drop into a cut is heard as a run is', () => {
    const down = seconds(placed(empty, { x: 94.2, z: 312 }), 1.6, { x: 101, z: 312 })
    expect(eventsOf(down, 'noise').some((e) => e.noise.kind === 'sprint')).toBe(true)
  })
  it('the footbridge is walked over at the banks’ height, the river under it waded at its bed’s', () => {
    const middle = { x: 197.7, z: 132.3 }
    expect(footingAt(g, middle, 0)).toBe(0)
    expect(footingAt(g, middle, -2.6)).toBeLessThan(-2.4)
    const across = walkTo(placed(empty, { x: 200.2, z: 116 }), { x: 195, z: 148 }, { straight: true, seconds: 20 })
    expect(distance(across.act.breach.player.at, { x: 195, z: 148 })).toBeLessThan(0.7)
    const under = walkTo(placed(empty, { x: 206, z: 131.7 }), { x: 190, z: 132.4 }, { straight: true, seconds: 30 })
    expect(feet(under)).toBeLessThan(-2)
  })
  it('the culvert is crept through bent double, under the walk', () => {
    const inside = walkTo(placed(empty, { x: 131, z: 244 }), { x: 131.2, z: 256 }, { straight: true, seconds: 40 })
    expect(inside.act.breach.player.land!.pipe).toBe(true)
    expect(inside.act.breach.player.stance).toBe('crouch')
    expect(feet(inside)).toBeCloseTo(-2.5, 1)
    expect(sampleAt(g, 131.2, 256).top).toBeGreaterThan(-0.5)
  })
  it('a crouch brings the eye down', () => {
    expect(hold(empty, 1, { crouch: true }).act.breach.player.land!.eye).toBeCloseTo(LAND.eye.crouch)
    expect(hold(empty, 1).act.breach.player.land!.eye).toBeCloseTo(LAND.eye.stand)
  })
})

describe('what is seen over the ground', () => {
  it('a bank between hides you; on its crest you are seen', () => {
    // The stream's bed and the walk above it, the wide bank between them.
    const walk = { x: 179, z: 181 }
    expect(animalSees(level, hunter(walk), stood({ x: 134.6, z: 181 }))).toBe(false)
    expect(animalSees(level, hunter({ x: 181, z: 232 }), stood({ x: 180, z: 214 }))).toBe(true)
  })
  it('down in a cut a man is under the eye of one on the ground, and at its edge he is not', () => {
    const yard = stood({ x: 106.4, z: 362 }, 'crouch')
    expect(animalSees(level, hunter({ x: 90, z: 352 }), yard)).toBe(false)
  })
  it('an unaware hunter sees ahead of it, one that has noticed you all round', () => {
    const at = { x: 126, z: 358 }
    const you = stood({ x: 126, z: 370 })
    const reach = 18
    expect(nightEye(level, hunter(at, Math.PI), you, reach, 'ignoring')).toBe(true)
    expect(nightEye(level, hunter(at, 0), you, reach, 'ignoring')).toBe(false)
    expect(nightEye(level, hunter(at, 0), you, reach, 'warning')).toBe(true)
  })
  it('a lamp on the walk does not light the stream’s bed below it', () => {
    const lamp = level.land.lamps.find((l) => l.on && distance(l.at, { x: 203.6, z: 116.5 }) < 1)!
    expect(lampLights(level, stood({ x: lamp.at.x - 3, z: lamp.at.z }))).toBe(true)
    expect(lampLights(level, stood({ x: 203, z: 131 }))).toBe(false)
  })
})

describe('the rounds', () => {
  it('each pair stands on its round at every moment, both of them on ground a foot can reach', () => {
    for (const r of level.land.rounds) {
      const { seconds: whole } = legsOf(r)
      for (let t = 0; t < whole; t += 1) {
        const [{ at }, { at: second }] = [onRound(r, 0, t * 30), onRound(r, 1, t * 30)]
        expect(distance(at, second), `the pair apart at ${t} s`).toBeGreaterThan(0.8)
        const free = level.geometry.colliders.filter((c) => c.blocksMove && c.shape.kind === 'circle' && distance(c.shape.center, at) < c.shape.radius + 0.4)
        expect(free.map((c) => `${c.id} at ${t} s`)).toEqual([])
      }
    }
  })
})

describe('a pair that has you in its sight', () => {
  /** The raptors' pair alone, standing on the walk ahead of you, looking your way, as you walk or stand. */
  const pack = level.land.rounds[1]!.pack
  const met = (): Played => {
    const p = placed(door, { x: 180.4, z: 196 })
    const actors = p.act.breach.actors.map((a) => (a.pack === pack ? { ...a, at: { x: 178.6 + (a.id as number % 2), z: 210 }, foot: placedAt(g, { x: 178.6, z: 210 }), facing: 0 } : { ...a, mode: 'dead' as const }))
    return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors } } }
  }
  const state = (p: Played): string => p.act.breach.attention[p.act.breach.actors.find((a) => a.pack === pack)!.id]!.state
  it('turns on one who walks away from it in its sight', () => {
    let p = met()
    for (let i = 0; i < 5 * 30 && state(p) !== 'hostile'; i++) p = tick(p, toward(p, { x: 178.4, z: 181 }))
    expect(state(p)).toBe('hostile')
  })
  it('having begun to warn you and lost you, comes to where it last had you and looks round there', () => {
    let p = met()
    for (let i = 0; i < 4 * 30 && state(p) !== 'warning'; i++) p = tick(p, IDLE_INPUT)
    expect(state(p)).toBe('warning')
    // Behind the rock and the bank by the track, out of its sight; then gone from there while it comes.
    const last = { x: 160, z: 190 }
    p = tick(placed(p, last), IDLE_INPUT)
    p = hold(placed(p, { x: 204, z: 104 }), 7)
    const pair = p.act.breach.actors.filter((a) => a.pack === pack)
    expect(pair.map((a) => a.mode)).toEqual(['search', 'search'])
    for (const a of pair) expect(distance(a.at, last)).toBeLessThan(6)
  })
})

describe('the ways through', () => {
  for (const [name, way] of [['the stream', BY_THE_STREAM], ['the walk', BY_THE_WALK], ['the track', BY_THE_TRACK]] as const)
    it(`${name} is walked from the post to the pen`, () => {
      let p = empty
      for (const q of way) p = walkTo(p, q, { straight: true, within: 0.7, seconds: 40 })
      expect(distance(p.act.breach.player.at, way.at(-1)!)).toBeLessThan(0.8)
    })
  it('and the night ends at the town’s gate: by the stream, the hatch, the lever and the ramp', () => {
    let p = empty
    const go = (x: number, z: number): void => void (p = walkTo(p, { x, z }, { straight: true, seconds: 40 }))
    for (const q of BY_THE_STREAM) go(q.x, q.z)
    p = hold(hold(p, 3.3, { use: true }), 1.2, { use: true })
    p = hold(p, 0.2)
    expect(p.act.breach.player.underground).not.toBeNull()
    go(132, 348)
    go(132, 355.6)
    p = hold(p, 3.3, { use: true })
    go(132, 340)
    go(132, 329.3)
    p = press(hold(press(p), 0.3))
    go(129, 328)
    go(129, 333)
    go(131.6, 334.3)
    p = press(p)
    for (const q of OUT_BY_THE_RAMP) go(q.x, q.z)
    go(108, 418.4)
    expect(p.ended).toBe('ended')
  }, 120_000)
  it('the lever is heard: a pair on its round comes to look at the mast', () => {
    const p = tick(door, IDLE_INPUT)
    const room = level.room!
    const b = p.act.breach
    const at = { ...b.player, at: room.lever.at, underground: room.hatches[0]!.pen }
    let q: Played = { ...p, act: { ...p.act, breach: { ...b, player: at, room: { ...b.room!, lever: 2.98 } } } }
    q = tick(q, { ...IDLE_INPUT, use: true })
    expect(eventsOf(q, 'leverThrown').length).toBe(1)
    expect(q.act.breach.actors.filter((a) => a.mode === 'search').length).toBe(2)
  })
})
