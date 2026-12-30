// Usage: node tools/look/by-hand.ts <out dir> <island seed> [--days 16] [--leg 0] [--size 480x270] [--only plate,back,handle,lid,gate]
// What he works with his hand on the way down and up (540 to 545): the plate of a steel door below, from the hall and from its tunnel; a hatch's handle, its lid and the first way down its shaft; the leaf of a keepers' gate he
// walks into. ISLES: the folder the islands are kept in. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import type { ZoneRoom } from '../../src/contract/room.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { tunnelLegs, onFoot } from '../../src/core/breach/roomPlace.ts'
import { add, distance, scale, sub, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const [out = 'shots/by-hand', seed = '1'] = args, days = Number(flag('--days', '16')), leg = Number(flag('--leg', '0')), only = flag('--only', 'plate,back,handle,lid,gate').split(','), [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]
const file = `${process.env.ISLES}/${seed}-${days}.v8`, isle = process.env.ISLES && existsSync(file) ? (deserialize(readFileSync(file)) as Isle) : playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', days, { desk: 'good' }).isle
const journey = startJourney(isle), area = journey.areas[leg]!
const act = layLeg(isle, { ...journey, seen: journey.areas.slice(0, leg + 1), done: journey.areas.slice(0, leg), leg: { kind: 'area', area } } as never) as BreachAct
const { level, breach: b } = act, zone = level.rooms!.length - 1, room = level.rooms![zone]! as ZoneRoom, TICK = 6000
const doors = room.pens.map((h, i) => ({ h, i })).filter(({ h }) => h.own === undefined)
const door = doors[0]!, [mouth, on] = tunnelLegs(door.h)[0]!, into = scale(sub(on, mouth), 1 / distance(on, mouth))
const pen = doors.find(({ h }) => h.stall === undefined && h.hold !== 'out') ?? door
const unit = (d: Vec2): Vec2 => scale(d, 1 / Math.max(1e-6, distance(d, { x: 0, z: 0 })))
/** Him at `at` looking along `way`, everything dead that could mind him. */
const stands = (at: Vec2, way: Vec2, pitch: number, below: number | null, rooms: object = {}): object => ({ ...act, breach: { ...b, tick: TICK, opening: null, phase: 'crossing', armed: true, map: { raisedSeconds: 0, circle: null, notes: [] },
  actors: b.actors.map((a) => ({ ...a, mode: 'dead' })), rooms: { ...b.rooms!, ...rooms },
  player: { ...b.player, at, feet: below === null ? groundAt(level, at) : undefined, yaw: Math.atan2(-way.x, -way.z), pitch, underground: below, inside: null, jeep: undefined } } })
const ajar = { zones: b.rooms!.zones.map((n, z) => (z !== zone ? n : { ...n, wheels: n.wheels.map((w, i) => (i === pen.i ? 99 : w)), hatches: n.pens.map((x, i) => (i === pen.i ? { state: 'ajar', since: TICK - 60 } : x)) })) }
const { h } = pen, front = unit(sub(h.gate.at, h.gate.inside)), out_ = unit(sub(onFoot(h).outside, h.gate.inside))
const scenes: Readonly<Record<string, { readonly state: object; readonly keys: object; readonly first?: object; readonly at: readonly number[] }>> = {
  plate: { state: stands(add(mouth, scale(into, -2.2)), into, -0.05, door.h.pen), keys: { moveZ: 1 }, at: [0.35, 0.7, 1.1, 1.5, 1.8, 2.1] },
  back: { state: stands(add(mouth, scale(into, 2.6)), scale(into, -1), -0.05, door.h.pen), keys: { moveZ: 1 }, at: [0.8, 1.6] },
  handle: { state: stands(add(h.gate.inside, scale(front, 1.75)), scale(front, -1), -0.55, null), keys: { use: true }, at: [0.03, 0.5, 1.2, 2.2, 3.1] },
  lid: { state: stands(add(h.gate.inside, scale(front, 1.75)), scale(front, -1), -0.25, null, ajar), first: { use: true }, keys: {}, at: [0.1, 0.35, 0.65, 0.85, 1.05, 1.5, 2.3, 3.1, 3.7, 4.7] },
  gate: { state: stands(add(h.gate.at, scale(out_, 0.95)), scale(out_, -1), -0.1, null), keys: { moveZ: 1 }, at: [0, 0.2, 0.3, 0.4, 1.2] },
}
mkdirSync(out, { recursive: true })
await driveBuild(3700, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  const step = (keys: object, seconds: number): Promise<void> => page.evaluate(([k, s]) => { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, yawDelta: 0, pitchDelta: 0, ...(k as object) } } as never); for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, [keys, seconds] as const)
  for (const [name, { state, keys, first, at }] of Object.entries(scenes)) {
    if (!only.includes(name)) continue
    writeFileSync(join(root, 'dist', 'look-states', 'by-hand.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/by-hand.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    await step({}, 0.3)
    let t = 0
    if (first !== undefined) { await step(first, 1 / 30); t = 1 / 30 }
    for (const until of at) {
      // On the ladder he looks down it, as whoever has wet palms.
      if (until > t) await step(name === 'lid' && until > 1.6 && until < 3.5 ? { ...keys, pitchDelta: -0.03 } : keys, until - t)
      t = Math.max(t, until)
      const did = await page.evaluate((k) => {
        const s = (window.__dino!.state().game as never as { breach: { player: { at: { x: number; z: number }; underground: number | null }; rooms: { move?: { kind: string; first?: true }; doors?: number[]; plates?: number[] } } }).breach
        return `${s.player.underground === null ? 'above' : 'below'}${s.rooms.move === undefined ? '' : `-${s.rooms.move.kind}${s.rooms.move.first ? '-first' : ''}`}-p${Math.round(100 * (s.rooms.plates?.[k] ?? 0))}-u${Math.round(100 * (s.rooms.doors?.[k] ?? 0))}`
      }, door.i)
      await page.screenshot({ path: join(out, `${name}-${String(Math.round(until * 100)).padStart(3, '0')}-${did}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    }
    console.log(`${seed} ${area} ${name}: done`)
  }
})
