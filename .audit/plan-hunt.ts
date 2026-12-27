// far-8's afternoon again (R412, D287): a station on steep ground, its flowers, bench and lamp, an escape, and the four after it.
// node .audit/see.ts OUT plan-hunt.ts 'areas=1&seed=1&days=9&player=sensible&morning=Reyes,Dana,Marsh,Abara' ; PLACE=area:corner:turn says where the station goes
import type { See } from './see.ts'
import { AREAS } from '../src/core/data/areas.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
const [area = 'landing', corner = '0', turn = 'south'] = (process.env.PLACE ?? '').split(':')
const DOOR: Readonly<Record<string, readonly [number, number]>> = { south: [0, 2], north: [0, -1], east: [2, 0], west: [-1, 0] }

export async function plan(h: See): Promise<void> {
  const o = AT[area]!, c = Number(corner), [dx, dy] = DOOR[turn]!, door = { x: ((c % 30) + dx + 0.5) * 24, z: (Math.floor(c / 30) + dy + 0.5) * 24 }
  const steps = (n: number, s: number): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s })
  const near = (half: number): Promise<void> => h.js((run, v: any) => { run.enter(v.area); run.step(0.1); run.look(v); for (let i = 0; i < 4; i++) run.step(0.3) }, { x: o[0] + door.x, z: o[1] + door.z, half, area } as any)
  const crew = async (say: string): Promise<{ name: string; x: number; z: number; at: string }[]> => { const all = await h.js((run) => run.crew()) as any; h.log(say, 'hour', (await h.js((run) => (run.run().tick % 1080) / 70 + 7) as number).toFixed(1), JSON.stringify(all)); return all }
  const settle = async (): Promise<void> => { for (let i = 0; i < 12; i++) { await h.page.waitForTimeout(500); await h.js((run) => run.step(0.02)) } }
  h.log('station set', await h.js((run, v: any) => run.act({ do: 'site', area: v.area, action: { type: 'building', kind: 'station', corner: v.c, turn: v.turn } }), { area, c, turn } as any))
  // They go to it with the next dawn.
  await h.js((run) => { for (let i = 0; i < 300 && ((run.run().tick % 1080) > 300 || run.isle().crew.men.every((m: any) => !m.post)); i++) { if (run.run().escape) run.answer(); run.skip(20); run.step(0.02) } })
  await steps(20, 0.5)
  await near(60)
  await settle()
  await crew('before')
  await h.shot('station')
  // What far-8 set there: flowers, a bench, a lamp, at the nearest spots to the door that take them.
  const set = await h.js((run, v: any) => {
    const out: string[] = []
    for (const kind of ['flowers', 'bench', 'lamp']) { let done = false; for (let r = 0; r < 6 && !done; r++) for (let i = -r; i <= r && !done; i++) for (let j = -r; j <= r && !done; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = Math.floor(v.x / 6) + i, y = Math.floor(v.z / 6) + j; if (run.act({ do: 'site', area: v.area, action: { type: 'decor', put: [{ kind, spot: y * 120 + x, turn: 'south', look: 0, ink: 0 }], take: [] } })) { done = true; out.push(`${kind} ${i},${j}`) } } }
    return out
  }, { ...door, area } as any)
  h.log('set', JSON.stringify(set))
  await steps(4, 0.5)
  await settle()
  await near(60)
  await crew('with the garden')
  await h.shot('garden')
  // An escape in this area, answered by a scripted hand.
  const out = await h.js((run, v: any) => { const a = run.isle().areas.find((x: any) => x.id === v.area), p = a.site.pens.find((x: any) => ['velociraptor', 'dilophosaurus'].includes(x.species)) ?? a.site.pens[0]; const ok = run.enterLog({ kind: 'out', area: v.area, case: { kind: 'hunter', pens: [p.id], rain: false, seed: 5, road: 0 } }); return { ok, name: p.name, species: p.species } }, { area } as any)
  h.log('out', JSON.stringify(out))
  await h.js((run) => { for (let i = 0; i < 60 && run.run().escape; i++) { run.answer(); run.step(0.05) } })
  h.log('report', await h.says('.ar .say'))
  await near(60)
  await crew('truck out')
  // The station's own card while they are out.
  const card = async (say: string): Promise<void> => { const p = await h.js((run, v: any) => run.pageOf(v.x, v.z), { x: o[0] + ((c % 30) + 1) * 24, z: o[1] + (Math.floor(c / 30) + 1) * 24 }) as any; await h.click([p.x, p.y]); h.log(say, await h.says('.ar .card')); await h.shot(say.replace(/\W+/g, '-')) ; await h.page.keyboard.press('Escape') }
  await card('card while out')
  await steps(16, 0.5)
  await near(60)
  await settle()
  const men = await crew('back')
  await h.shot('back')
  for (const m of men) for (let k = 0; k < 2; k++) {
    // Pointed at where he is drawn: up from his feet, by a few heights, for the ground may stand high there.
    const p = await h.js((run, v: any) => run.pageOf(v.x, v.z), { x: o[0] + m.x, z: o[1] + m.z }) as any
    let said = ''
    for (let up = 0; up < 90 && !said.startsWith(m.name); up += 9) { await h.page.mouse.move(p.x, p.y - up); await h.js((run) => run.step(0.05)); said = await h.says('.run-said') }
    for (let i = 0; i < 6; i++) await h.js((run) => run.step(0.5))
    h.log(k ? '   again' : m.name, said || 'nothing')
    if (k === 0 && m === men[1]) await h.shot('told')
    await h.page.mouse.move(640, 790); await h.js((run) => run.step(0.1))
  }
  // The rest of the afternoon, hour by hour.
  for (let i = 0; i < 6; i++) { await h.js((run) => { run.skip(70); run.step(0.05) }); await crew('later') }
}
