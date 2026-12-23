// node .audit/og/isleShots.ts OUT 'query' name:x,z,half ...   the island by day at places, on the built page
import { mkdirSync } from 'node:fs'
import { driveBuild } from '../../tools/drive.ts'
const [out, query, ...eyes] = process.argv.slice(2) as [string, string, ...string[]]
mkdirSync(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url(`index.html?headless=1&areas=1&${query}`))
  await page.waitForFunction(() => '__areas' in window, undefined, { polling: 200 })
  // What the hand costs as it takes a part up and puts it down: the ground goes level and comes back.
  const hitch = async (label: string): Promise<void> => console.log(label, await page.evaluate(() => { const w = window as never as { __areas: { step(s: number): void } }; const t: number[] = []; for (let i = 0; i < 5; i++) { const a = performance.now(); w.__areas.step(1 / 30); t.push(Math.round(performance.now() - a)) } return t.join(' ') }))
  for (const e of eyes) {
    const [name, rest] = e.split(':') as [string, string]
    const [x, z, half] = rest.split(',').map(Number)
    await page.evaluate(([x, z, half]) => { const w = window as never as { __areas: { enter(h: string): void; look(v: object): void; step(s: number): void } }; w.__areas.enter('landing'); w.__areas.look({ x, z, half }); for (let i = 0; i < 6; i++) w.__areas.step(0.1) }, [x!, z!, half!] as const)
    await page.waitForTimeout(6000)
    const n = await page.evaluate(([x, z, half]) => { const w = window as never as { __areas: { look(v: object): void; step(s: number): void; cost(): object; parts(): object } }; w.__areas.look({ x, z, half }); for (let i = 0; i < 4; i++) w.__areas.step(0.1); return JSON.stringify([w.__areas.cost(), w.__areas.parts()]) }, [x!, z!, half!] as const)
    const [cost, parts] = JSON.parse(n) as [{ calls: number; triangles: number }, { part: string; triangles: number }[]]
    console.log(name, cost.calls, cost.triangles, 'banks', parts.find((p) => p.part === 'the banks')?.triangles)
    if (name === 'mid') {
      await hitch('as it stands, ms')
      await page.keyboard.press('Escape')
      await page.locator('button', { hasText: 'Stegosaurus' }).first().click({ force: true, timeout: 5000 }).catch(() => console.log('no button'))
      await page.locator('button', { hasText: 'Tansy' }).first().click({ force: true, timeout: 5000 }).catch(() => console.log('no button'))
      await hitch('taken up, ms')
      await page.screenshot({ path: `${out}/held.jpg`, type: 'jpeg', quality: 88, timeout: 300_000 })
      await page.keyboard.press('Escape')
      await hitch('put down, ms')
    }
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88, timeout: 300_000 })
  }
})
