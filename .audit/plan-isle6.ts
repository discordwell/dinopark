// R417 on the island, before the night and after it: node .audit/see.ts OUT plan-isle6.ts 'areas=1&seed=5&days=9&player=sensible[&morning=Reyes,Dana,Abara,Lindqvist]'
import type { See } from './see.ts'
import { AREAS } from '../src/core/data/areas.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
const NAMES = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']
export async function plan(h: See): Promise<void> {
  const steps = (n: number, s: number): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v.n; i++) { if (run.run().escape) run.answer(); run.step(v.s) } }, { n, s })
  await steps(20, 0.5)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button')) b.click() })
  const area = 'landing', o = AT[area]!, night = h.page.url().includes('morning=')
  await h.js((run, a: string) => { run.enter(a); run.step(0.2) }, area)
  h.log('pens', JSON.stringify(await h.js((run) => run.isle().areas.map((a: any) => [a.id, a.site.pens.map((p: any) => [p.name, p.carer, p.lately?.carer])]))), 'day', await h.js((run) => run.isle().day), 'lost', JSON.stringify(await h.js((run) => run.isle().crew?.lost)), JSON.stringify(await h.js((run) => run.isle().crew?.theirs)))
  const hour = (to: number): Promise<number> => h.js((run, to: number) => { const at = () => (run.run().tick % 1080) / 70 + 7; for (let i = 0; i < 400 && (at() < to || at() > to + 0.5); i++) { if (run.run().escape) run.answer(); run.skip(9); if (i % 10 === 0) run.step(0.02) } run.step(0.05); return at() }, to)
  const look = (x: number, z: number, half: number): Promise<void> => h.js((run, v: any) => { run.look(v); for (let i = 0; i < 3; i++) run.step(0.2) }, { x: o[0] + x, z: o[1] + z, half } as any)
  const cut = (at: readonly [number, number], w: number, hi: number) => ({ x: Math.max(0, Math.min(1280 - w, at[0] - w / 2)), y: Math.max(0, Math.min(800 - hi, at[1] - hi * 0.6)), width: w, height: hi })
  if (!night) {
    await hour(15.6)
    const six = await h.js((run) => run.six()) as any[]
    h.log('six', JSON.stringify(six))
    for (const m of six) {
      // Till he stands.
      let now: any = m
      for (let k = 0; k < 40; k++) { await look(now.x, now.z, 26); now = (await h.js((run) => run.six()) as any[]).find((x) => x.who === m.who); if (!now || !now.moves) break }
      if (now) { await look(now.x, now.z, 26); now = (await h.js((run) => run.six()) as any[]).find((x) => x.who === m.who) }
      if (!now?.on) { h.log(m.who, 'not on the page'); continue }
      await h.click([now.on.x, now.on.y - 10])
      await h.step(0.4)
      h.log(m.who, 'says', await h.says('.run-said'))
      await h.shot(`isle-${m.who.toLowerCase()}`, cut([now.on.x, now.on.y], 620, 420))
      await h.step(2.5)
    }
    h.log('heard', JSON.stringify(await h.js((run) => run.isle().heard)))
    return
  }
  // He has heard all that they have to say by day.
  await h.js((run) => { const isle = run.isle(); isle.heard = [0, 1, 2, 3, 4, 5].flatMap((who) => ['none', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((line) => ({ who, line, day: -1 }))) })
  for (let d = 0; d < 9; d++) {
    await hour(11)
    const crew = await h.js((run) => run.crew()) as any[], said: string[] = []
    for (const m of crew) {
      await look(m.x, m.z, 40)
      let p: any = null
      for (let k = 0; k < 14; k++) {
        const now = (await h.js((run) => run.crew()) as any[]).find((x) => x.name === m.name)
        p = now && await h.js((run, q: any) => run.pageOf(q[0], q[1]), [o[0] + now.x, o[1] + now.z])
        if (!p) break
        await h.page.mouse.move(p.x, p.y - 12)
        await h.step(0.2)
      }
      if (!p) { said.push(`${m.name}?`); continue }
      said.push(await h.says('.run-said'))
      if (/glasses|cook for six|It did it again/.test(said.at(-1)!)) await h.shot(`after-${m.name.toLowerCase()}-${d}`, cut([p.x, p.y], 620, 420))
    }
    h.log('day', await h.js((run) => run.isle().day - run.isle().crew.day), said.join(' || '))
    await hour(20)
  }
  h.log(NAMES.length)
}
