// The mason's card on the morning after; yes lays the stone in the hand; it stands; a plate on it; moved; taken up; another page, no.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => run.enter('landing'))
  await h.step(4)
  h.log('half', await h.js((run) => run.view?.()?.half ?? null))
  const names = ['Okafor', 'Marsh', 'Dana', 'Abara']
  const offer = () => h.js((run, names) => { const r = run.run(); r.isle = { ...r.isle, stone: { names, on: r.isle.day } } }, names)
  await h.click('.ar .tools button:has-text("Garden")').catch(() => h.log('no Garden'))
  await h.step(0.3)
  h.log('before', await h.says('.ar .tools'))
  await offer()
  await h.step(0.6)
  h.log('card', await h.says('.run-offer'))
  await h.shot('mason', { x: 860, y: 0, width: 420, height: 560 })
  await h.click('.run-offer [data-do="yes"]')
  await h.step(0.4)
  h.log('yes', await h.js((run) => run.run().isle.stone), '|', await h.says('.ar .tools'), '| on:', await h.says('.ar .tools .dp-tile.on'))
  let at: [number, number] | null = null
  for (let y = 300; y < 640 && !at; y += 12) for (let x = 420; x < 860 && !at; x += 14) {
    await h.page.mouse.move(x, y)
    await h.js((run) => run.step(0.03))
    const s = await h.says('.ar .tip')
    if (/No charge/i.test(s)) { at = [x, y]; h.log('hand', s) }
  }
  h.log('at', at)
  if (!at) return h.shot('nowhere')
  await h.step(0.3)
  await h.shot('hand')
  await h.click(at)
  await h.step(1)
  const stands = () => h.js((run) => run.run().isle.areas.flatMap((a: any) => [...(a.site.decor ?? []).filter((p: any) => p.kind === 'stone').map((p: any) => ({ in: a.id, ...p })), ...(a.site.crated ?? []).filter((p: any) => p.kind === 'stone').map((p: any) => ({ crate: a.id, ...p }))]))
  h.log('stands', JSON.stringify(await stands()), 'waits', await h.js((run) => run.run().isle.stone ?? null))
  await h.page.keyboard.press('Escape')
  await h.step(0.2)
  await h.click(at)
  await h.step(0.4)
  h.log('its card', await h.says('.run-piece'))
  if (await h.page.locator('.gd-plate').count()) {
    await h.page.locator('.gd-plate').click()
    await h.page.keyboard.type('They came with me', { delay: 5 })
    await h.page.keyboard.press('Enter')
    await h.step(0.4)
  }
  await h.shot('stands')
  await h.click('.run-piece button:has-text("Move")').catch(() => h.log('no Move'))
  await h.page.mouse.move(at[0] + 90, at[1] + 40)
  await h.step(0.3)
  h.log('moving', await h.says('.ar .tip'))
  await h.click([at[0] + 90, at[1] + 40])
  await h.step(0.4)
  h.log('moved', JSON.stringify(await stands()))
  await h.page.keyboard.press('Escape')
  await h.page.keyboard.press('Escape')
  await offer()
  await h.step(0.4)
  await h.click('.run-offer [data-do="no"]')
  await h.step(0.4)
  h.log('no', await h.js((run) => run.run().isle.stone ?? null), '|', await h.says('.run-offer'), '|', await h.says('.ar .tools'))
}
