// day-6's zoo in month 2: what of the statue's panel moves as names are clicked (D281), where the view is after a moment is picked (D282), the wheel over the star (D280), a rack over a pen (D283), the offer's card.
// node .audit/see.ts OUT plan-statue.ts 'headless=0'
import { readFileSync } from 'node:fs'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const kept = JSON.parse(readFileSync('.audit/month2.json', 'utf8')) as Record<string, string>
  await h.page.addInitScript(() => { (window as any).__handClock = undefined })
  await h.page.evaluate((all) => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, kept)
  await h.page.goto(h.page.url().replace(/index\.html.*$/, 'index.html'))
  await h.page.waitForTimeout(6000)
  h.log('title', (await h.page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ')).join(' | '))).slice(0, 500))
  await h.page.locator('.plate button.go').first().click({ timeout: 20_000 }).catch(() => h.log('no button to go on'))
  await h.page.waitForTimeout(4000)
  await h.page.waitForFunction(() => (window as any).__run !== undefined, undefined, { timeout: 60_000 })
  const stage = await h.js((run) => [run.run().stage, run.run().move?.month, run.run().park.pens.map((p: any) => p.name).join()])
  h.log('zoo', JSON.stringify(stage))
  if (await h.js(() => !/Paused/.test(document.body.innerText))) await h.page.keyboard.press('Space')
  await h.step(1)
  h.log('says', await h.says('.dp-advisor .say'))
  await h.click('.fb-pal [data-tab=garden]')
  await h.click('.fb-pal [data-id=statue]')
  await h.step(0.5)
  const rows = (): Promise<any> => h.js(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>('.fb-pal .under [data-action=whose], .fb-pal .under .gd-lives')].map((b) => [b.dataset.i ? b.innerText : 'moments', [Math.round(b.getBoundingClientRect().left), Math.round(b.getBoundingClientRect().top), Math.round(b.getBoundingClientRect().height)]])))
  const names = await h.js(() => [...document.querySelectorAll<HTMLElement>('.fb-pal .under [data-action=whose]')].map((b) => b.dataset.i)) as string[]
  const scroll = (): Promise<any> => h.js(() => { const p = document.querySelector('.fb-pal')!; return [p.scrollTop, p.scrollHeight, p.clientHeight] })
  h.log('before', JSON.stringify(await rows()), JSON.stringify(await scroll()))
  await h.shot('statue')
  for (const i of names) { await h.js((_r, k: string) => document.querySelector<HTMLElement>(`.fb-pal .under [data-action=whose][data-i="${k}"]`)!.click(), i); await h.step(0.3); h.log('after', i, JSON.stringify(await rows()), JSON.stringify(await scroll()), '|', await h.says('.fb-pal .gd-lives')) }
  // Out over the zoo and back: what the far hint does to it.
  for (let k = 0; k < 4; k++) { await h.page.mouse.move(700, 420); await h.page.mouse.wheel(0, 100); await h.step(0.2) }
  await h.step(0.4)
  h.log('from afar', JSON.stringify(await rows()), JSON.stringify(await scroll()), '|', await h.says('.fb-pal .gd-hint'))
  // A moment of Moss's: where the view goes.
  const moss = await h.js((run) => run.run().park.pens.find((p: any) => p.name === 'Moss')?.id)
  await h.js((_r, k: string) => document.querySelector<HTMLElement>(`.fb-pal .under [data-action=whose][data-i="${k}"]`)!.click(), String(moss))
  for (let k = 0; k < 5; k++) { await h.page.mouse.move(700, 420); await h.page.mouse.wheel(0, -100); await h.step(0.2) }
  await h.page.keyboard.down('s'); await h.step(1.2); await h.page.keyboard.up('s'); await h.step(0.2)
  const star = (): Promise<any> => h.js(() => { const b = [...document.querySelectorAll<HTMLElement>('.dp-edge:not([hidden])')][0]; return b && { cls: b.className, x: b.getBoundingClientRect().left + 15, y: b.getBoundingClientRect().top + 15 } })
  await h.js(() => { const b = [...document.querySelectorAll<HTMLElement>('.fb-pal .gd-lives > div:not(.no) button')].at(-1); b?.click() })
  await h.step(0.05)
  h.log('star as it is picked', JSON.stringify(await star()))
  await h.step(1.4)
  const at = await star() as any
  h.log('star after', JSON.stringify(at))
  await h.shot('moment')
  if (at) {
    // The page's width of one cell, wherever two beside each other are on it.
    const wide = (): Promise<any> => h.js((run) => { for (let i = 0; i < 1500; i++) { const a = run.screenAt(i), b = run.screenAt(i + 1); if (a && b && i % 30 < 29) return Math.round(Math.abs(b.x - a.x) * 10) / 10 } return null })
    const c = await wide()
    await h.page.mouse.move(at.x, at.y); await h.page.mouse.wheel(0, 100); await h.step(0.3)
    const d = await wide()
    h.log('wheel over the star', JSON.stringify([c, d]))
  }
  await h.page.keyboard.press('Escape')
  // A rack over a pen that has none.
  const bare = await h.js((run) => { const r = run.run().park, p = r.pens.find((q: any) => q.name === 'Quill') ?? r.pens.at(-1); return { corner: p.corner, name: p.name } }) as any
  await h.click('.fb-pal [data-id=rack]')
  const mid = await h.js((run, c: number) => {
    const pens = run.run().park.pens as any[], sides: Record<string, number> = { gallimimus: 3, dilophosaurus: 3, velociraptor: 3, diplodocus: 5, tyrannosaurus: 5 }, n = pens.map((p) => (sides[p.species] ?? 4) ** 2), all = n.reduce((a, b) => a + b, 0)
    const mean = (of: (x: number) => number): number => pens.reduce((s, p, i) => s + n[i]! * (of(p.corner) + (sides[p.species] ?? 4) / 2), 0) / all
    run.look((c % 30 + 2 - mean((x) => x % 30)) * 24, (Math.floor(c / 30) + 2 - mean((x) => Math.floor(x / 30))) * 24, 3)
    for (let i = 0; i < 4; i++) run.step(0.5)
    return run.screenAt(c + 31 * 2 + 1) ?? run.screenAt(c)
  }, bare.corner) as any
  if (mid) { await h.hover([mid.x, mid.y]); await h.step(0.4); h.log('rack over', bare.name, await h.says('.run-hand')); await h.shot('rack') } else h.log('off the window', bare.name)
}
