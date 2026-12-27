// R417 in the zoo: the six with their things, two on a bench, the tin, the bucket, the small one: node .audit/see.ts OUT plan-six.ts 'seed=2&played=optimiser&days=8&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  // Past the morning at the yard, till everybody has somebody.
  h.log('settled', JSON.stringify(await h.js((run) => { for (let i = 0; i < 9000 && !run.run().carers?.over; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2); const r = run.run(); return { day: r.park.day, pens: r.park.pens.map((p: any) => [p.name, p.carer]) } })))
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  const names = ['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist']
  const six = (): Promise<any[]> => h.js((run) => run.sixAt().map((m: any) => ({ who: m.who, x: Math.round(m.x), z: Math.round(m.z), moves: m.moves, on: m.on && [Math.round(m.on.x), Math.round(m.on.y)] })))
  /** The view on one of them, as near as it goes; what is about him, cut out. */
  const near = async (who: string, name: string, step = 0): Promise<void> => {
    for (let k = 0; k < 5; k++) {
      const m = (await six()).find((x) => x.who === who)
      if (!m) { h.log(name, 'nobody'); return }
      await h.js((run, [x, z, s]: [number, number, number]) => {
        const kind = run.run().park.kind as Uint8Array, pens = [...kind.keys()].filter((i) => kind[i] === 4), mean = (of: (i: number) => number): number => pens.reduce((n, i) => n + of(i), 0) / pens.length
        run.look(x - mean((i) => i % 30) * 24, z - mean((i) => Math.floor(i / 30)) * 24, s)
      }, [m.x, m.z, step] as [number, number, number])
      await h.step(0.35)
    }
    const m = (await six()).find((x) => x.who === who)
    h.log(name, JSON.stringify(m), JSON.stringify(await h.js((run) => run.viewNow())))
    if (m?.on) await h.shot(name, { x: Math.max(0, Math.min(1280 - 500, m.on[0] - 250)), y: Math.max(0, Math.min(800 - 340, m.on[1] - 200)), width: 500, height: 340 })
  }
  const day = await h.js((run) => run.run().park.day)
  // An ordinary afternoon.
  await h.skipTo(18)
  await h.step(0.4)
  h.log('18:00', JSON.stringify(await six()))
  await h.shot('afternoon')
  for (const who of names) await near(who, `${who.toLowerCase()}`)
  // Pressed: what he says; and pressed the next day.
  for (let d = 0; d < 3; d++) {
    for (const who of ['Marsh', 'Abara']) {
      await near(who, `${who.toLowerCase()}-day${d}`)
      const m = (await six()).find((x) => x.who === who)
      if (m?.on) { await h.click([m.on[0], m.on[1] - 8]); await h.step(0.5); h.log('says', d, await h.says('.run-said')); if (d === 0) await h.shot(`says-${who.toLowerCase()}`); await h.step(3) }
    }
    h.log('heard', JSON.stringify(await h.js((run) => run.heardOf())))
    await h.skipTo(18)
  }
  // Noon, on three days.
  for (let d = 0; d < 3; d++) {
    await h.skipTo(14.6)
    await h.step(0.3)
    const all = await six()
    const two = all.flatMap((a, i) => all.slice(i + 1).filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 3).map((b) => [a.who, b.who]))
    h.log('noon', d, JSON.stringify(two))
    if (two[0]) await near(two[0][0]!, `noon-${two[0].join('-').toLowerCase()}`)
  }
  h.log('days', day, await h.js((run) => run.run().park.day))
}
