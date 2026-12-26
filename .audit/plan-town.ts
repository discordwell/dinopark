// The town he owns (R398) on the page: node .audit/see.ts OUT .audit/plan-town.ts 'areas=1&seed=5&days=7&player=sensible'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => { run.run().isle = { ...run.run().isle, cashM: 900 } })
  await h.step(1)
  await h.js(() => { document.querySelector<HTMLElement>('.ar [data-a="whole"]')?.click() })
  await h.step(1.5)
  await h.click('.ar [data-a="town"]')
  await h.step(1)
  h.log('said', await h.says('.ar .say'))
  await h.click('.ar [data-a="ourTown"]')
  await h.step(2)
  h.log('card', await h.says('.town-card'))
  await h.shot('town-as-it-was')
  await h.page.fill('.town-card input', 'Port Tansy', { timeout: 20_000 })
  await h.page.keyboard.press('Enter')
  await h.click('.town-card [data-t="roofs"][data-v="slate"]')
  await h.click('.town-card [data-t="who"][data-v="0"]')
  await h.step(1)
  h.log('said', await h.says('.ar .say'), '| home', await h.says('.ar .home'), '|', JSON.stringify(await h.js((run) => run.isle().townIs)))
  await h.shot('town-his')
  await h.page.keyboard.press('Escape')
  await h.step(2)
  h.log('shut', await h.says('.town-card'), '| pins', await h.says('.ar .area .nm'))
  await h.shot('town-from-afar')
}
