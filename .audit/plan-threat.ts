// THREAT before a fence, after it, the animal looking over, its card, the try that is held, and the next one.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  h.log(await h.js((run) => JSON.stringify({ day: run.run().park.day, tick: run.run().tick % 1080, pens: run.run().park.pens.map((p: any) => `${p.id} ${p.name} ${p.species} ${p.fence}`), met: run.run().met, sealed: run.run().sealed })))
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }); run.act({ type: 'none' }) })
  await h.skipTo(8.6)
  await h.step(6)
  await h.click('.threat')
  await h.step(1)
  h.log('threat', await h.says('.run-threatens'))
  await h.shot('threat')
  await h.click('.run-threatens .buy')
  await h.step(1)
  h.log('bought', await h.says('.run-threatens'))
  await h.shot('bought')
  await h.step(9)
  await h.shot('looks-over')
  const pen = await h.js((run) => run.run().park.pens.find((p: any) => p.fence === 'electric')?.id)
  h.log('fenced', pen)
  // Its card: a click on the row's picture is not there, so on its pen.
  const at = await h.js((run, pen) => { const p = run.run().park.pens.find((x: any) => x.id === pen); return run.screenAt(p.corner + 2 + 2 * 60) }, pen)
  h.log('at', JSON.stringify(at))
  await h.click('.run-threatens [data-action="x"]')
  if (at) await h.click([at.x, at.y])
  await h.step(2)
  h.log('card', await h.says('.run-animal'))
  await h.shot('card')
  for (let i = 0; i < 40; i++) {
    await h.step(2)
    const s = await h.js((run) => ({ holds: run.run().holds?.length ?? 0, out: run.run().escape !== null, tick: run.run().tick % 1080 }))
    if (s.holds > 0 || s.out) { h.log('after', JSON.stringify(s)); break }
  }
  await h.step(2.5)
  h.log('voice', await h.says('.fb-say, .fb-line, .fb-speech, .bubble'))
  await h.shot('held')
  h.log('card after', await h.says('.run-animal'))
  await h.click('.threat')
  await h.step(3)
  h.log('threat after', await h.says('.run-threatens'))
  await h.shot('next')
}
