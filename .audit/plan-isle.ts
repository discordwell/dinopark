// R410 on the island: the six by their crates as it lands: node .audit/see.ts OUT plan-isle.ts 'areas=1&seed=3'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  h.log('crates', JSON.stringify(await h.js((run) => run.isle().crates.map((c: any) => [c.name, c.species, c.carer]))))
  for (let i = 0; i < 6 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.5) }
  // The landing begins at 0, 570 on the island (data/areas.ts); its crates stand from 65, 98 on, 27 m apart.
  await h.js((run) => { run.enter('landing'); run.step(0.2) })
  await h.step(1.2)
  await h.js((run) => { run.look({ x: 85, z: 570 + 150, half: 52 }); run.step(0.3); run.step(0.3) })
  h.log('first crate on the page', JSON.stringify(await h.js((run) => [run.view(), run.pageOf(65, 570 + 98)])))
  await h.step(0.4)
  await h.shot('crates')
}
