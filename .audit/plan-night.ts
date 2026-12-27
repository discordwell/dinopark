// A resort's name by night: over its door from 22, 12 and 6 metres, and on the printed map: node .audit/plan-night.ts OUT ['seed=5&days=16'] [LEG]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { TICK_HZ, TICK_SECONDS } from '../src/core/data/scale.ts'
import { placed, planOf } from '../src/level/built.ts'
import { installStepClock } from '../tools/proof/stepClock.ts'
import { driveBuild } from '../tools/drive.ts'

const [, , out = 'shots/night', query = 'seed=5&days=16', leg = '0'] = process.argv
mkdirSync(out, { recursive: true })
await driveBuild(2400, async (page, url) => {
  await page.setViewportSize({ width: 960, height: 600 })
  await page.addInitScript(installStepClock, TICK_SECONDS * 1000)
  await page.goto(url(`index.html?areas=1&${query}&cut=landing&journey=1&attack=door&leg=${leg}`))
  await page.waitForLoadState('networkidle')
  const run = (ticks: number): Promise<void> => page.evaluate(([n, unseen]) => (window as any).__handClock.run(n!, unseen), [ticks, ticks - 1])
  await run(2)
  for (let i = 0; i < 40 && !(await page.evaluate(() => document.pointerLockElement !== null)); i++) {
    await page.waitForTimeout(500)
    await page.mouse.click(480, 300)
    await page.evaluate(() => (window as any).__handClock.settle())
    await run(2)
  }
  await run(4 * TICK_HZ)
  const it = await page.evaluate(() => { const g = (window as any).__dino.state().game; return g.act !== 'breach' ? null : { houses: g.level.houses?.houses ?? [], names: g.level.paper?.buildings.map((b: any) => `${b.key} ${b.heart?.name ?? ''}`) } }) as { houses: any[]; names: string[] } | null
  console.log(JSON.stringify(it?.names), JSON.stringify(it?.houses.filter((h) => h.name)))
  let n = 40
  const face = await page.evaluate(() => (window as any).__fpMapFace?.() ?? null) as string | null
  if (face) writeFileSync(join(out, `${n}-map.${face.startsWith('data:image/png') ? 'png' : 'jpg'}`), Buffer.from(face.slice(face.indexOf(',') + 1), 'base64'))
  for (const h of (it?.houses ?? []).filter((x) => x.name && planOf(x).board)) {
    const board = planOf(h).board!, at = placed(h, board.at)
    for (const far of [22, 12, 6]) {
      const from = placed(h, { x: board.at.x + 2, z: board.at.z + far })
      await page.evaluate((e) => { const w = window as any; w.__fpEye = e; w.__fpNoHeld = true }, { x: from.x, z: from.z, y: 1.65, yaw: Math.atan2(-(at.x - from.x), -(at.z - from.z)), pitch: Math.atan2(board.y - 1.65, far) * 0.8 })
      await run(4)
      const f = `${++n}-door-${String(h.name).replace(/\W+/g, '-')}-${far}.jpg`
      await page.screenshot({ path: join(out, f), type: 'jpeg', quality: 82 })
      console.log('shot', f)
    }
  }
})
