// Letters that remember him (R395) on the page: the strip with nobody writing, a great house's letter, the lamps in the hand with the violet ground, the row counting, its thanks and who comes, the plane's tail.
// node .audit/see.ts OUT plan-letters.ts 'areas=1&seed=5&days=9&player=sensible'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(2)
  const strip = (): Promise<string> => h.says('.strip')
  h.log('strip', await strip(), '| row', await h.says('.ar .wish'))
  /** On to the next letter, with nothing coming over him. */
  const next = (): Promise<unknown> => h.js((run) => { for (let i = 0; i < 400 && !run.isle().party; i++) { run.skip(18); run.step(0.02) } run.step(0.3); const p = run.isle().party; return p && { day: run.isle().day + 1, hour: (run.run().tick % 1080) / 1080 * 15.4 + 7, said: p.said, kind: p.kind, how: p.how, who: p.who, sets: p.sets, by: p.by, paysM: p.paysM } })
  for (let n = 0; n < 6; n++) {
    const p = (await next()) as any
    h.log('LETTER', JSON.stringify(p))
    if (!p) break
    if (p.kind !== 'sets') { await h.js((run) => { if (run.isle().party.kind !== 'sees') run.act({ do: 'party', yes: false }); for (let i = 0; i < 400 && run.isle().party; i++) { run.skip(18); run.step(0.02) } }); continue }
    await h.step(1)
    await h.shot('letter')
    h.log('card', await h.says('.run-card.party'), '| strip', await strip(), '| row', await h.says('.ar .wish .wrote'))
    // The row leads to the garden's shelf over the animal it is about, or the landing.
    await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card.party button')) b.click() })
    await h.click('.ar .wish .wrote')
    await h.step(1.6)
    if (p.sets.piece !== 'ride') {
      const tile = await h.js((run, piece: any) => { const t = [...document.querySelectorAll<HTMLElement>('.ar .tools [data-action]')].find((e) => JSON.stringify(e.dataset).includes(`"${piece}"`)); t?.click(); return t ? JSON.stringify(t.dataset) : [...document.querySelectorAll<HTMLElement>('.ar .tools [data-action]')].map((e) => JSON.stringify(e.dataset)).join(' ') }, p.sets.piece)
      h.log('tile', tile)
      await h.hover([640, 470])
      await h.step(0.4)
      await h.shot('in-hand')
      h.log('hand', await h.says('.ar .tip'))
      await h.click([640, 470])
      await h.hover([700, 420])
      h.log('after one', await h.says('.ar .wish .wrote'), '|', await h.says('.ar .tip'))
      await h.page.keyboard.press('Escape')
    }
    // The rest set as a scripted hand would, and who comes to look.
    const done = await h.js((run) => {
      const p = run.isle().party
      if (!p?.sets || p.sets.piece === 'ride') return 'not by hand'
      const home = run.isle().areas.find((a: any) => a.site.pens.some((x: any) => x.who === p.who[0])), pen = home.site.pens.find((x: any) => x.who === p.who[0])
      const land = p.sets.at === 'landing', area = land ? run.isle().areas.find((a: any) => a.id === 'landing') : home, corner = land ? area.site.buildings.find((b: any) => b.kind === 'visitorCenter').corner : pen.corner
      const x0 = (corner % 30) * 4, y0 = Math.floor(corner / 30) * 4
      let n = 0
      for (let r = 0; r < 24 && run.isle().party; r++) for (let y = y0 - 5; y < y0 + 26 && run.isle().party; y += 3) for (let x = x0 - 5; x < x0 + 26 && run.isle().party; x += 3) {
        const dx = x + (r % 3), dy = y + (Math.floor(r / 3) % 3)
        if (dx < 0 || dy < 0 || dx >= 120 || dy >= 80) continue
        const put: any = { kind: p.sets.piece, spot: dy * 120 + dx, turn: 'south', look: p.sets.piece === 'statue' ? 2 : 0, ink: 1 }
        if (p.sets.piece === 'statue') { if (area === home) put.of = pen.id; else put.model = { species: pen.species, name: pen.name, ...(pen.coat ? { coat: pen.coat } : {}), ...(pen.genes ? { genes: pen.genes } : {}) } }
        if (run.act({ do: 'site', area: area.id, action: { type: 'decor', put: [put], take: [] } })) n++
      }
      return `${n} set, ${run.isle().party ? 'still open' : 'met'}`
    }, null)
    h.log('all of it', done)
    await h.step(0.6)
    h.log('thanks', await h.says('.ar .say'), '| strip', await strip())
    await h.step(3)
    await h.shot('thanks')
    if (n >= 2) break
  }
}
