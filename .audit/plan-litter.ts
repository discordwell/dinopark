// What the night left (R409) on the page: node .audit/see.ts OUT plan-litter.ts 'areas=1&seed=5&days=9&player=sensible&morning=Reyes,Dana'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const steps = (n: number, s: number): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s })
  const at = async (x: number, z: number, half: number): Promise<void> => { await h.js((run, v: any) => run.look(v), { x, z, half }); await steps(4, 0.3) }
  const to = (hour: number): Promise<void> => h.js((run, hour: any) => { for (let i = 0; i < 400; i++) { const now = (run.run().tick % 1080) / 70 + 7; if (Math.abs(now - hour) < 0.2) break; if (run.run().escape) run.answer(); run.skip(6); if (i % 20 === 0) run.step(0.02) } }, hour)
  await steps(3, 0.4)
  const all = await h.js((run) => run.isle().litter) as { what: string; x: number; z: number }[]
  h.log('litter', JSON.stringify(all), 'men', JSON.stringify(await h.js((run) => run.isle().crew.men)))
  const heli = all.find((l) => l.what === 'helicopter')!, jeep = all.find((l) => l.what === 'jeep')!
  await at(jeep.x + 30, jeep.z, 60)
  await h.shot('jeep-and-tree')
  await at(heli.x, heli.z, 70)
  await h.shot('helicopter')
  // The next day: the lorry stands by the jeep, and then tows it.
  await to(21)
  await h.js((run) => { run.skip(200); run.step(0.02) })
  await to(9.2)
  await at(jeep.x, jeep.z, 60)
  h.log('day', await h.js((run) => [run.isle().day, (run.run().tick % 1080) / 70 + 7].join()))
  await h.shot('lorry-stands')
  await to(10.2)
  await at(jeep.x - 90, jeep.z, 90)
  h.log('day', await h.js((run) => [run.isle().day, (run.run().tick % 1080) / 70 + 7].join()))
  await h.shot('towed')
}
