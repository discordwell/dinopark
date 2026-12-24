// What the player built for pleasure as it stands at night (R287), photographed on the built page: one picture of each kind of piece, a few steps
// off, as the eye has it, and any other place asked for.
//   node tools/look/own-night.ts <out dir> ['query'] [--only hedge,statue] [--lit] [--at name:x,z,degrees[,height[,pitch]] ...] [--off 8] [--walks 6]
// `query` is the address's (src/game/running/ownNightPage.ts); without one, seed 5's zoo with all of the garden. `--lit` lights everything evenly.
// The page is built first unless DRIVE_NO_BUILD=1.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { DinoHooks } from '../../src/contract/hooks.ts'
import type { LandLevel } from '../../src/contract/land.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const after = (name: string): string[] => args.flatMap((a, i) => (a === name ? [args[i + 1]!] : []))
const out = resolve(args[0]!)
const query = args[1] && !args[1].startsWith('--') ? args[1] : 'day=run&seed=5&played=careful&days=9&lines=good&gardens=full&cut=door'
const only = after('--only')[0]?.split(',') ?? null
const off = Number(after('--off')[0] ?? 8)
type Eye = { name: string; x: number; z: number; y: number; yaw: number; pitch: number }

await mkdir(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  page.on('pageerror', (e) => console.log('page error', e.message))
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(`${url('index.html')}?headless=1&${query}`)
  await page.waitForFunction(() => (window as unknown as { __dino?: DinoHooks }).__dino?.ready === true, null, { timeout: 300_000 })
  await page.evaluate((lit) => { (globalThis as { __fpLit?: boolean }).__fpLit = lit; (window as unknown as { __dino: DinoHooks }).__dino.step(0.3) }, args.includes('--lit'))
  const eyes: Eye[] = await page.evaluate(({ only, off }) => {
    const g = (window as unknown as { __dino: DinoHooks }).__dino.state().game
    if (g.act !== 'breach') return []
    const seen = new Set<string>(), list: Eye[] = []
    for (const p of g.level.own?.pieces ?? []) {
      const kind = p.kind + (p.broken ? '-torn' : '') + (p.kind === 'fountain' && !p.runs ? '-dry' : '')
      if (seen.has(kind) || (only !== null && !only.includes(p.kind))) continue
      seen.add(kind)
      const a = { south: 0, east: 1.5708, north: 3.1416, west: -1.5708 }[p.turn] + 0.45, far = p.kind === 'statue' || p.kind === 'fountain' || p.kind === 'arch' ? off * 1.5 : p.kind === 'roof' ? off * 2 : off
      list.push({ name: kind, x: p.x + Math.sin(a) * far, z: p.z + Math.cos(a) * far, y: p.y + 1.65, yaw: a, pitch: p.kind === 'statue' ? 0.12 : 0 })
    }
    return list
  }, { only, off })
  // `--walks N`: a few steps before the platforms of the first N pens whose looks go out over their walks, and where they meet the next.
  const walks = Number(after('--walks')[0] ?? 0)
  if (walks > 0) eyes.push(...await page.evaluate((n) => {
    const g = (window as unknown as { __dino: DinoHooks }).__dino.state().game
    if (g.act !== 'breach') return []
    const { corners, pens } = g.park, near = (corners?.pens ?? []).slice(0, n)
    return near.flatMap((c) => {
      const pen = pens.find((p) => p.id === c.pen)!, cells = corners!.walk.filter((w) => w.edge > 0 && Math.max(Math.abs((w.cell % 30) - (pen.corner % 30) - 1), Math.abs(Math.floor(w.cell / 30) - Math.floor(pen.corner / 30) - 1)) < 4)
      return cells.filter((w) => w.joins === 5 || w.joins === 10).slice(0, 1).map((w) => ({ name: `walk-${pen.id}`, x: ((w.cell % 30) + 0.5) * 24 - (w.joins === 10 ? 11 : 0), z: (Math.floor(w.cell / 30) + 0.5) * 24 + (w.joins === 5 ? 11 : 0), y: 1.65, yaw: w.joins === 10 ? -Math.PI / 2 : 0, pitch: -0.16 }))
    })
  }, walks))
  if (walks > 0) {
    // On the ground of the night's land.
    const ground = groundOf(await page.evaluate(() => { const g = (window as unknown as { __dino: DinoHooks }).__dino.state().game; return g.act === 'breach' ? g.level.land! : null }) as LandLevel)
    for (const e of eyes) if (e.name.startsWith('walk-')) e.y = surfaceAt(ground, e.x, e.z) + 1.65
  }
  for (const a of after('--at')) {
    const [name, rest] = a.split(':') as [string, string], [x, z, deg, y = 1.65, pitch = 0] = rest.split(',').map(Number)
    eyes.push({ name, x: x!, z: z!, y, yaw: (-deg! * Math.PI) / 180, pitch })
  }
  for (const e of eyes) {
    await page.evaluate((eye) => { (window as unknown as { __fpEye?: unknown }).__fpEye = eye; for (let i = 0; i < 3; i++) (window as unknown as { __dino: DinoHooks }).__dino.step(1 / 30) }, e)
    await writeFile(join(out, `${e.name}.png`), await page.locator('canvas').first().screenshot())
    console.log(e.name, e.x.toFixed(1), e.z.toFixed(1))
  }
})
