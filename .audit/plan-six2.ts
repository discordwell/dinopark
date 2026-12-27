// R417 in the zoo, without the page's own panels: each with his thing, the noons, the tin, the bucket, the small one: node .audit/see.ts OUT plan-six2.ts 'seed=2&played=optimiser&days=8&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers?.over; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2) })
  await h.page.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}' })
  const six = (): Promise<any[]> => h.js((run) => run.sixAt().map((m: any) => ({ who: m.who, x: Math.round(m.x), z: Math.round(m.z), moves: m.moves, on: m.on && [Math.round(m.on.x), Math.round(m.on.y)] })))
  const near = async (who: string, name: string, step = 0, w = 480, hi = 330): Promise<void> => {
    for (let k = 0; k < 6; k++) {
      const m = (await six()).find((x) => x.who === who)
      if (!m) { h.log(name, 'nobody'); return }
      await h.js((run, [x, z, s]: [number, number, number]) => {
        const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
        run.look(x - mean((i) => i % 30) * 24, z - mean((i) => Math.floor(i / 30)) * 24, s)
      }, [m.x, m.z, step] as [number, number, number])
      await h.step(0.35)
    }
    const m = (await six()).find((x) => x.who === who)
    h.log(name, await h.js((run) => { const r = run.run(), t = r.tick % 1080; return (7 + t / 70).toFixed(1) }), JSON.stringify(m), JSON.stringify(await h.js((run) => run.viewNow().half)))
    if (m?.on) await h.shot(name, { x: Math.max(0, Math.min(1280 - w, m.on[0] - w / 2)), y: Math.max(0, Math.min(800 - hi, m.on[1] - hi * 0.6)), width: w, height: hi })
  }
  const hour = (at: number): Promise<void> => h.skipTo(at)
  // By their animals, before noon and after.
  for (const [who, at] of [['Okafor', 18.2], ['Reyes', 18.4], ['Marsh', 18.6], ['Dana', 18], ['Abara', 18.1], ['Lindqvist', 18.3]] as const) {
    // On a day on which he has it out.
    for (let d = 0; d < 3; d++) {
      await hour(at)
      const out = await h.js((run, w: number) => { const r = run.run(); return w === 4 || (r.park.day * 2 + w + r.seed + 1) % 3 !== 0 }, ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist'].indexOf(who))
      const bucket = await h.js((run) => { const r = run.run(); return (r.park.day + r.seed) % 3 === 1 })
      if (out && !(bucket && (who === 'Dana' || who === 'Lindqvist'))) break
      await h.step(8)
    }
    await near(who, who.toLowerCase())
    await h.step(6)
  }
  for (let d = 0; d < 2; d++) {
    await hour(14.6)
    await h.step(0.3)
    const all = await six(), two = all.flatMap((a, i) => all.slice(i + 1).filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 3).map((b) => [a.who, b.who]))
    h.log('noon', d, JSON.stringify(two))
    if (two[0]) await near(two[0][0]!, `noon-${two[0].join('-').toLowerCase()}`)
    if (d === 0) { await near('Abara', 'abara-tin'); await near('Abara', 'abara-far', 2, 900, 600) }
  }
  // The small one: the day after he has said that she is coming.
  await hour(9.4)
  await h.js((run) => { const r = run.run(); r.heard = ['1', '2', '3', '4', '5', '6', '7', '8'].map((line, i) => ({ who: 5, line, day: r.park.day - 8 + i })) })
  await h.step(1)
  await near('Lindqvist', 'visit')
  await near('Lindqvist', 'visit-far', 2, 900, 600)
}
