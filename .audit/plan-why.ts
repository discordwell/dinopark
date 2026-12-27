// Somebody sees why (R399) on the page: node .audit/see.ts OUT plan-why.ts 'areas=1&seed=5&days=9&player=sensible&breeds=goal'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(2)
  // Three things he has made by three animals of his: lamps round a young one, a bench where a man fell, a statue of one that stood before him. The deeds as the night would have written them.
  const set = await h.js((run) => {
    const isle = run.isle(), W = 30, all = isle.areas.flatMap((a: any) => a.site.pens.filter((p: any) => p.who !== undefined).map((p: any) => ({ a, p }))), out: any[] = []
    const D = isle.day - 1
    const around = (p: any): number[] => { const s = p.species === 'diplodocus' ? 4 : 3, x0 = (p.corner % W) * 4, y0 = Math.floor(p.corner / W) * 4, spots: number[] = []; for (let r = 1; r < 6; r++) for (let x = x0 - r; x < x0 + s * 4 + r; x += 3) for (const y of [y0 - r, y0 + s * 4 + r - 1]) if (x >= 0 && y >= 0 && x < 120 && y < 80) spots.push(y * 120 + x); return spots }
    const put = (a: any, p: any, kind: string, n: number, more: any = {}): any[] => { const done: any[] = []; for (const spot of around(p)) { if (done.length >= n) break; if (run.act({ do: 'site', area: a.id, action: { type: 'decor', put: [{ kind, spot, turn: 'south', look: kind === 'statue' ? 2 : 0, ink: 1, ...more }], take: [] } })) done.push(spot) } return done }
    const [one, two, three] = [all[0], all[1], all[2]]
    const lamps = put(one.a, one.p, 'lamp', 5), bench = put(two.a, two.p, 'bench', 1), statue = put(three.a, three.p, 'statue', 1, { of: three.p.id, plate: 'I DID NOT SHOOT' })
    const i = run.run().isle, mid = (spot: number) => ({ x: (spot % 120) * 6 + 3, z: Math.floor(spot / 120) * 6 + 3 }), b = mid(bench[0])
    run.run().isle = { ...i, bred: { ...i.bred, kin: i.bred.kin.map((k: any) => (k.who === one.p.who ? { ...k, of: [1, 2], born: D + 1 } : k)) }, deeds: [
      { what: 'lamp', area: 'hatchery', day: D, young: one.p.species }, { what: 'fell', area: two.a.id, day: D, name: 'Abara', x: b.x + 5, z: b.z, by: 'Dana' }, { what: 'held', area: three.a.id, day: D, who: three.p.who, by: 'Reyes' },
    ] }
    for (const [name, x, spots] of [['lamps', one, lamps], ['bench', two, bench], ['statue', three, statue]] as const) out.push({ name, area: x.a.id, pen: x.p.name, at: spots.length ? mid(spots[0]!) : null })
    return out
  }) as any[]
  h.log('set', JSON.stringify(set), JSON.stringify(await h.js((run) => ({ day: run.isle().day, deeds: run.isle().deeds.map((d: any) => d.what), statue: run.isle().areas.flatMap((a: any) => (a.site.decor ?? []).filter((q: any) => q.kind === 'statue').map((q: any) => ({ of: q.of, plate: q.plate, day: q.day }))) }))))
  // Into whose pen he led them, as a night just past would have written it: said at once, by the head keeper.
  await h.js((run) => { const i = run.run().isle, a = i.areas[0]; run.run().isle = { ...i, deeds: [...i.deeds, { what: 'led', area: a.id, day: i.day, pen: a.site.pens[0].id, slept: true, hatch: true }] } })
  let led = ''
  for (let k = 0; k < 60 && !/hatch/.test(led); k++) { await h.js((run) => { if (run.run().escape) run.answer(); run.step(0.5) }); led = await h.says('.ar .say') }
  h.log('led', led)
  await h.shot('led')
  for (const s of set.slice(1)) {
    if (!s.at) { h.log(s.name, 'found no ground'); continue }
    let text = ''
    // On a day at a time, looked at from near each noon, till somebody stands there.
    for (let day = 0; day < 5 && !text; day++) {
      await h.js((run) => { run.look({ x: 1500, z: 850, half: 1000 }); const day = 1080; for (let i = 0; i < 80 && (i < 20 || run.run().tick % day < 360 || run.run().tick % day > 420); i++) { if (run.run().escape) run.answer(); run.skip(18); run.step(0.02) } })
      await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .own-moment [data-own=later]')) b.click() })
      await h.js((run, s: any) => { run.enter(s.area); run.step(0.05); const o = run.origin ? run.origin(s.area) : null; return o }, s)
      await h.js((run) => { for (let i = 0; i < 4; i++) run.step(0.4) })
      const o = AT[s.area]!
      await h.js((run, v: any) => run.look(v), { x: o[0] + s.at.x, z: o[1] + s.at.z, half: 90 })
      for (let k = 0; k < 60 && !text; k++) { await h.js((run) => { if (run.run().escape) run.answer(); run.step(0.5) }); text = await h.says('.run-said'); if (text && !/“/.test(text)) { text = '' } }
      h.log(s.name, 'day', await h.js((run) => run.isle().day + 1), text || 'nobody', '| foot:', await h.says('.ar .say'), JSON.stringify(await h.js((run) => ({ hour: (run.run().tick % 1080) / 70 + 7, escape: !!run.run().escape, deeds: (run.isle().deeds ?? []).length }))))
    }
    await h.shot(s.name)
    await h.js((run) => { for (let i = 0; i < 24; i++) { if (run.run().escape) run.answer(); run.step(0.5) } })
    h.log(s.name, 'after', await h.says('.run-said') || 'quiet', JSON.stringify(await h.js((run) => ({ seen: run.isle().seenWhy, left: (run.isle().deeds ?? []).map((d: any) => d.what) }))))
  }
}
/** Where each area lies on the island (data/areas.ts AREAS), filled below. */
import { AREAS } from '../src/core/data/areas.ts'
const AT: Readonly<Record<string, readonly [number, number]>> = Object.fromEntries(AREAS.map((a) => [a.id, [a.x, a.z] as const]))
