// Usage: node tools/look/hall-chest.ts <out dir> <island seed> [--days 16] [--leg 0] [--size 480x270] [--well 1: not hurt]
// The cupboard in a keepers' hall on the page (src/core/breach/keeperChest.ts): seen from across the hall, from before it, its three parts opened one after another by his own hand, what is in them taken,
// and the dressing out of its tin; in the landing's hall the medicine rack as well. ISLES: the folder the islands are kept in. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import type { ZoneRoom } from '../../src/contract/room.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { chestOf, onChest } from '../../src/core/breach/keeperChest.ts'
import { furnitureOf } from '../../src/core/breach/roomFurniture.ts'
import { CHEST } from '../../src/core/data/keeperChest.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const [out = 'shots/hall-chest', seed = '1'] = args, days = Number(flag('--days', '16')), leg = Number(flag('--leg', '0')), [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]
const file = `${process.env.ISLES}/${seed}-${days}.v8`, isle = process.env.ISLES && existsSync(file) ? (deserialize(readFileSync(file)) as Isle) : playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', days, { desk: 'good' }).isle
const journey = startJourney(isle), area = journey.areas[leg]!
const act = layLeg(isle, { ...journey, seen: journey.areas.slice(0, leg + 1), done: journey.areas.slice(0, leg), leg: { kind: 'area', area } } as never) as BreachAct
const room = act.level.rooms!.at(-1)! as ZoneRoom, chest = chestOf(room), rack = furnitureOf(room).find((f) => f.kind === 'rack'), b = act.breach
if (chest === undefined) throw new Error('no cupboard in this hall')
/** Him before a piece, `x` along it and `z` out, hurt and with no roll. */
const stands = (by: typeof chest, x: number, z: number, pitch: number): object => ({ ...act, breach: { ...b, tick: 6000, opening: null, phase: 'crossing', armed: true, ...(flag('--well', '') === '' ? { hurt: { at: 5000, by: 'fall' } } : {}), map: { raisedSeconds: 0, circle: null, notes: [] },
  hands: { ...b.hands!, roll: undefined, tried: [] }, player: { ...b.player, at: onChest(by, x, z), yaw: Math.atan2(by.front.x, by.front.z), pitch, underground: room.hatches[0]!.pen, inside: null, jeep: undefined } } })
mkdirSync(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  let n = 0
  const shot = async (what: string): Promise<void> => void (await page.screenshot({ path: join(out, `${seed}-${area}-${String(n++).padStart(2, '0')}-${what}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 }))
  const step = (keys: object, seconds: number): Promise<void> => page.evaluate(([k, s]) => { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, ...(k as object) } } as never); for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, [keys, seconds] as const)
  const open = async (state: object): Promise<void> => {
    writeFileSync(join(root, 'dist', 'look-states', 'chest.json'), JSON.stringify(state))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/chest.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await step({}, 0.4)
  }
  const now = () => page.evaluate((zone) => { const g = window.__dino!.state().game as never as { breach: { hands: { roll?: true; loose: number; binding?: number }; hurt?: object; rooms: { zones: { opened?: unknown[] }[] } } }; return { opened: g.breach.rooms.zones[zone]!.opened?.length ?? 0, loose: g.breach.hands.loose, roll: g.breach.hands.roll === true } }, act.level.rooms!.length - 1)
  await open(stands(chest, 0.4, 5.5, -0.08)); await shot('across')
  const board = furnitureOf(room).find((f) => f.kind === 'board')
  if (board !== undefined) { await open(stands(board, 0, 3.4, 0.12)); await shot('board') }
  await open(stands(chest, CHEST.opens[0].x, 1.35, -0.2)); await shot('before')
  for (const [i, part] of CHEST.opens.entries()) {
    await open(stands(chest, part.x, 1.35, i === 0 ? -0.25 : -0.55)); await shot(`${part.what}-${i}-hand`)
    await step({ use: true }, 0.1); await step({}, 0.35); await shot(`${part.what}-${i}-opens`)
    await step({}, 0.9); await shot(`${part.what}-${i}-open`)
    await step({ pitchDelta: -0.03 }, 0.4); await shot(`${part.what}-${i}-in`); await step({ pitchDelta: 0.03 }, 0.4)
    const was = await now()
    await step({ use: true }, 0.1); await step({}, 0.6)
    const is = await now()
    console.log(`${area} ${part.what} ${i}: opened ${was.opened}, cartridges ${was.loose} to ${is.loose}`)
    if (is.loose > was.loose) await shot(`${part.what}-${i}-taken`)
  }
  for (const [name, by, x] of [['tin', chest, CHEST.tin.x], ...(rack === undefined ? [] : [['rack', rack, CHEST.rack.x]] as const)] as const) {
    await open(stands(by, x, 1.35, -0.5)); await shot(`${name}-hand`)
    await step({ use: true }, 0.1); await step({}, 0.5); await shot(`${name}-taken`)
    console.log(`${area} ${name}: he has a roll ${(await now()).roll}`)
  }
})
