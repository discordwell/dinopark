// A gondola's tower under the pointer (D250), and Z on a drawing: node .audit/see.ts OUT plan-tower.ts 'seed=4&played=optimiser&days=7&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(1)
  for (let i = 0; i < 4 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(1) }
  const line = await h.js((run) => run.run().park.lines?.[0]) as any
  h.log('line', JSON.stringify(line?.posts))
  await h.click('.fb-pal [data-tab=rides]')
  h.log('shelf', await h.says('.fb-pal'))
  await h.click(`.fb-pal [data-id="line:${line.id}"]`)
  await h.step(1.6)
  h.log('card', (await h.says('.run-ride')).slice(0, 200))
  for (const p of line.posts.filter((x: any) => x.what === 'mast')) {
    const at = await h.js((run, c: number) => run.screenAt(c), p.cell) as any
    const on = at && await h.js((_run, q: any) => { const e = document.elementFromPoint(q.x, q.y - 12); return e && `${e.tagName}.${e.className}` }, at)
    h.log('mast', p.cell, JSON.stringify(at), on)
    if (!at || !/CANVAS/.test(String(on))) continue
    for (const off of [0, 14, 19, 40]) { const began = Date.now(); await h.hover([at.x + off, at.y - 12]); await h.step(0.2); h.log('  off', off, '|', await h.says('.run-tip'), '|', Date.now() - began, 'ms') }
    await h.hover([at.x + 14, at.y - 12])
    await h.step(0.2)
    await h.shot('tower')
    break
  }
  await h.page.keyboard.press('Escape')
  // Drawn anew: a station, a tower, a last station; pulled, taken back, taken up again.
  await h.js((run) => { const r = run.run(); r.park = { ...r.park, cashM: 60 } })
  await h.click('.fb-pal [data-id=lay]')
  const spots: [number, number][] = []
  for (let y = 560; y > 200 && spots.length < 1; y -= 40) for (let x = 320; x < 960 && spots.length < 1; x += 60) { await h.hover([x, y]); if (/first station/.test(await h.says('.run-hand')) && !/way|No /.test(await h.says('.run-hand'))) spots.push([x, y]) }
  h.log('first station at', JSON.stringify(spots))
  if (!spots.length) return
  await h.click(spots[0]!)
  h.log('after one', await h.says('.fb-pal'))
  for (const [dx, dy] of [[150, -90], [260, -150]] as const) { await h.hover([spots[0]![0] + dx, spots[0]![1] + dy]); h.log('hand', await h.says('.run-hand')); await h.click([spots[0]![0] + dx, spots[0]![1] + dy]) }
  const price = (): Promise<string> => h.says('.fb-pal .dp-tiles')
  h.log('drawn', await price())
  await h.page.keyboard.press('z')
  await h.step(0.3)
  h.log('Z', await price())
  await h.page.mouse.click(700, 420, { button: 'right' })
  await h.step(0.3)
  h.log('right click', await price())
  await h.page.keyboard.press('z')
  await h.step(0.3)
  h.log('Z again', await price(), '|', await h.says('.run-no'))
  await h.shot('drawn')
}
