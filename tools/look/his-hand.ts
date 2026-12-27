// Usage: node tools/look/his-hand.ts <out dir> [--seed 3] [--days 14] [--size 480x270] [--only telephone,tap,gramophone,gate,card,roll,loads,bandage,trolley]
// What his hand does on the night's roads and in the hall under the town road (558, 560, 568, 570, 585, 587, 594, 602, 624): the telephone before and hung up, the tap running and shut, the gramophone wound, a great gate's
// lamp before its leaves move, his card in the time clock and in its rack, the bandage off a jeep's seat in his palm, his cylinder open at the wheel, the last pull of a bandage, a trolley's number. ISLES: the folder the islands are kept in. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import type { LeftKind } from '../../src/contract/journey.ts'
import type { ZoneRoom } from '../../src/contract/room.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { clockIn } from '../../src/core/breach/behindHim.ts'
import { fromGateFrame } from '../../src/core/breach/gateLeave.ts'
import { railed } from '../../src/core/breach/rails.ts'
import { alongTunnel, tunnelMetres } from '../../src/core/breach/tunnelHappens.ts'
import { JEEP } from '../../src/core/data/journey.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { onJeep } from '../../src/core/journey/jeep.ts'
import { layLeg, onToLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const out = args[0] ?? 'shots/his-hand', seed = Number(flag('--seed', '3')), days = Number(flag('--days', '14')), only = flag('--only', 'telephone,tap,gramophone,gate,card,roll').split(','), [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]
const file = `${process.env.ISLES}/${seed}-${days}.v8`, isle = process.env.ISLES && existsSync(file) ? (deserialize(readFileSync(file)) as Isle) : playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
const first = layLeg(isle, startJourney(isle)), TICK = 6000
/** The first leg from the landing on that is a road. */
const road = [1, 2, 3].map((leg) => onToLeg(isle, first, leg)).find((a) => a.level.road !== undefined)!
const withRoad = isle.areas.some((a) => a.id === 'townroad') || areaOf(isle, 'townroad') !== undefined ? isle : { ...isle, areas: [...isle.areas, newArea(seed, 'townroad', 0)] }
const under = ((j) => layLeg(withRoad, { ...j, areas: ['landing', 'townroad'], seen: ['landing', 'townroad'], done: ['landing'], leg: { kind: 'area', area: 'townroad' } } as never))(startJourney(withRoad)) as BreachAct
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
/** Him at `at` in that night, his look `yaw` and `pitch`, everything dead that could mind him. */
const stands = (act: BreachAct, at: Vec2, yaw: number, pitch: number, more: object = {}, you: object = {}): object => ({ ...act, breach: { ...act.breach, tick: TICK, opening: null, phase: 'crossing', armed: true, map: { raisedSeconds: 0, circle: null, notes: [] },
  actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead', at: { x: -400, z: -400 } })), player: { ...act.breach.player, at, feet: groundAt(act.level, at), yaw, pitch, underground: null, inside: null, jeep: undefined, ...you }, ...more } })
interface Scene { readonly state: object; readonly keys?: object; readonly press?: number; readonly at: readonly number[] }
const left = (kind: LeftKind, press: number, at: readonly number[]): Scene => {
  const i = road.level.finds!.findIndex((f) => f.kind !== 'brood'), f = road.level.finds![i]!, by = { x: f.at.x + 1.15 * Math.sin(f.facing), z: f.at.z + 1.15 * Math.cos(f.facing) }
  const act = { ...road, level: { ...road.level, finds: road.level.finds!.map((x, k) => (k === i ? { ...x, kind } : x)) } }
  return { state: stands(act, by, yawTo(by, f.at), kind === 'telephone' ? -0.32 : -0.55, { stopped: kind === 'gramophone' ? i : -1 }), press, at }
}
const scenes: Readonly<Record<string, () => Scene>> = {
  telephone: () => left('telephone', 0.1, [0, 1.2]),
  tap: () => left('tap', 0.1, [0, 0.6]),
  gramophone: () => left('gramophone', 3.6, [0, 1.1, 5]),
  gate: () => {
    const way = first.level.way!, at = fromGateFrame(way, 0.4, 13), b = first.breach
    return { state: stands(first, at, way.town.gate.yaw + Math.PI, 0.08, { mapNight: { ...b.mapNight!, armedAt: TICK - 60, gateUnlocked: TICK - 30 }, relaysOn: b.relaysOn.map(() => true) }), at: [0.3, 0.9, 3.2] }
  },
  card: () => {
    const z = under.level.rooms!.length - 1, room = under.level.rooms![z]! as ZoneRoom, clock = clockIn(room)!, at = { x: clock.at.x + 1.45 * clock.front.x, z: clock.at.z + 1.45 * clock.front.z }
    return { state: stands(under, at, Math.atan2(clock.front.x, clock.front.z), -0.12, {}, { underground: room.hatches[0]!.pen, feet: undefined }), press: 0.1, at: [0, 0.6, 1.2, 2.2] }
  },
  roll: () => {
    const { took: _t, ...n } = road.breach.jeeps![0]!, seat = onJeep(n, JEEP.seat), { roll: _r, took: _k, ...own } = road.breach.hands!
    return { state: stands(road, seat, n.yaw, -0.1, { jeeps: road.breach.jeeps!.map((x, i) => (i === 0 ? { ...n, shells: true } : x)), hands: own }, { jeep: { id: 0, since: TICK - 60, door: seat } }), at: [0.3, 0.7, 1.1] }
  },
  loads: () => {
    const n = road.breach.jeeps![0]!, seat = onJeep(n, JEEP.seat), chambers = ['live', 'live', 'live', 'spent', 'spent', 'empty']
    return { state: stands(road, seat, n.yaw, -0.1, { rounds: 3, jeeps: road.breach.jeeps!.map((x, i) => (i === 0 ? { ...n, took: true, shells: true } : x)), hands: { ...road.breach.hands!, loose: 2, chambers, open: 0 } }, { jeep: { id: 0, since: 0, door: seat } }), keys: { open: true }, press: 2.4, at: [1, 2.2] }
  },
  bandage: () => {
    const f = road.level.finds!.find((x) => x.kind !== 'brood')!, by = { x: f.at.x + 4 * Math.sin(f.facing), z: f.at.z + 4 * Math.cos(f.facing) }
    return { state: stands(road, by, f.facing, -0.1, { hurt: { at: TICK - 900, by: 'fall' }, hands: { ...road.breach.hands!, roll: true, nearly: true } }), press: 1.7, at: [0, 1.2, 2.8] }
  },
  trolley: () => {
    const act = [first, under].find((a) => a.level.rooms!.some((r) => r.hall !== undefined && r.hatches.some((h) => railed(r, h) && tunnelMetres(h) > 40)))!, z = act.level.rooms!.findIndex((r) => r.hall !== undefined && r.hatches.some((h) => railed(r, h) && tunnelMetres(h) > 40))
    const room = act.level.rooms![z]! as ZoneRoom, hatch = room.hatches.findIndex((h) => railed(room, h) && tunnelMetres(h) > 40), h = room.hatches[hatch]!, stand = alongTunnel(h, 20), him = alongTunnel(h, 17.2)
    const rooms = { ...act.breach.rooms!, trolleys: [{ pen: h.pen, metres: 20, pace: 0, way: 1, rolled: 0 }], below: { met: [], stood: [], things: [], at: hatch } }
    return { state: stands(act, him.at, yawTo(him.at, stand.at), -0.38, { rooms }, { underground: h.pen, feet: undefined }), at: [0.2] }
  },
}
mkdirSync(out, { recursive: true })
await driveBuild(3800, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  const step = (keys: object, seconds: number): Promise<void> => page.evaluate(([k, s]) => { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, yawDelta: 0, ...(k as object) } } as never); for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, [keys, seconds] as const)
  for (const name of only) {
    const { state, press = 0, keys = { use: true }, at } = scenes[name]!()
    writeFileSync(join(root, 'dist', 'look-states', 'his-hand.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/his-hand.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    await step({}, name === 'gate' ? 1 / 30 : 0.4)
    let t = 0
    for (const until of at) {
      while (t < until - 1e-6) { const next = Math.min(until, t < press ? press : until); await step(t < press ? keys : {}, next - t); t = next }
      await page.screenshot({ path: join(out, `${name}-${String(Math.round(until * 100)).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    }
    console.log(`${name}: done`)
  }
})
