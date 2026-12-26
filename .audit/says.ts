// what the assistant says about the last day, in the order he says it: node .audit/says.ts 'QUERY'
import { driveBuild } from '../tools/drive.ts'
import type { RunHooks } from '../src/game/running/runGame.ts'

type W = { __run?: RunHooks; __said?: string[] }
await driveBuild(1500, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url(`index.html?day=run&${process.argv[2] ?? ''}&escape=none&headless=1`))
  await page.waitForFunction(() => (window as W).__run !== undefined, undefined, { timeout: 600_000 })
  console.log((await page.evaluate(() => {
    // The clock on with every frame drawn small, and each line of his written down with its hour.
    const run = (window as W).__run!, r = run.run(), said: string[] = []
    let last = ''
    const hear = (): void => { const t = (document.querySelector('.dp-advisor')?.textContent ?? '').trim(); if (t && t !== last) { last = t; said.push(`month ${(r.move?.month ?? -1) + 1} tick ${run.run().tick % 1080}: ${t}`) } }
    const on = (ticks: number): void => { const to = run.run().tick + ticks; let k = 0; while (run.run().tick < to && k++ < 4000) { run.step(0.4); hear() } }
    let days = 0
    while ((r.stage !== 'closing' || (r.move?.month ?? 0) < 2) && days++ < 20) { run.skip(1080 - (run.run().tick % 1080) + 5); if (r.sealed) run.enter({ kind: 'open' } as never) }
    run.speed(1)
    for (let i = 0; i < 10; i++) { document.querySelectorAll<HTMLElement>('.run-post button').forEach((b) => b.click()); on(20) }
    run.skip(1080 - (run.run().tick % 1080))
    said.push('--- the fourth month')
    on(500)
    run.enter({ kind: 'lastDay', walk: r.park.pens.slice(0, 3).map((p) => ({ pen: p.id, float: false })), sky: [], ride: null, face: null, ahead: 1 } as never)
    run.skip(1080 - (run.run().tick % 1080))
    said.push('--- its day')
    on(200)
    run.skip(1078 - (run.run().tick % 1080))
    said.push('--- the morning after')
    on(120)
    return said.map((s) => s.slice(0, 260))
  })).join('\n'))
})
