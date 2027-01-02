/**
 * What the page says at the places where four players were misled (boat-in/report.md of 2027-01-02), each in the game it happened in, as text and as a picture.
 *   node tools/areas/trueShots.ts OUT [--dist=DIR] [--games=boat-in/games] [--only=1,5a] [--jobs=4] [--text]
 * OUT/<fault>.png is the page 1280 by 720, or the part of it that the fault is in; OUT/<fault>.txt what stands there. --text: no pictures, which takes a tenth of the time.
 *   node tools/areas/trueShots.ts sheet OUT.jpg BEFORE AFTER 1,2,5a     the two beside each other, a row a fault
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { stillPage } from '../drive.ts'
import { keptGame } from './keptGames.ts'
import { serveDist } from './twoRules/harness.ts'
import { LOOKS } from './trueLooks.ts'
import { pageHand, type Hand } from './pageHand.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, [first = 'out/true', ...rest] = args.filter((a) => !a.startsWith('--'))
export type Look = { readonly game: string; /** Animals get out by themselves. */ readonly live?: true; readonly asIs?: true; readonly does: (h: Hand) => Promise<void>; /** What of the page is read, and seen. */ readonly reads: string; readonly part?: string; /** A piece of the map: left, top, width, height. */ readonly piece?: readonly [number, number, number, number] }

async function one(page: Page, out: string, name: string, look: Look, says: boolean): Promise<void> {
  const h = pageHand(page)
  await look.does(h)
  const text = (await h.text(look.reads)) || '(nothing)'
  writeFileSync(join(out, `${name}.txt`), `${look.game}: ${text}\n`)
  console.log(`${name} ${look.game}: ${text.slice(0, 700)}`)
  if (says) return
  // `asIs`: a step on, and the page would show the next thing.
  if (!look.asIs) { await page.evaluate(() => { (window as unknown as { __still: boolean }).__still = false }); await h.step(0.05) }
  const box = look.piece ? { x: look.piece[0], y: look.piece[1], width: look.piece[2], height: look.piece[3] } : look.part ? await page.evaluate((s) => { const all = [...document.querySelectorAll<HTMLElement>(s)].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0), l = Math.min(...all.map((b) => b.left)), t = Math.min(...all.map((b) => b.top)), r = Math.max(...all.map((b) => b.right)), b = Math.max(...all.map((x) => x.bottom)); return all.length ? { x: Math.max(0, l - 12), y: Math.max(0, t - 12), width: Math.min(innerWidth, r + 12) - Math.max(0, l - 12), height: Math.min(innerHeight, b + 12) - Math.max(0, t - 12) } : null }, look.part) : null
  await page.screenshot({ path: join(out, `${name}.png`), ...(box ? { clip: box } : {}) })
}

if (first === 'sheet') {
  const [to, before, after, names] = rest as [string, string, string, string]
  const cells = names.split(',').flatMap((n) => ([['before', before], ['after', after]] as const).flatMap(([w, d]) => ['-label', `${n} (${LOOKS[n]!.game}), ${w}`, existsSync(join(d, `${n}.png`)) ? join(d, `${n}.png`) : 'xc:#333']))
  const made = spawnSync('montage', ['-background', '#111', '-fill', '#ddd', '-pointsize', '15', ...cells, '-tile', '2x', '-geometry', '620x420>+6+6', '-quality', '86', to])
  if (made.status !== 0) throw new Error(String(made.stderr))
} else {
  const out = resolve(first), only = flag('only', '').split(',').filter(Boolean), names = Object.keys(LOOKS).filter((k) => !only.length || only.some((o) => k === o || k.replace(/[a-z]+$/, '') === o))
  mkdirSync(out, { recursive: true })
  const { url, close } = await serveDist(resolve(flag('dist', 'dist'))), browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const waiting = [...names]
  await Promise.all(Array.from({ length: Number(flag('jobs', '4')) }, async () => {
    for (let name = waiting.shift(); name !== undefined; name = waiting.shift()) {
      const look = LOOKS[name]!, g = keptGame(resolve(flag('games', 'boat-in/games')), look.game), context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage()
      page.on('pageerror', (e) => console.log(`${name} THREW ${e.message}`))
      try {
        await page.addInitScript(keepPointerInPage); await page.addInitScript(stillPage, true)
        await page.addInitScript(([k, text]) => window.localStorage.setItem(k!, text!), [g.store, g.text] as const)
        await page.goto(`${url}/?headless=1&kept=1&seed=1${g.where === 'isles' ? '&areas=1' : `&day=run&played=careful${look.live ? '' : '&escape=none'}`}`)
        await one(page, out, name, look, args.includes('--text'))
      } catch (e) { console.log(`${name} ${look.game} BROKE OFF ${String(e).slice(0, 400)}`) }
      await context.close()
    }
  }))
  await browser.close(); close()
}
