// R417, the last look in the zoo: as a player sees it; the card and the words over a head with the longest plate; the tin on its way; the bucket; one who has just come: node .audit/see.ts OUT plan-last.ts 'seed=2&played=optimiser&days=8&lines=good&escape=none'
import type { See } from './see.ts'

const NAMES = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']
const PLATE = 'She saw the other side, looked at it for a long time, and walked home.  '.trim()
export async function plan(h: See): Promise<void> {
  await h.step(1)
  await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers?.over; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2) })
  const six = (): Promise<any[]> => h.js((run) => run.sixAt())
  const look = (x: number, z: number, s: number): Promise<void> => h.js((run, v: any) => {
    const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
    run.look(v.x - mean((i) => i % 30) * 24, v.z - mean((i) => Math.floor(i / 30)) * 24, v.s)
    run.step(0.3)
  }, { x, z, s } as any)
  const on = async (who: string, s: number, n = 7): Promise<any> => { for (let k = 0; k < n; k++) { const m = (await six()).find((x) => x.who === who); if (!m) return null; await look(m.x, m.z, s) } return (await six()).find((x) => x.who === who) }
  const cut = (at: any, w: number, hi: number) => ({ x: Math.max(0, Math.min(1280 - w, at.x - w / 2)), y: Math.max(0, Math.min(800 - hi, at.y - hi * 0.6)), width: w, height: hi })
  // A statue with the longest plate, of Okafor's animal; and Marsh's given to him a moment ago.
  const set = await h.js((run, plate: string) => {
    const r = run.run(), pen = r.park.pens.find((p: any) => p.carer === 0), of = { pen: pen.id, species: pen.species, name: pen.name }
    for (let spot = 0; spot < 14400; spot++) if (run.act({ type: 'decor', put: [{ kind: 'statue', spot, turn: 'south', look: 1, ink: 0, of }], take: [] })) break
    const d = run.run().park.decor?.at(-1)
    return [pen.name, d?.id, d && run.act({ type: 'plate', id: d.id, text: plate }), run.run().park.decor?.at(-1)?.plate?.length]
  }, PLATE)
  h.log('statue', JSON.stringify(set))
  await h.js((run) => { const r = run.run(); r.heard = [0, 1, 2, 3, 4, 5].map((who) => ({ who, line: 'none', day: 1 })) })
  await h.skipTo(9.6); await h.step(0.2); await h.skipTo(9.6); await h.step(0.2)
  // The tin on its way.
  for (let i = 0; i < 60; i++) { const s = await h.js((run) => { run.step(0.25); return (run.run().tick % 1080) / 70 + 7 }); const m = (await six()).find((x) => x.who === 'Okafor'); if (i % 10 === 0) h.log('hour', (s as number).toFixed(1), JSON.stringify(m)); if ((s as number) > 11.2) break }
  const away = async (): Promise<void> => { for (let i = 0; i < 6 && (await h.says('.run-post button')); i++) { await h.js(() => document.querySelector<HTMLElement>('.run-post button')?.click()); await h.step(0.1) } }
  await away()
  let m = await on('Okafor', 0, 7)
  if (m?.on) await h.shot('tin-on-its-way', cut(m.on, 480, 330))
  h.log('then', JSON.stringify(m))
  for (let k = 0; k < 14; k++) { m = await on('Okafor', 0, 3); if (m && !m.moves) break }
  await away()
  m = await on('Abara', 0, 7)
  if (m?.on) await h.shot('tin-set-down', cut(m.on, 480, 330))
  // As a player sees it, from the usual height.
  await h.js((run) => { run.step(0.1) })
  await h.skipTo(14.4); await h.step(0.3)
  m = (await six())[0]
  await look(m.x, m.z, 4)
  await h.step(0.6)
  await h.shot('from-the-usual-height')
  await h.skipTo(16.8); await h.step(6)
  await away()
  m = await on('Okafor', 1)
  await away()
  h.log('okafor', JSON.stringify(m), await h.says('.run-post'))
  await h.step(2)
  m = (await six()).find((x) => x.who === 'Okafor')
  if (m?.on) { for (let k = 0; k < 3 && !(await h.says('.run-said')); k++) { h.log('click', k, await h.js((_r, p: any) => { const e = document.elementFromPoint(p.x, p.y - 6); return `${e?.tagName}.${e?.className}` }, m.on as any), await h.js(() => [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => /paper|page/i.test(String(e.className)) && e.getClientRects().length > 0).map((e) => String(e.className)).slice(0, 4).join())); await h.click([m.on.x, m.on.y - 6]); await h.step(0.4) } h.log('says', await h.says('.run-said'), '| six', JSON.stringify((await six()).map((x) => [x.who, x.moves, x.on && Math.round(x.on.x), x.on && Math.round(x.on.y)])), '| said el', await h.js(() => { const e = document.querySelector<HTMLElement>('.run-said'); return `${e?.hidden} ${e?.style.visibility} ${e?.textContent}` }), '| card', await h.says('.run-animal'), '| advisor', await h.says('.dp-advisor'), '| post', await h.says('.run-post')); await h.shot('long-plate-all'); await h.shot('long-plate', cut(m.on, 620, 420)); await h.step(3) }
  h.log('heard', JSON.stringify(await h.js((run) => run.heardOf().slice(-2))))
  await h.page.keyboard.press('Escape')
  const pen = await h.js((run) => { const p = run.run().park.pens.find((q: any) => q.carer === 0); return { id: p.id, corner: p.corner } }) as any
  await look((pen.corner % 30 + 1) * 24, (Math.floor(pen.corner / 30) + 1) * 24, 4)
  await h.step(0.5)
  const at = await h.js((run, c: number) => run.screenAt(c + 31), pen.corner) as any
  await h.click([at.x, at.y])
  await h.step(0.6)
  h.log('card', await h.says('.run-animal .run-by'))
  await h.shot('card')
  // Given to Marsh this minute.
  h.log('given', JSON.stringify(await h.js((run, id: number) => run.act({ type: 'carer', id, who: 3 }), pen.id)))
  await h.step(0.5)
  h.log('card, a minute after', await h.says('.run-animal .run-by'))
  for (let d = 0; d < 3; d++) { await h.step(8); await h.skipTo(12); await h.step(0.4); h.log('card, night', d + 1, await h.says('.run-animal .run-by'), await h.js((run) => run.run().park.day)) }
  h.log(NAMES.length)
}
