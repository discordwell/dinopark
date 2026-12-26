// The control screen as a person meets it: no headless page, its own clock. node .audit/live.ts OUT 'seed=3&played=careful&days=3&escape=first' ...
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { driveBuild } from '../tools/drive.ts'

const [, , out = 'shots/live', ...queries] = process.argv
mkdirSync(out, { recursive: true })
await driveBuild(1500, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  let n = 0
  const says = (s: string) => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getClientRects().length > 0).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '), s)
  const shot = async (name: string) => { const file = `${String(++n).padStart(2, '0')}-${name}.jpg`; await page.screenshot({ path: join(out, file), type: 'jpeg', quality: 80 }); console.log('shot', file) }
  for (const q of queries) {
    await page.goto(url(`index.html?day=run&${q}`))
    const up = await page.waitForSelector('.ctl-bar', { timeout: 240_000 }).then(() => true, () => false)
    console.log(q, 'control room', up)
    if (!up) { await shot('none'); console.log((await says('body')).slice(0, 400)); continue }
    await page.waitForFunction(() => (window as any).__control?.beat() === 'fight', undefined, { timeout: 120_000 }).catch(() => console.log('no fight'))
    let last = '', sent = false, seen = false, scared = false
    for (let i = 0; i < 90; i++) {
      await page.waitForTimeout(400)
      const now = await page.evaluate(() => { const e = (window as any).__control?.escape(); return e ? { t: e.tick, beasts: e.beasts.map((b: any) => `${b.name} ${b.species} ${b.mood} darts ${b.darts} ${b.fate}`).join(), units: e.units.map((u: any) => `${u.id} ${u.kind} ${u.mode}`).join() } : null })
      const s = await says('.ctl-bar')
      if (s !== last) console.log(now?.t, now?.beasts, '|', s.slice(0, 380))
      last = s
      if (!now) break
      if (!seen && /follows us home/i.test(s)) { seen = true; await shot('feeds') }
      if (!sent && now.t > 200) { sent = true; console.log('sends', await page.evaluate(() => { const c = (window as any).__control, u = c.escape().units.find((x: any) => x.kind === 'team' && !x.grounded); return u ? c.order({ kind: 'send', unit: u.id, aim: { beast: 0 } }) : 'no men' }), now.units) }
      if (sent && !scared && /frightens/i.test(s)) { scared = true; await shot('scared') }
    }
  }
})
