import { driveBuild } from '../drive.ts'
await driveBuild(88, async (from, url) => {
  const page = await from.context().browser()!.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(60000)
  await page.goto(url(`index.html?${process.argv[2]}`))
  await page.waitForFunction(() => (window as any).__areas !== undefined)
  const go = (how: string, n: number) => page.evaluate(([h, n]) => { const g = (window as any).__areas, was = g.run().tick, e = g.run().escape; if (e) g.answer(); else if (h === 'skip') g.skip(n); if (h === 'said') g.said('Bruno is hungry: build a keeper yard nearby.'); g.step(0.1); const r = g.run(); return `${h} ${was} -> ${r.tick} escape ${e ? 'yes' : '-'} now ${r.escape ? 'yes' : '-'} says ${[...document.querySelectorAll<HTMLElement>('.b-news button')].map((b) => b.innerText.replace(/\s+/g, ' ')).join(' / ')}` }, [how, n] as const)
  for (let i = 0; i < 14; i++) console.log(await go('skip', 100))
  for (let i = 0; i < 3; i++) console.log(await go('said', 0))
  for (let i = 0; i < 10; i++) console.log(await go('skip', 120))
  for (let i = 0; i < 2; i++) console.log(await go('said', 0))
})
