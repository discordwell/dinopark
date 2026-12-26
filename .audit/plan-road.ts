// What stands by the island's roads by day (R394), and a wreath where a man fell on one: node .audit/see.ts OUT plan-road.ts 'areas=1&seed=5&days=6&player=sensible'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => { run.run().isle = { ...run.run().isle, fell: [{ name: 'Abara', x: 2330, z: 1112 }] } })
  await h.step(1)
  const at = async (name: string, x: number, z: number, half: number): Promise<void> => { await h.js((run, v: any) => run.look(v), { x, z, half }); await h.step(0.4); await h.shot(name) }
  await at('whole', 1500, 850, 1000)
  await at('town', 2640, 900, 150)
  await at('bridge', 2350, 1105, 90)
  await at('stables', 830, 830, 120)
  await at('hatchery', 1690, 760, 150)
}
