// The lobbyists are paid, and write: the letter stands until it is read.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const how = () => h.js((run) => `${run.run().stage} month ${run.run().move?.month} paid ${run.run().move?.paid} said ${run.run().move?.said} cash ${Math.round(run.run().park.cashM)}`)
  for (let i = 0; i < 4 && !(await how()).startsWith('closing'); i++) { await h.js((run) => { if (run.run().sealed) run.enter({ kind: 'open' }) }); await h.skipTo(7.2) }
  await h.step(1)
  h.log(await how())
  // The scripted builder has paid them long ago: as if it had been this month.
  await h.js((run) => { const r = run.run(); r.move = { ...r.move, paid: r.move.month, said: r.move.said.filter((x: string) => x !== 'noDice') } })
  h.log(await how())
  for (let i = 0; i < 3; i++) {
    await h.click('.pass').catch(() => h.log('no pass'))
    for (let s = 0; s < 8; s++) {
      await h.step(1)
      const card = await h.says('.run-card')
      if (/lobby/i.test(card)) { h.log('letter after', s + 1, 's:', card); await h.shot('letter'); await h.step(6); h.log('six seconds on', await h.says('.run-card')); return }
    }
    h.log(await how(), '|', await h.says('.run-card'))
  }
}
