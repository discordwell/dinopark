/**
 * R389 (playtest day-4: "Now I know I can be kind in here as well, and the game does not tell me so, it lets me find it"): the one thing of an area he can do for an animal and nobody asks of him. It is within his reach,
 * it takes its time, let go of it falls back, and the animal answers it.
 */
import { describe, expect, it, vi } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import type { Kind } from '../data/areas.ts'
import { KNOCKER, UNASKED } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { pipeEntities, pipeMoments, slingNow, unaskedEntities, unaskedMoments } from '../view/unaskedView.ts'
import { spoken } from '../view/speech.ts'
import { doorsThatSee, pipeAt, pipeIn, withHallPipe } from './knocker.ts'
import { alongTunnel } from './tunnelHappens.ts'
import { withOneNight } from './oneNight.ts'
import { NETS } from '../data/halls.ts'
import { clearBelow, hallPoint } from './roomPlace.ts'
import { unaskedAt, unaskedIn } from './unaskedAt.ts'
import { usableOf } from './usable.ts'
import { withLongWay } from '../testing/longWay.ts'

// A hall takes some seconds to lay, and half a minute on a machine that is busy.
vi.setConfig({ testTimeout: 180_000 })
const nights = new Map<Kind, BreachAct>()
/** The compact park as the area `hall` of a journey, as it is laid. */
const hallOf = (hall: Kind): BreachAct => { const found = referencePark('compact'); return withOneNight(atTheDoor(nightOf(found.park, found.seed as Seed).act), { how: { halls: 1, hall, late: 0, ...(hall === 'landing' ? { chair: true as const } : {}) } }) }
/** The compact park as the area `hall` of a journey, he below ground at its thing, his face to it and every hunter dead. */
function at(hall: Kind): BreachAct {
  let act = nights.get(hall)
  if (act === undefined) {
    const laid = hallOf(hall)
    const unasked = unaskedIn(laid.level)!, room = laid.level.rooms![unasked.zone!]!, out = { x: Math.sin(unasked.facing), z: Math.cos(unasked.facing) }, you = { x: unasked.at.x + out.x * 0.75, z: unasked.at.z + out.z * 0.75 }
    expect(clearBelow(room, you), `${hall}: one can stand before it`).toBe(true)
    const b = laid.breach
    act = { ...laid, level: { ...laid.level, unasked }, breach: { ...b, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), player: { ...b.player, at: you, yaw: Math.atan2(out.x, out.z), underground: room.ways[0]!.id, inside: null, stance: 'walk' } } as BreachState }
    nights.set(hall, act)
  }
  return act
}
const goes = (act: BreachAct, seconds: number, input: Partial<FirstPersonInput>): { readonly act: BreachAct; readonly events: GameEvent[] } => {
  let a = act
  const events: GameEvent[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) { const r = stepNight(a, { ...IDLE_INPUT, ...input }); a = r.act; events.push(...r.events) }
  return { act: a, events }
}

describe.each(['landing', 'woods', 'high', 'safari', 'townroad'] as const)('%s', (hall) => {
  it('is within his reach from where one stands before it, takes its time, and falls back if he lets go', () => {
    const from = at(hall), what = from.level.unasked!.what
    expect(unaskedAt(from.level, from.breach)).not.toBeNull()
    expect(usableOf(from.level, from.breach)?.kind).toBe('unasked')
    const half = goes(from, UNASKED.seconds[what] / 2, { use: true }).act
    expect(half.breach.unasked!.share).toBeGreaterThan(0.4)
    expect(half.breach.unasked!.done).toBeUndefined()
    expect(goes(half, UNASKED.seconds[what], {}).act.breach.unasked!.share).toBe(0)
    const { act: done, events } = goes(half, UNASKED.seconds[what] / 2 + 0.2, { use: true })
    expect(done.breach.unasked!.done).toBeDefined()
    expect(events.filter((e) => e.kind === 'unasked' && e.share === 1)).toHaveLength(1)
    // Done, there is nothing left for his hand there; and nothing of his is more or less for it.
    expect(unaskedAt(done.level, done.breach)).toBeNull()
    expect(done.breach.rounds).toBe(from.breach.rounds)
    expect(done.breach.relaysOn).toEqual(from.breach.relaysOn)
  })
})

it.each([['one of his men is near', true], ['nobody of his is left', false]] as const)('whoever knocks can be found, once, and is who is alive in it: %s', (_name, lives) => {
  const { act: from, zone: z, n: nth, h } = withLongWay(at('landing'), 60, at('landing').level.unasked!.zone!), { level } = from, metres = 32, b0 = from.breach
  const met = { met: ['knock' as const], stood: [], at: nth, things: [{ way: nth, what: 'knock' as const, metres, out: true, since: (b0.tick - 9 * TICK_HZ) as Tick }] }
  const stands = (p: { readonly x: number; readonly z: number }, yaw: number): BreachAct => ({ ...from, breach: { ...b0, withYou: (lives ? [3, 1] : []) as unknown as BreachState['withYou'], rooms: { ...b0.rooms!, below: met }, player: { ...b0.player, at: p, yaw, underground: h.id } } })
  const pipe = pipeIn(level, stands(alongTunnel(h, metres).at, 0).breach)!, you = { x: pipe.at.x + pipe.front.x * 1.2, z: pipe.at.z + pipe.front.z * 1.2 }, act = stands(you, Math.atan2(pipe.front.x, pipe.front.z))
  expect(clearBelow(level.rooms![z]!, you)).toBe(true)
  // Behind where he met the knocks, and his hand goes to nothing there before they are over.
  expect(distance(pipe.at, alongTunnel(h, metres).at)).toBeGreaterThan(10)
  expect(usableOf(level, act.breach)?.kind).toBe('pipe')
  expect(usableOf(level, { ...act.breach, tick: (act.breach.tick - 4 * TICK_HZ) as Tick })?.kind).not.toBe('pipe')
  const heard = new Set<string>()
  let a = act
  const said: number[] = []
  for (let t = 0; t < 9 * TICK_HZ; t++) {
    const r = stepNight(a, { ...IDLE_INPUT, use: t < 6 })
    a = r.act
    for (const e of r.events) if (e.kind === 'manHeard') said.push(e.by)
    for (const m of pipeMoments(a.level, a.breach)) heard.add(m.key)
  }
  // 646: where nobody lives who could, one knock comes back, late, and no more.
  expect([...heard]).toEqual(['unasked:pipe:he', lives ? 'unasked:pipe:answers' : 'unasked:pipe:late'])
  expect(KNOCKER.late).toBeGreaterThan(KNOCKER.says)
  expect(said).toEqual(lives ? [3] : [])
  // Out loud, from there: what he said at the roll call.
  if (lives) expect(spoken({ ...a, breach: a.breach }, [{ kind: 'manHeard', by: 3, there: true }], []).map((c) => c.line)).toEqual(['there.3'])
  expect(usableOf(level, a.breach)?.kind).not.toBe('pipe')
})

// 584 (playtest far-11, 2026-12-27): "the sleeper SLEPT THROUGH a hand siren at 12 m: that I do not believe."
it('the one that lies cold under the town road lifts its head as the terminal of its hall goes dumb, looks about, and lies down again', () => {
  const from = at('townroad'), { level } = from, z = level.unasked!.zone!, zones = from.breach.rooms!.zones
  const after = (seconds: number | null): { readonly clip: string | null; readonly heard: readonly string[] } => {
    const b: BreachState = seconds === null ? from.breach : { ...from.breach, rooms: { ...from.breach.rooms!, zones: zones.map((n, i) => (i === z ? { ...n, thrownAt: (from.breach.tick - Math.round(seconds * TICK_HZ)) as Tick } : n)) } }
    return { clip: unaskedEntities(level, b).find((e) => e.key === 'unasked:cold')!.clip, heard: unaskedMoments(level, b).map((m) => m.key) }
  }
  expect(after(null).clip).toBe('stunned')
  expect([0.2, 1.5, 6, 12, 15, 60].map((t) => after(t).clip)).toEqual(['stunned', 'idle', 'idle', 'idle', 'stunned', 'stunned'])
  expect(after(1).heard).toContain('unasked:wakes')
  expect(after(6).heard).not.toContain('unasked:wakes')
})

it.each([['high', 'diplodocus', 'unasked:grate'], ['safari', 'compy', 'unasked:thief'], ['townroad', 'stegosaurus', 'unasked:cold']] as const)('%s: who it was done for answers', (hall, by, key) => {
  const from = at(hall), { level } = from, heard = new Set<string>(), seen = new Set<string>()
  let a = goes(from, UNASKED.seconds[level.unasked!.what] + 0.2, { use: true }).act
  for (let t = 0; t < 12 * TICK_HZ; t++) {
    a = stepNight(a, IDLE_INPUT).act
    for (const m of unaskedMoments(level, a.breach)) if (m.cue.by !== undefined) heard.add(m.cue.by)
    for (const e of unaskedEntities(level, a.breach)) seen.add(e.key)
  }
  expect([...heard]).toContain(by)
  expect([...seen]).toContain(key)
})

it('where nobody has knocked back, the knocks come again in the hall of a later area, from a pipe he can stand before', () => {
  for (const area of ['hatchery', 'stables', 'high', 'safari', 'aviary', 'woods', 'townroad'] as const) {
    const { level: bare, breach: b0 } = hallOf(area), level = withHallPipe(bare, 1), p = level.hallPipe
    expect(withHallPipe(bare, 0).hallPipe, `${area}, the night's first`).toBeUndefined()
    expect(p, area).toBeDefined()
    const room = level.rooms![p!.zone]!, you = { x: p!.at.x + p!.front.x * 1, z: p!.at.z + p!.front.z * 1 }
    expect(clearBelow(room, you), `${area}: one can stand before it`).toBe(true)
    const after = (seconds: number, more: Partial<BreachState> = {}): BreachState => ({ ...b0, tick: (3000 + seconds * TICK_HZ) as Tick, withYou: [3, 1] as unknown as BreachState['withYou'], ...more, rooms: { ...b0.rooms!, zones: b0.rooms!.zones.map((z, i) => (i === p!.zone ? { ...z, enteredAt: 3000 as Tick } : z)) }, player: { ...b0.player, at: you, yaw: Math.atan2(p!.front.x, p!.front.z), underground: room.ways[0]!.id } })
    const knocks = [...Array(20 * TICK_HZ).keys()].flatMap((t) => pipeMoments(level, after(t / TICK_HZ)).map((m) => m.key))
    expect(new Set(knocks).size, `${area}: knocks`).toBe(3)
    expect(pipeAt(level, after(7 + 8.3)), area).not.toBeNull()
    expect(pipeAt(level, after(3)), area).toBeNull()
    // 646 (playtest far-11, 2026-12-27, a minute after them, three metres before it: "my hand does not rise"): it waits for him, from the first knocks on and for as long as he is there, and from as far off as that where he looks at it.
    const from = (out: number, seconds: number, turned = 0): string | undefined => {
      const b = after(7 + seconds), stood = { x: p!.at.x + p!.front.x * out, z: p!.at.z + p!.front.z * out }
      return usableOf(level, { ...b, hands: b.hands!, player: { ...b.player, at: stood, yaw: b.player.yaw + turned } })?.kind
    }
    for (const seconds of [2, 9, 60, 600]) expect([from(1, seconds), from(3, seconds)], `${area}, ${seconds} s after the first knock`).toEqual(['pipe', 'pipe'])
    expect(from(3, 60, Math.PI / 2), `${area}: he looks elsewhere`).not.toBe('pipe')
    expect(from(6, 60), area).not.toBe('pipe')
    // Most of the doors he may come in by have it in sight, and his man's lamp on it.
    // A hall with one door has it in sight where the hall is open there; the stables' looks along the drum.
    if (room.ways.length > 1) expect(doorsThatSee(room, p!) / room.ways.length, `${area}: seen from its doors`).toBeGreaterThan(0.6)
    expect(pipeEntities(level, after(0.5)).map((e) => e.variant), area).toEqual([5])
    // One that waits for him down a tunnel whose door stands open behind him does not take this one from him.
    const down = after(20), open = { ...down, rooms: { ...down.rooms!, below: { met: [], stood: [], at: 0, things: [{ way: 0, what: 'knock' as const, metres: 27, out: true }] } } }
    expect(pipeIn(level, open)?.hall, area).toBe(true)
    // Found on a leg before, nobody knocks here, and no pipe is his.
    expect(pipeIn(level, after(16, { pipe: { at: 0 as Tick, by: 3, away: true } })), area).toBeNull()
  }
}, 180_000)

// All four of them had said on the radio that they were there when far-11 stood before it: he who is near answers all the same.
it('whoever is near answers his knocks, whether he has been heard of or not', () => {
  const { level: bare, breach: b0 } = hallOf('stables'), level = withHallPipe(bare, 1), p = level.hallPipe!, room = level.rooms![p.zone]!
  let a: BreachAct = { ...hallOf('stables'), level, breach: { ...b0, opening: null, phase: 'crossing', armed: true, tick: 6000 as Tick, actors: b0.actors.map((x) => ({ ...x, mode: 'dead' as const })), withYou: [3, 1] as unknown as BreachState['withYou'], men: { since: 0 as Tick, calm: 0 as Tick, heard: [1, 3] },
    rooms: { ...b0.rooms!, zones: b0.rooms!.zones.map((z, i) => (i === p.zone ? { ...z, enteredAt: 3000 as Tick } : z)) }, player: { ...b0.player, at: { x: p.at.x + p.front.x * 3, z: p.at.z + p.front.z * 3 }, yaw: Math.atan2(p.front.x, p.front.z), inside: null, underground: room.ways[0]!.id } } }
  const said: number[] = []
  for (let t = 0; t < 6 * TICK_HZ; t++) { const r = stepNight(a, { ...IDLE_INPUT, use: t > 2 && t < 6 }); a = r.act; for (const e of r.events) if (e.kind === 'manHeard') said.push(e.by) }
  expect(said).toEqual([3])
}, 180_000)

it('the cliffs: at neither of the barred windows does his head go through', () => {
  const { level } = hallOf('aviary'), room = level.rooms!.find((r) => r.hall === 'aviary')!, at = (x: number, z: number) => hallPoint(room, { x, z })
  for (const s of [-1, 1]) for (const x of [NETS.bars.from + 0.3, (NETS.bars.from + NETS.bars.to) / 2, NETS.bars.to - 0.3]) {
    expect(clearBelow(room, at(s * x, 11.6)), `${s * x}, at the bars`).toBe(false)
    expect(clearBelow(room, at(s * x, 11.3)), `${s * x}, an arm's length off`).toBe(false)
  }
  expect(clearBelow(room, at(4.8, 10.8))).toBe(true)
})

it('the landing: the calf wakes, comes to the glass, and is heard at it', () => {
  const from = at('landing'), z = from.level.unasked!.zone!
  expect(slingNow(from.level, from.breach, z)).toBeNull()
  const done = goes(from, UNASKED.seconds.sling + 0.1, { use: true }).act
  let seen = done
  const heard = new Set<string>()
  for (let t = 0; t < 9 * TICK_HZ; t++) { seen = stepNight(seen).act; for (const m of unaskedMoments(seen.level, seen.breach)) heard.add(m.key.replace(/:\d+$/, '')) }
  expect(slingNow(seen.level, seen.breach, z)).toMatchObject({ clip: 'on' })
  for (const what of ['unasked:sighs', 'unasked:foot', 'unasked:there']) expect([...heard]).toContain(what)
})

it('the woods: who taps in the tree is let out, taps no more, and goes with him', () => {
  const from = at('woods'), room = from.level.rooms![from.level.unasked!.zone!]!
  const taps = (a: BreachAct): boolean => { let any = false, x = a; for (let t = 0; t < 7 * TICK_HZ; t++) { x = stepNight(x).act; any ||= unaskedMoments(x.level, x.breach).some((m) => m.key.startsWith('unasked:taps')) } return any }
  expect(taps(from)).toBe(true)
  let a = goes(from, UNASKED.seconds.hollow + 0.1, { use: true }).act
  expect(taps(a)).toBe(false)
  // He walks off round the trunk; it comes after him by the way he went, and through nothing.
  a = goes(a, 1, {}).act
  for (const yawDelta of [1.2, 0.5, 0.4]) a = goes(goes(a, 1 / TICK_HZ, { yawDelta }).act, 1.6, { moveZ: 1 }).act
  a = goes(a, 3, {}).act
  const small = a.breach.unasked!.small!
  expect(distance(small.at, a.breach.player.at)).toBeLessThan(UNASKED.chick.behind + 0.5)
  expect(distance(small.at, from.level.unasked!.at)).toBeGreaterThan(1)
  expect(clearBelow(room, small.at)).toBe(true)
  expect(unaskedEntities(a.level, a.breach).some((e) => e.key === 'unasked:chick')).toBe(true)
  // Playtest far-9, 2026-12-27: round the bend of a tunnel, seventy metres from its tree, it stood a step and a half from him and was neither drawn nor heard: "nothing, no peep. It hurt".
  const far = (d: number, behind: number): BreachAct => { const p = { x: from.level.unasked!.at.x + d, z: from.level.unasked!.at.z }; return { ...a, breach: { ...a.breach, player: { ...a.breach.player, at: p }, unasked: { ...a.breach.unasked!, small: { ...small, at: { x: p.x - behind, z: p.z } } } } } }
  const shown = (x: BreachAct): boolean => unaskedEntities(x.level, x.breach).some((e) => e.key === 'unasked:chick')
  const talks = (x: BreachAct): boolean => { for (let t = 0; t < 10 * TICK_HZ; t++) if (unaskedMoments(x.level, { ...x.breach, tick: (x.breach.tick + t) as typeof x.breach.tick }).some((m) => m.cue.sound === 'hall.peep')) return true; return false }
  expect([shown(far(75, 1.5)), talks(far(75, 1.5))], 'at his heel it is there, however far its tree').toEqual([true, true])
  expect(shown(far(150, 80)), 'left behind far off it is not').toBe(false)
})
