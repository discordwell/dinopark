// D313 and D308 on the page, by what the page says of itself: node .audit/see.ts OUT plan-line.ts 'seed=4&played=optimiser&days=5&lines=good&escape=none'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const tag = (): Promise<string> => h.says('.dp-full')
  /** A press as a hand makes it: down, some frames, up. */
  const presses = async (selector: string): Promise<void> => {
    const b = (await h.page.locator(selector).first().boundingBox())!
    await h.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await h.page.mouse.down()
    await h.page.waitForTimeout(60)
    await h.step(0.1)
    await h.page.waitForTimeout(60)
    await h.page.mouse.up()
    await h.step(0.3)
  }
  await h.step(1)
  await h.js((run) => { for (let i = 0; i < 9000 && !run.run().page; i++) { const r = run.run(); if (r.sealed) run.enter({ kind: 'open' }); if (r.escape) void run.answer(); run.skip(5); if (i % 40 === 0) run.step(0.01) } run.step(0.2) })
  for (let i = 0; i < 10 && (await h.says('.run-post button')); i++) { await h.click('.run-post button'); await h.step(0.6) }
  for (let i = 0; i < 24 && !/paper/.test(await h.says('.dp-advisor .say')); i++) await h.step(1)
  await h.click('.dp-advisor .say')
  await h.step(0.6)
  h.log('open', (await h.says('.run-page')).replace(/\s+/g, ' '))
  await h.page.locator('.run-page input').click()
  await h.page.keyboard.type('She ')
  await h.step(0.2)
  h.log('after four letters:', await tag())
  await h.page.keyboard.type('wanted to see the other side. Then she walked home, and nobody said a word about it to anybody.')
  await h.step(0.2)
  h.log('too long:', await tag())
  await presses('.run-page .go')
  h.log('pressed too long: tag', await tag(), '| field', await h.js(() => document.querySelector<HTMLInputElement>('.run-page input')!.value), '| said', JSON.stringify(await h.js((run) => run.run().page)))
  for (let i = 0; i < 41; i++) await h.page.keyboard.press('Backspace')
  await h.step(0.2)
  h.log('shorter:', await tag())
  await presses('.run-page .go')
  h.log('pressed ONCE: said', JSON.stringify(await h.js((run) => run.run().page)), '| still open:', (await h.says('.run-page')).length > 0)
  // The Garden's list, before and after the first thing stands.
  await h.page.locator('[data-tab="garden"]').first().click()
  await h.step(0.4)
  const list = (): Promise<string> => h.js(() => [...document.querySelectorAll<HTMLElement>('.dp-tile')].map((t) => { const b = t.getBoundingClientRect(); return `${t.dataset.id}@${Math.round(b.x)},${Math.round(b.y)}` }).join(' '))
  h.log('garden, pieces', await h.js((run) => run.run().park.decor?.length ?? 0), await list())
}
