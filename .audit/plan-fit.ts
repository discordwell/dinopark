// D294 on the page: node .audit/see.ts OUT plan-fit.ts 'areas=1&seed=5&days=3&player=sensible&coasters=good'
import type { See } from './see.ts'

export async function plan(h: See): Promise<void> {
  const step = (n = 2): Promise<void> => h.js((run, v: any) => { for (let i = 0; i < v; i++) run.step(0.1) }, n as any)
  const move = async (x: number, y: number): Promise<void> => { await h.page.mouse.move(x, y); await step(2) }
  const hand = (): Promise<string> => h.says('.run-hand')
  const marks = async (): Promise<string[]> => (await h.js(() => [...document.querySelectorAll<HTMLElement>('.run-mark, [class*="mark"]')].filter((e) => e.getClientRects().length > 0 && /[A-Z]/.test(e.innerText) && e.innerText.length < 60).map((e) => e.innerText.replace(/\s+/g, ' ').trim()))) as string[]
  for (let i = 0; i < 6; i++) await h.step(0.5)
  await h.js(() => { for (const b of document.querySelectorAll<HTMLElement>('.run-card button')) b.click() })
  h.log('island', JSON.stringify(await h.js((run) => ({ day: run.isle().day, areas: run.isle().areas.map((a: any) => a.id), drawings: (run.isle().drawings ?? []).map((d: any) => d.name) }))))
  await h.js((run) => { run.enter('landing'); for (let i = 0; i < 12; i++) run.step(0.2) })
  const tab = (name: string): Promise<boolean> => h.js((_run, v: any) => { const b = [...document.querySelectorAll<HTMLElement>('.ar button')].find((e) => e.innerText.trim() === v); b?.click(); return b !== undefined }, name as any) as Promise<boolean>
  // The clock stands, or an animal gets out and all is put down.
  await h.page.keyboard.press('Space')
  h.log('rides', await tab('Rides'))
  await step(3)
  h.log('shelf', (await h.says('.ar .tools')).slice(0, 700))
  const taken = await h.js(() => { const b = [...document.querySelectorAll<HTMLElement>('.ar .tools button, .ar .tools [data-a], .ar .tools [data-action]')].find((e) => /half its price|came along/i.test(e.innerText)); b?.click(); return b?.innerText ?? null })
  h.log('taken', JSON.stringify(taken))
  await step(3)
  // Over the ground, square by square of the page: the places whose words differ most are kept.
  const seen: { x: number; y: number; n: number; says: string; marks: string[] }[] = []
  for (let y = 200; y <= 700; y += 50) for (let x = 330; x <= 960; x += 70) { await move(x, y); const says = await hand(), m = await marks(); if (/do(es)? not fit/.test(says)) seen.push({ x, y, n: new Set(m).size, says, marks: m }) }
  h.log('places that do not fit', seen.length)
  for (const s of seen.slice(0, 200).filter((_, i) => i % Math.max(1, Math.floor(seen.length / 14)) === 0)) h.log(s.x, s.y, s.says, '|', [...new Set(s.marks)].join(' / '))
  const most = [...seen].sort((a, b) => b.n - a.n)[0], edge = seen.find((s) => s.marks.some((m) => m.includes('Our land ends')) && s !== most)
  for (const [name, s] of [['reasons', most], ['edge', edge]] as const) if (s) { await move(s.x, s.y); await step(4); h.log(name, s.x, s.y, await hand()); await h.shot(name) }
  await h.page.keyboard.press('Escape')
  await step(3)
  // A keepers' yard in the hand, and then a pen where that lane or another stands.
  h.log('build', await tab('Build'))
  await step(3)
  const yard = await h.js(() => { const b = [...document.querySelectorAll<HTMLElement>('.ar .tools button, .ar .tools [data-a]')].find((e) => /keeper/i.test(e.innerText)); b?.click(); return b?.innerText ?? null })
  h.log('yard', JSON.stringify(yard))
  let best = { x: 0, y: 0, says: '' }
  for (let y = 240; y <= 680; y += 55) for (let x = 360; x <= 940; x += 80) { await move(x, y); const says = await h.says('.ar .tip, .run-hand, .ar .hand'); if (/feed/i.test(says) && says.length > best.says.length) best = { x, y, says } }
  if (best.x) { await move(best.x, best.y); await step(4) }
  h.log('yard over', best.x, best.y, best.says.slice(0, 300))
  await h.shot('yard')
  await h.page.keyboard.press('Escape')
  await step(3)
  h.log('animals', await tab('Animals'))
  await step(3)
  await h.js((run) => { const b = [...document.querySelectorAll<HTMLElement>('.ar .tools button, .ar .tools [data-a]')].find((e) => /triceratops|velociraptor|stegosaurus/i.test(e.innerText)); b?.click(); run.step(0.1) })
  let aside = { x: 0, y: 0, says: '' }
  for (let y = 240; y <= 680 && !aside.x; y += 40) for (let x = 360; x <= 940 && !aside.x; x += 45) { await move(x, y); const says = await h.says('.ar .tip, .run-hand, .ar .hand'); if (/in the way there/.test(says)) aside = { x, y, says } }
  h.log('aside', aside.x, aside.y, aside.says.slice(0, 400))
  if (aside.x) await h.shot('aside')
}
