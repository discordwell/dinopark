// pictures of the town's last day on the real page: node .audit/look.ts OUT 'seed=5&played=careful&days=14&coasters=good&lines=good' N FLOATS SHOT...
// N walkers, FLOATS a word of f and w by their place ("ffwwf"); SHOT = tick:who:step, who a walker's number or - for the view as it is
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { driveBuild } from '../tools/drive.ts'
import type { RunHooks } from '../src/game/running/runGame.ts'

const [, , out = 'shots/last', query = '', n = '5', floats = 'fwfww', ...shots] = process.argv
mkdirSync(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url(`index.html?day=run&${query}&escape=none&headless=1`))
  await page.waitForFunction(() => (window as { __run?: RunHooks }).__run !== undefined, undefined, { timeout: 600_000 })
  console.log(await page.evaluate(({ n, floats }) => {
    const run = (window as { __run?: RunHooks }).__run!, r = run.run()
    let days = 0
    while ((r.stage !== 'closing' || (r.move?.month ?? 0) < 3) && days++ < 20) { run.skip(1080 - (run.run().tick % 1080) + 80); if (r.sealed) run.enter({ kind: 'open' } as never); run.step(0.05) }
    const pens = r.park.pens.slice(0, n).map((p, i) => ({ pen: p.id, float: floats[i % floats.length] === 'f' })), coaster = r.park.coasters?.find((c) => c.open !== undefined)
    const ok = run.enter({ kind: 'lastDay', walk: pens, sky: r.park.pens.slice(0, 3).map((p) => p.id), ride: coaster?.id ?? null, face: r.park.pens[0]!.id, ahead: 0 } as never)
    return JSON.stringify({ ok, stage: r.stage, month: r.move?.month, tick: r.tick % 1080, pens: r.park.pens.map((p) => `${p.name} ${p.species}`), cash: Math.round(r.park.cashM), day: r.lastDay })
  }, { n: Number(n), floats }))
  let k = 0, kept = false
  for (const shot of shots) {
    const [tick, who, step] = shot.split(':')
    const said = await page.evaluate(({ tick, who, step }) => {
      const run = (window as { __run?: RunHooks }).__run!, d = tick - (run.run().tick % 1080)
      if (d > 0) run.skip(d)
      run.step(0.05)
      if (who !== '-') run.watchWalker(Number(who), step)
      const from = run.run().tick % 1080
      for (let i = 0; i < 60; i++) run.step(0.05)
      return JSON.stringify({ from, to: run.run().tick % 1080, walkers: run.walkers().map((w) => `${w.name} ${w.is} ${w.x.toFixed(0)},${w.z.toFixed(0)}`) })
    }, { tick: Number(tick), who: who!, step: Number(step ?? 3) })
    console.log(shot, said)
    const own = await page.evaluate(() => (window as { __run?: RunHooks }).__run!.keepsake())
    if (own && !kept) { kept = true; writeFileSync(join(out, '99-keepsake.jpg'), Buffer.from(own.url.split(',')[1]!, 'base64')); console.log('keepsake', own.says) }
    await page.screenshot({ path: join(out, `${String(++k).padStart(2, '0')}-${shot.replace(/:/g, '_')}.jpg`), type: 'jpeg', quality: 80 })
  }
})
