// The night's one ride (R294) as the eye of whoever rides has it, photographed on the built page: the lever, the cabin that comes, and the way over.
//   node tools/look/own-ride.ts <out dir> ['query'] [--lit] [--every 12] [--crouch] [--secs 200]
// `query` stands him at a lever (src/game/running/ownNightPage.ts, `cut=x,z,degrees,metres up`). Every `--every` seconds of the way over he looks out over each side in turn, and
// once from below its side. The page is built first unless DRIVE_NO_BUILD=1.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { DinoHooks } from '../../src/contract/hooks.ts'
import { cabinSpot } from '../../src/core/breach/cableways.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const after = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const out = resolve(args[0]!)
const query = args[1] && !args[1].startsWith('--') ? args[1] : 'day=run&seed=5&played=careful&days=9&lines=good&gardens=full&cut=51.6,411.6,135,5.2'
const every = Number(after('--every') ?? 12), secs = Number(after('--secs') ?? 200), crouch = args.includes('--crouch')
type P2 = { x: number; z: number }
const toward = (a: P2, b: P2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

await mkdir(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  page.on('pageerror', (e) => console.log('page error', e.message))
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(`${url('index.html')}?headless=1&${query}`)
  await page.waitForFunction(() => (window as unknown as { __dino?: DinoHooks }).__dino?.ready === true, null, { timeout: 300_000 })
  await page.evaluate((lit) => void ((globalThis as { __fpLit?: boolean }).__fpLit = lit), args.includes('--lit'))
  let time = 0, n = 0
  const level = (await page.evaluate(() => (window as unknown as { __dino: DinoHooks }).__dino.state().game as BreachAct)).level
  type Now = { you: BreachAct['breach']['player']; cables: NonNullable<BreachAct['breach']['cables']>; near: P2 | null }
  const go = async (input: Partial<FirstPersonInput>, ticks = 1): Promise<Now> => {
    time += ticks / 30
    return page.evaluate(({ input, ticks }) => {
      const d = (window as unknown as { __dino: DinoHooks }).__dino
      d.act({ hold: { moveX: 0, moveZ: 0, yawDelta: 0, pitchDelta: 0, use: false, crouch: false, ...input } })
      d.step(ticks / 30)
      const g = d.state().game as BreachAct
      const you = g.breach.player, off = (a: { at: P2 }): number => Math.hypot(a.at.x - you.at.x, a.at.z - you.at.z)
      const near = g.breach.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && off(a) < 26).sort((a, b) => off(a) - off(b))[0]
      return { you, cables: g.breach.cables!, near: near === undefined ? null : near.at }
    }, { input, ticks })
  }
  const shot = async (name: string): Promise<void> => {
    await writeFile(join(out, `${String(n++).padStart(2, '0')}-${name}.png`), await page.locator('canvas').first().screenshot())
    console.log(time.toFixed(1), name)
  }
  let now = await go({}, 5)
  const look = async (yaw: number, pitch: number, low: boolean, name: string): Promise<void> => {
    await go({ yawDelta: wrap(yaw - now.you.yaw), pitchDelta: pitch - now.you.pitch, crouch: low })
    now = await go({ crouch: low }, 12)
    await shot(name)
  }
  const line = level.own!.lines!.map((c, i) => ({ i, d: Math.min(...c.stations.map((s) => distance(s.at, now.you.at))) })).sort((a, b) => a.d - b.d)[0]!.i, c = level.own!.lines![line]!
  await shot('lever')
  await go({ use: true }, 1)
  now = await go({ use: true }, 50)
  await shot('pull')
  for (let i = 0; i < 12 && now.cables[line]!.phase === 'still'; i++) now = await go({ use: true }, 10)
  await shot('horn')
  const cab = (): ReturnType<typeof cabinSpot> => cabinSpot(c, now.cables[line]!.run, now.cables[line]!.cabin)
  for (let i = 0; i < 400 && now.cables[line]!.phase !== 'waits'; i++) {
    now = await go({ yawDelta: wrap(toward(now.you.at, cab()) - now.you.yaw), pitchDelta: -0.05 - now.you.pitch })
    now = await go({}, 14)
    const d = distance(cab(), now.you.at)
    if (d < 60 && i % 8 === 0) await shot(`comes-${d.toFixed(0)}`)
  }
  await go({ yawDelta: wrap(toward(now.you.at, cab()) - now.you.yaw), pitchDelta: -0.1 - now.you.pitch }); now = await go({}, 30)
  await shot('stands')
  for (let i = 0; i < 200 && now.you.up === undefined; i++) {
    const at = cab(), door = { x: at.x + Math.cos(at.facing) * 1.7, z: at.z - Math.sin(at.facing) * 1.7 }
    now = await go({ moveZ: 1, yawDelta: wrap(toward(now.you.at, distance(now.you.at, door) > 0.4 && distance(now.you.at, at) > 1.6 ? door : at) - now.you.yaw) }, 1)
  }
  await go({ moveZ: 1 }, 8)
  let k = 0, said = ''
  for (let t = 0; t < secs * 30 && now.you.up?.on === 'cabin'; t += every * 30) {
    const phase = now.cables[line]!.phase, f = now.you.up.facing
    if (phase === 'waits' && now.cables[line]!.came === true) break
    if (phase !== said) { said = phase; await look(f + Math.PI, 0, crouch, `${phase}-on`) }
    // Out over one side after another, and the last from down behind it.
    if (now.near !== null) { await go({ yawDelta: wrap(toward(now.you.at, now.near) - now.you.yaw), moveZ: 1, crouch: crouch }); now = await go({ moveZ: 1, crouch }, 12) }
    if (now.near !== null) await look(toward(now.you.at, now.near), -Math.atan2(now.you.feet! + 1.2, distance(now.you.at, now.near)), false, `${phase}-below-${distance(now.you.at, now.near).toFixed(0)}`)
    const turn = [[f + Math.PI, -0.12, false, 'ahead'], [f - Math.PI / 2, -0.45, false, 'over'], [f + Math.PI / 2, -0.35, false, 'far'], [f - Math.PI / 2, 0.15, true, 'low']][k++ % 4] as [number, number, boolean, string]
    await look(turn[0], turn[1], turn[2] || crouch, `${phase}-${turn[3]}`)
    for (let i = 0; i < every * 2 && (now.cables[line]!.phase === phase || i < 2); i++) now = await go({ crouch: turn[2] || crouch }, 15)
  }
  await go({}, 20)
  await look(cab().facing - Math.PI / 2, -0.15, false, 'there')
})
