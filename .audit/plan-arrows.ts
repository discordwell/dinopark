// D188: the arrow keys with a track in hand, on the island, the clock standing. Then the names: typed beside the box, and a plate's letters.
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const view = () => h.js((run) => { const v = run.view(); return [v.x, v.z, v.half].map(Math.round).join() })
  const press = async (what: string) => {
    const was = await view()
    await h.page.keyboard.press('ArrowRight')
    await h.step(0.3)
    const tapped = await view()
    await h.page.keyboard.down('ArrowLeft')
    await h.step(0.4)
    await h.page.keyboard.up('ArrowLeft')
    h.log(what, 'tap', was, '->', tapped, 'held back ->', await view())
  }
  await h.step(1)
  await h.js((run) => run.enter('landing'))
  await h.step(3)
  await h.page.keyboard.press('Space')
  await h.step(1)
  await press('paused, nothing')
  await h.click('.ar .tools button:has-text("Rides")')
  await h.step(0.5)
  await h.click('.ar .tools button:has-text("oaster")')
  await h.step(0.5)
  await press('picked')
  let at: readonly [number, number] | null = null
  for (let y = 280; y < 660 && !at; y += 50) for (let x = 380; x < 1000 && !at; x += 60) {
    await h.hover([x, y])
    const s = await h.says('.run-hand')
    if (/so far/.test(s) && !/in the way|No room|not/i.test(s)) { at = [x, y]; h.log('station', x, y, s) }
  }
  if (!at) return h.log('no station')
  await h.page.mouse.click(at[0], at[1])
  await h.step(0.6)
  await press('station down')
  let pieces = 0
  for (let k = 0; k < 14 && pieces < 3; k++) {
    const p: readonly [number, number] = [at[0] + 40 + ((k * 53) % 160) - 60, at[1] + ((k * 37) % 160) - 80]
    await h.hover(p)
    const s = await h.says('.run-hand')
    if (!/so far/.test(s)) continue
    await h.page.mouse.click(p[0], p[1])
    await h.step(0.5)
    pieces++
    h.log('piece at', p.join(), s.slice(0, 120))
  }
  await press('track in hand')
  await h.shot('track')
  await h.page.keyboard.press('Escape')
  await h.step(0.5)
  // A name typed with the card open and its box not clicked.
  await h.click('.threat')
  await h.step(2)
  h.log('card', (await h.says('.run-animal .dp-panel, .run-animal')).slice(0, 60), await h.js(() => [...document.querySelectorAll('input[maxlength]')].filter((b) => b.getClientRects().length).map((b) => (b as HTMLInputElement).value)))
  const speed = () => h.js(() => (document.querySelector('.run-money') as HTMLElement)?.innerText.replace(/\s+/g, ' ').slice(0, 60))
  h.log('clock', await speed())
  await h.page.keyboard.type('TIG 1R', { delay: 60 })
  await h.step(0.3)
  h.log('typed', await h.js(() => [...document.querySelectorAll('input[maxlength]')].filter((b) => b.getClientRects().length).map((b) => (b as HTMLInputElement).value)), 'clock', await speed())
  await h.page.keyboard.press('Enter')
  await h.step(0.5)
  h.log('named', await h.js((run) => run.isle().areas.flatMap((a: any) => a.site.pens.map((p: any) => p.name)).join()))
}
