// D188: the arrow keys with nothing in hand, with a station and with a track in hand, on the island. D189: the colour page of a ride's card. D183: what the leaf is.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const view = () => h.js((run) => { const v = run.view(); return [v.x, v.z, v.half].map(Math.round).join() })
  const press = async (what: string) => {
    const was = await view()
    await h.page.keyboard.press('ArrowRight')
    await h.step(0.3)
    h.log(what, 'tap', was, '->', await view(), 'focus', await h.js(() => document.activeElement?.outerHTML.slice(0, 90)))
    const w2 = await view()
    await h.page.keyboard.down('ArrowRight')
    await h.step(0.5)
    await h.page.keyboard.up('ArrowRight')
    h.log(what, 'held', w2, '->', await view())
  }
  await h.step(4)
  await h.js((run) => run.enter('high'))
  await h.step(4)
  await press('nothing in hand')
  await h.click('.ar .tools button:has-text("Rides")')
  await h.step(0.5)
  h.log('tiles', await h.says('.ar .tools .dp-tile, .ar .tools .tile'))
  await h.click('.ar .tools button:has-text("oaster")')
  await h.step(0.5)
  await press('coaster picked')
  let laid = false
  for (let y = 300; y < 640 && !laid; y += 60) for (let x = 420; x < 980 && !laid; x += 70) {
    await h.hover([x, y])
    const s = await h.says('.run-hand')
    if (s && !/not|no room|in the way|needs/i.test(s)) { h.log('station', x, y, s); await h.page.mouse.click(x, y); await h.step(0.5); laid = true }
  }
  await press('station set')
  for (const [x, y] of [[700, 420], [760, 460], [640, 380], [820, 420], [560, 460]] as const) { await h.hover([x, y]); h.log('piece', x, y, await h.says('.run-hand')); await h.page.mouse.click(x, y); await h.step(0.4) }
  await press('track in hand')
  await h.shot('track')
}
