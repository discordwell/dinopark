// why a press on one who walks says nothing on the island: node .audit/see.ts OUT plan-dbg.ts 'areas=1&seed=5&days=3&player=sensible'
import type { See } from './see.ts'
import { AREAS } from '../src/core/data/areas.ts'

const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
export async function plan(h: See): Promise<void> {
  await h.js((run) => { for (let i = 0; i < 20; i++) { if (run.run().escape) run.answer(); run.step(0.5) } })
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button')) b.click() })
  const o = AT.landing!
  await h.js((run) => { run.enter('landing'); run.step(0.2) })
  await h.js((run) => { const at = () => (run.run().tick % 1080) / 70 + 7; for (let i = 0; i < 400 && (at() < 9 || at() > 9.5); i++) { if (run.run().escape) run.answer(); run.skip(9); if (i % 10 === 0) run.step(0.02) } run.step(0.05) })
  for (const m of await h.js((run) => run.six()) as any[]) {
    await h.js((run, v: any) => { run.look(v); for (let i = 0; i < 3; i++) run.step(0.1) }, { x: o[0] + m.x, z: o[1] + m.z, half: 26 } as any)
    const now = (await h.js((run) => run.six()) as any[]).find((x) => x.who === m.who)
    const top = await h.js((_r, p: any) => p && document.elementsFromPoint(p.x, p.y - 10).slice(0, 3).map((e) => `${e.tagName}.${e.className}`), now?.on as any)
    if (now?.on) await h.page.mouse.click(now.on.x, now.on.y - 10)
    const said: unknown[] = []
    for (let k = 0; k < 4; k++) { said.push(await h.js((run, who: string) => { run.step(0.1); const e = document.querySelector<HTMLElement>('.run-said')!; return [e.hidden, e.style.visibility, e.textContent, JSON.stringify(run.six().find((x: any) => x.who === who)?.on)] }, m.who)) }
    h.log(m.who, JSON.stringify(now), JSON.stringify(top), JSON.stringify(said), 'view', JSON.stringify(await h.js((run) => run.view())), JSON.stringify(await h.js((run) => run.isle().heard)))
    await h.step(3)
  }
}
