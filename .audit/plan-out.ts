// An escape on the page with everybody sent out: what is said when it is over. `&escape=first`: one after another.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) })
  await h.skipTo(10.5)
  for (let i = 0; i < 40; i++) { await h.step(1); if (await h.js((run) => run.control() !== null)) break }
  h.log('control up', await h.js((run) => run.control() !== null))
  await h.step(4)
  const evac = h.page.locator('.ctl-evac')
  h.log('tip', await evac.getAttribute('data-tip'))
  for (let i = 0; i < 8; i++) { await evac.click({ timeout: 5000 }).catch(() => {}); await h.step(0.5); if (await evac.evaluate((e) => e.classList.contains('on'))) { h.log('sent out after', i); break } }
  for (let i = 0; i < 120; i++) {
    await h.step(2)
    const up = await h.js((run) => run.control() !== null)
    const leave = h.page.locator('.ctl-leave:not([hidden])')
    if (up && i === 6) await h.shot('out')
    if (up && (await leave.count()) && (await leave.first().isVisible())) await leave.first().click({ timeout: 2000 }).catch(() => {})
    if (!up) { h.log('over after', i * 2); break }
  }
  for (let i = 0; i < 6; i++) { const s = await h.says('.dp-advisor .say'); if (s) h.log('says', s); if (i === 1) await h.shot('said'); await h.step(1) }
  h.log('escape', await h.js((run) => JSON.stringify({ met: run.run().met, out: run.run().today.escapesM })))
}
