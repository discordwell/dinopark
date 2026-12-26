// The island: THREAT's words with an animal's card open, and a young one's card with somebody speaking.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  h.log(await h.js((run) => JSON.stringify(run.isle().areas.map((a: any) => [a.id, a.site.pens.length, a.brood?.young?.length ?? 0]))))
  await h.step(6)
  await h.click('.threat')
  await h.step(2)
  h.log('says', await h.says('.ar .say .t'))
  h.log('card', (await h.says('.run-animal')).slice(0, 700))
  const box = async (s: string) => h.js((_run, q) => { const e = document.querySelector(q as string), b = e?.getBoundingClientRect(); return b && [b.left, b.top, b.right, b.bottom].map(Math.round) }, s)
  h.log('boxes', JSON.stringify([await box('.ar .say'), await box('.run-animal')]))
  await h.shot('threat')
  const area = await h.js((run) => run.isle().areas.find((a: any) => a.brood?.young?.length)?.id)
  h.log('young in', area)
  if (!area) return
  await h.js((run, id) => run.enter(id), area)
  await h.step(3)
  await h.page.keyboard.press('Escape')
  await h.click('.ar .tools button:has-text("Young")')
  await h.step(1)
  const row = h.page.locator('.ar .tools [data-young], .ar .tools .young, .ar .tools button:has-text("Grown")')
  h.log('rows', await row.count())
  if (await row.count()) await row.first().click()
  await h.step(1)
  await h.click('.threat')
  await h.step(0.5)
  if (await row.count()) await row.first().click()
  await h.step(1)
  h.log('says', await h.says('.ar .say .t'))
  h.log('boxes', JSON.stringify([await box('.ar .say'), await box('.ar .p.card')]))
  await h.shot('young')
}
