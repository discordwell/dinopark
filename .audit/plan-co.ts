// A second of a kind in hand near the first and far from it; the two calling; a post over his trees; a plate's letters; a tower's sign.
import type { See } from './see.ts'

const W = 30
export async function plan(h: See): Promise<void> {
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.skipTo(9)
  await h.step(1)
  const pens = await h.js((run) => run.run().park.pens.map((p: any) => ({ id: p.id, name: p.name, species: p.species, corner: p.corner })))
  h.log(JSON.stringify(pens.map((p: any) => `${p.name} ${p.species}`)))
  await h.click('.fb-pal button:has-text("Animals")')
  const first = pens[0], tile = first.species.charAt(0).toUpperCase() + first.species.slice(1)
  await h.click(`.fb-pal .dp-tile:has-text("${tile}")`)
  await h.step(0.5)
  h.log('assistant', await h.says('.dp-advisor .say'))
  const seen = new Map<string, readonly [number, number]>()
  for (let y = 190; y < 720; y += 34) for (let x = 260; x < 1040; x += 44) {
    await h.page.mouse.move(x, y)
    await h.js((run) => run.step(0.05))
    const s = await h.says('.run-hand')
    for (const k of ['would see it from here', 'would not see it']) if (s.includes(k) && !seen.has(k)) { seen.set(k, [x, y]); h.log('hand', x, y, s) }
  }
  const near = seen.get('would see it from here')
  if (near) { await h.hover(near); await h.step(0.4); await h.shot('second-in-hand'); await h.page.mouse.click(near[0], near[1]); await h.step(1) }
  await h.page.keyboard.press('Escape')
  const both = await h.js((run) => run.run().park.pens.map((p: any) => ({ id: p.id, name: p.name, species: p.species, corner: p.corner })))
  const second = both.at(-1)!
  h.log('second', JSON.stringify(second))
  // Between the two, near.
  const mid = (c: number) => ({ x: (c % W) + 2, y: Math.floor(c / W) + 2 }), a = mid(first.corner), b = mid(second.corner)
  const all = both.map((p: any) => mid(p.corner)), cx = all.reduce((n: number, p: any) => n + p.x, 0) / all.length, cy = all.reduce((n: number, p: any) => n + p.y, 0) / all.length
  await h.js((run, o: any) => run.look(o.e, o.s, 2), { e: ((a.x + b.x) / 2 - cx) * 24, s: ((a.y + b.y) / 2 - cy) * 24 })
  let said = ''
  for (let i = 0; i < 90 && !said; i++) { await h.step(1); const s = await h.says('.dp-advisor .say'); if (/call to each other/.test(s)) said = s }
  h.log('said', said)
  await h.step(1.2)
  await h.shot('calls')
  const at = await h.js((run, c) => run.screenAt(c), second.corner + 1 + W)
  if (at) await h.click([at.x, at.y])
  await h.step(1)
  h.log('card', await h.says('.run-animal'))
}
