// Usage: node tools/look/trolley-frames.ts <out dir> <island seed> [--days 16] [--leg 1] [--happens ahead|dark|sacks|small|steam|heavy|phone] [--from door|ladder] [--tunnel N] [--walk] [--size 480x270] [--list]
// --takes: only how he gets hold of it, from behind it, beside it and in front of it (619).
// --tunnel: that one of the hall's instead of the longest. --walk: he goes by it on foot, looking back at it, and no farther.
// R384: a keepers' trolley ridden on the page. Takes the longest tunnel with rails of the hall of the island's area number --leg (0 the landing), stands him at one end of it, takes the bar, pushes, brakes
// before the end, and photographs what he sees on the way as <out>/<seed>-<happens>-<NN>-<what>.jpg. --list only says how long the tunnels of all its halls are, and which have rails. ISLES: the folder the islands
// are kept in (tools/play/ways.ts). DRIVE_NO_BUILD=1 serves the dist/ already built.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize } from 'node:v8'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cornerOf, railEnds, railed } from '../../src/core/breach/rails.ts'
import { alongTunnel, tunnelMetres } from '../../src/core/breach/tunnelHappens.ts'
import type { ZoneHatch } from '../../src/contract/room.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const [out = 'shots/trolley-frames', seed = '1'] = args, days = Number(flag('--days', '16')), leg = Number(flag('--leg', '1')), happens = flag('--happens', 'ahead'), from = flag('--from', 'door'), [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]
const file = `${process.env.ISLES}/${seed}-${days}.v8`, isle = process.env.ISLES && existsSync(file) ? (deserialize(readFileSync(file)) as Isle) : playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', days, { desk: 'good' }).isle
const journey = startJourney(isle)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const laid = (k: number): any => { const area = journey.areas[k]!; return layLeg(isle, { ...journey, areas: journey.areas, seen: journey.areas.slice(0, k + 1), done: journey.areas.slice(0, k), leg: { kind: 'area', area } } as never) }
if (args.includes('--list')) {
  journey.areas.forEach((area, k) => { const { level } = laid(k); for (const r of level.rooms) console.log(`${seed} ${area}: ${r.hatches.map((h: never) => `${Math.round(tunnelMetres(h))}${cornerOf(h) === null ? '' : 'c'}${railed(r, h) ? '*' : ''}`).join(' ')}`) })
  process.exit(0)
}
const act = laid(leg), room = act.level.rooms.at(-1)!, h = args.includes('--tunnel') ? (room.hatches as ZoneHatch[])[Number(flag('--tunnel', '0'))] : ([...room.hatches] as ZoneHatch[]).filter((x) => railed(room, x)).sort((x, y) => tunnelMetres(y) - tunnelMetres(x))[0]
if (h === undefined) throw new Error('no tunnel of this hall has rails')
const long = tunnelMetres(h), [first, last] = railEnds(h), metres = from === 'door' ? first - 2.6 : last + 2.6, at = alongTunnel(h, metres).at, to = alongTunnel(h, from === 'door' ? metres + 3 : metres - 3).at, b = act.breach
const way = from === 'door' ? 1 : -1, place = from === 'door' ? first + 0.5 : last - 0.5, left = way > 0 ? last - place : place - first
console.log(`${seed} ${journey.areas[leg]}: ${long.toFixed(0)} m${cornerOf(h) === null ? '' : `, a corner at ${cornerOf(h)!.metres.toFixed(0)}`}`)
const state = { ...act, breach: { ...b, tick: 6000, opening: null, phase: 'crossing', armed: true, map: { raisedSeconds: 0, circle: null, notes: [] }, player: { ...b.player, at, yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: -0.12, underground: h.pen, inside: null, jeep: undefined },
  rooms: { ...b.rooms, trolleys: [{ pen: h.pen, metres: place, pace: 0, way, rolled: 0 }], below: { ...(b.rooms.below ?? { met: [], stood: [], things: [] }), rode: ['ahead', 'dark', 'sacks', 'small', 'steam', 'heavy', 'phone'].filter((w) => w !== happens) } } } }
mkdirSync(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  writeFileSync(join(root, 'dist', 'look-states', 'trolley.json'), JSON.stringify(state))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/trolley.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  if (args.includes('--takes')) {
    // 619: his hand at its bar from two metres behind it, from beside it and from in front of it, and how he goes round to his place.
    for (const [name, m, aside] of [['behind', place - way * (0.85 + 1.9), 0], ['beside', place + way * 0.2, 0.62], ['before', place + way * (0.85 + 1.7), 0.3]] as const) {
      const { at: p, dir } = alongTunnel(h, m), mid = alongTunnel(h, place).at, stood = { x: p.x - dir.z * aside, z: p.z + dir.x * aside }
      writeFileSync(join(root, 'dist', 'look-states', 'trolley.json'), JSON.stringify({ ...state, breach: { ...state.breach, player: { ...state.breach.player, at: stood, yaw: Math.atan2(-(mid.x - stood.x), -(mid.z - stood.z)), pitch: -0.3 } } }))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/trolley.json&n=${name}`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      const go = (keys: object, ticks: number): Promise<void> => page.evaluate(([k, s]) => { window.__dino!.act({ hold: { moveZ: 0, use: false, ...(k as object) } } as never); for (let t = 0; t < (s as number); t++) window.__dino!.step(1 / 30) }, [keys, ticks] as const)
      const take = async (what: string): Promise<void> => void (await page.screenshot({ path: join(out, `takes-${name}-${what}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 }))
      await go({}, 25); await take('0-hand')
      await go({ use: true }, 3); await go({}, 12); await take('1-half')
      await go({}, 15); await take('2-one')
      // A second press, as he pressed it.
      await go({ use: true }, 3); await go({}, 20); await take('3-on')
    }
    return
  }
  let n = 0
  const shot = async (what: string): Promise<void> => void (await page.screenshot({ path: join(out, `${seed}-${happens}-${String(n++).padStart(2, '0')}-${what}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 }))
  const step = (keys: object, seconds: number): Promise<void> => page.evaluate(([k, s]) => { window.__dino!.act({ hold: { moveZ: 0, use: false, ...(k as object) } } as never); for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, [keys, seconds] as const)
  const now = () => page.evaluate(() => { const g = window.__dino!.state().game as never as { breach: { rooms: { ride?: object; trolleys: { metres: number; pace: number; happens?: { since?: number; over?: number } }[] } } }; return { ...g.breach.rooms.trolleys[0]!, rides: g.breach.rooms.ride !== undefined } })
  await step({}, 0.3); await shot('stands')
  if (args.includes('--walk')) {
    for (const k of [1, 2, 3]) { await step({ moveZ: 1 }, 0.6); await shot(`by-${k}`) }
    await page.evaluate(() => window.__dino!.act({ hold: { yawDelta: 2.6 } } as never)); await step({}, 0.2); await shot('back')
    return
  }
  await step({ moveZ: 1 }, 0.45); await step({}, 0.5); await shot('bar')
  await step({ use: true }, 0.1); await step({}, 0.7); await shot('board')
  if (!(await now()).rides) { console.log('he is not on it'); return }
  let since = -1, every = 0
  for (let t = 0; t < 90; t += 0.25) {
    const c = await now(), gone = way > 0 ? last - c.metres : c.metres - first, stops = (c.pace * c.pace) / 6.6 + 1.5
    if (gone < 1.2 || (t > 6 && c.pace === 0)) break
    await step({ moveZ: gone < stops ? -1 : 1 }, 0.25)
    if (c.happens?.since !== undefined && since < 0) since = t
    if (since >= 0 && t - since < 7 && Math.round((t - since) * 4) % 3 === 0) await shot(`has-${(t - since).toFixed(1)}`)
    else if (++every % 22 === 0) await shot(`${Math.round(c.metres)}m`)
  }
  await step({}, 0.4); await shot('end')
  await step({ use: true }, 0.1); await step({}, 0.4)
  const end = await now()
  console.log(`stood at ${end.metres.toFixed(1)} of ${long.toFixed(0)}, he is ${end.rides ? 'on' : 'off'} it`)
})
