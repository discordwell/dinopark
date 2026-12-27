// The photographer on day-7's island of day 4: a golden Hazel one step too far, moved nearer; and eggs at the second speed.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  await h.step(6)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button, .fb-letter button')) b.click() })
  await h.look('landing', 14, 13, 130)
  await h.step(4)
  h.log('row', await h.says('.ar .wish .wrote'))
  await h.shot('photographer')
  // The golden statue taken up and set at the corner where day-7 had it.
  const cash = (): Promise<number> => h.js((g) => g.isle().cashM)
  const was = await cash()
  h.log('moved', await h.js((g) => { const a = g.isle().areas[0], d = a.site.decor.find((x: any) => x.id === 13); return g.act({ do: 'site', area: 'landing', action: { type: 'decor', take: [13], put: [{ kind: 'statue', spot: d.spot - 8, turn: d.turn, look: d.look, ink: d.ink, model: { species: d.of.species, name: d.of.name, genes: d.of.genes } }] } }) }))
  await h.step(4)
  h.log('paid', (await cash() - was).toFixed(1), await h.says('.ar .say'), '| row', await h.says('.ar .wish .wrote'))
  await h.shot('paid')
  // On at the second speed till eggs come: what the clock does.
  await h.js((g) => { g.speed(2) })
  const on = (): Promise<string> => h.js(() => [...document.querySelectorAll('.keys [data-do="speed"]')].findIndex((b) => b.classList.contains('on')).toString())
  let clutches = await h.js((g) => g.isle().bred.clutches) as number
  for (let i = 0; i < 900; i++) {
    await h.step(2, 0.1)
    const now = await h.js((g) => g.isle().bred.clutches) as number, s = await on()
    if (now > clutches || s === '0') { h.log('clutches', clutches, now, 'speed', s, 'day', await h.js((g) => g.isle().day), await h.says('.run-card')); clutches = now; if (s === '0') { await h.shot(`slowed-${i}`); await h.js((g) => { g.speed(2) }) } }
    if (await h.js((g) => g.isle().day) as number >= 6) break
  }
}
