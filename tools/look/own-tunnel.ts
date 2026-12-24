// His glass tunnel at night (R351) as one meets it on foot, photographed on the built page: its gateway from outside, the way through it, what lives there coming to the pane, the glass struck,
// starred and gone, and what comes in. Each picture's line says what the frame costs, and what it would without the glass.
//   node tools/look/own-tunnel.ts <out dir> ['query'] [--lit] [--only far,gate,in,stand,run] [--at metres in, where he waits]
// `query`: whose zoo (src/game/running/ownNightPage.ts), with its `tunnel` and without its `cut`. The page is built first unless DRIVE_NO_BUILD=1.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { DinoHooks } from '../../src/contract/hooks.ts'
import type { GlassWay } from '../../src/contract/ownPark.ts'
import { alongGlass, beforePane, brokenBy } from '../../src/core/breach/tunnels.ts'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const after = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const out = resolve(args[0]!)
const query = args[1] && !args[1].startsWith('--') ? args[1] : 'day=run&seed=6&played=careful&days=9&tunnel=5'
const only = (after('--only') ?? 'far,gate,in,stand').split(','), waits = Number(after('--at') ?? 32)
type P2 = { readonly x: number; readonly z: number }
type P3 = P2 & { readonly y: number }
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
interface Near extends P2 { readonly kind: string; readonly mode: string; readonly pane: number | null; readonly through: boolean; readonly feet: number }
interface Now { readonly you: BreachAct['breach']['player']; readonly hurt: readonly number[]; readonly near: readonly Near[] }

await mkdir(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  page.on('pageerror', (e) => console.log('page error', e.message))
  await page.setViewportSize({ width: 1280, height: 720 })
  let n = 0, now!: Now
  const go = (input: Partial<FirstPersonInput>, ticks = 1): Promise<Now> => page.evaluate(({ input, ticks }) => {
    const d = (window as unknown as { __dino: DinoHooks }).__dino
    d.act({ hold: { moveX: 0, moveZ: 0, yawDelta: 0, pitchDelta: 0, use: false, crouch: false, sprint: false, map: false, ...input } })
    d.step(ticks / 30)
    const { breach: b } = d.state().game as BreachAct, off = (a: { at: P2 }): number => Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z)
    return { you: b.player, hurt: b.glass![0]!.hurt, near: b.actors.filter((a) => a.mode !== 'dead' && off(a) < 45).sort((a, c) => off(a) - off(c)).slice(0, 5).map((a) => ({ x: a.at.x, z: a.at.z, kind: a.kind, mode: a.mode, pane: a.atPane?.pane ?? null, through: a.through !== undefined, feet: a.feet ?? 0 })) }
  }, { input, ticks })
  const open = async (cut: string): Promise<GlassWay> => {
    await page.goto(`${url('index.html')}?headless=1&${query}&cut=${cut}`)
    await page.waitForFunction(() => (window as unknown as { __dino?: DinoHooks }).__dino?.ready === true, null, { timeout: 300_000 })
    await page.evaluate((lit) => void ((globalThis as { __fpLit?: boolean }).__fpLit = lit), args.includes('--lit'))
    // The first words over the picture go once the map has been up and down.
    for (const map of cut.startsWith('glass:-') || cut === 'glass' ? [false, true, false] : []) now = await go({ map }, map ? 3 : 40)
    now = await go({}, 2)
    return (await page.evaluate(() => (window as unknown as { __dino: DinoHooks }).__dino.state().game as BreachAct)).level.own!.glass![0]!
  }
  const shot = async (name: string): Promise<void> => {
    const file = `${String(n++).padStart(2, '0')}-${name}.png`
    await writeFile(join(out, file), await page.locator('canvas').first().screenshot())
    const cost = await page.evaluate(() => {
      const w = window as unknown as { __fpWithout?: readonly string[]; __fpCost?: () => { calls: number; triangles: number }; __dino: DinoHooks }
      const told = [[], ['tunnels']].map((without) => { w.__fpWithout = without; w.__dino.step(0); return w.__fpCost?.() ?? { calls: 0, triangles: 0 } })
      w.__fpWithout = []
      return told
    })
    console.log(file, `${cost[0]!.calls} calls ${cost[0]!.triangles} triangles, without the glass ${cost[1]!.calls} and ${cost[1]!.triangles};`, now.near.map((a) => `${a.kind} ${a.mode}${a.pane === null ? '' : ` at ${a.pane}`}${a.through ? ' in by the gap' : ''}`).join(', '))
  }
  const at = async (p: P3, ticks = 3, input: Partial<FirstPersonInput> = {}): Promise<void> => {
    const eye = (now.you.feet ?? 0) + 1.6, d = Math.hypot(p.x - now.you.at.x, p.z - now.you.at.z)
    await go({ yawDelta: wrap(Math.atan2(-(p.x - now.you.at.x), -(p.z - now.you.at.z)) - now.you.yaw), pitchDelta: Math.atan2(p.y - eye, d) - now.you.pitch, ...input })
    now = await go(input, ticks)
  }
  /** A place in it: beside the rails, where one walks. */
  const rib = (g: GlassWay, m: number, aside = 1.9): P3 => { const r = g.ribs.reduce((a, b) => (Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a)); return { x: r.at.x + r.right.x * aside, z: r.at.z + r.right.z * aside, y: r.y + 1.6 } }
  /** On through it as far as `to` metres in. */
  const on = async (g: GlassWay, to: number, input: Partial<FirstPersonInput>): Promise<void> => { for (let i = 0; i < 200 && alongGlass(g, now.you.at).m < to; i++) await at(rib(g, Math.min(g.long, alongGlass(g, now.you.at).m + 5)), 4, { moveZ: 1, ...input }) }

  if (only.includes('far')) { const g = await open('glass:-22'); await at(rib(g, 6)); await shot('from-afar'); const r = g.ribs[g.ribs.length >> 1]!; await at({ ...r.at, y: r.y + 3 }); await shot('its-side'); now = await go({ map: true }, 45); await shot('map') }
  if (only.includes('gate')) { const g = await open('glass:-7'); await at(rib(g, 12)); await shot('gate') }
  if (only.includes('in')) {
    const g = await open('glass:9')
    await at(rib(g, 24)); await shot('along')
    const p = beforePane(g, 6, 12); await at({ ...p, y: 1 }); await shot('out-by-the-side')
    await at({ ...rib(g, 13), y: 6 }); await shot('up')
  }
  for (const how of ['stand', 'run'] as const) if (only.includes(how)) {
    const g = await open('glass:3')
    await on(g, waits, how === 'run' ? { sprint: true } : {})
    let was = '', given = 0
    for (let i = 0; i < 260 && given < 3; i++) {
      const who = now.near.find((a) => a.through || a.pane !== null) ?? now.near[0]
      const broken = now.hurt.map(brokenBy).join('')
      if (who !== undefined) await at({ x: who.x, z: who.z, y: who.feet + 1.4 }, 5)
      else now = await go({}, 10)
      const s = `${broken}|${who?.pane ?? ''}|${who?.through}`
      if (who !== undefined && (who.pane !== null || who.through) && s !== was && Math.hypot(who.x - now.you.at.x, who.z - now.you.at.z) < 16) { was = s; await shot(`${how}-${i}-${who.kind}`) }
      if (broken.includes('3')) given++
    }
    await shot(`${how}-after`)
  }
})
