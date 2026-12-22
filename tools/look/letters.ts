// Usage: node tools/look/letters.ts [outDir] [--sizes 1280x720,1920x1080] [--seed 1]
// Every party's letter as the builder shows it, played to by the follower's own run, at each window size: a picture
// (`<party>-<size>.png`) and, printed, each line's right edge against its sheet's and the size it is set at. Written for
// 2026-12-22's "The Animal Welfare Board" and "A tyrannosaur would make the headlines." running past the card's edge.
// DRIVE_NO_BUILD=1 uses the dist/ already built.
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { playFollower } from '../../src/core/testing/fbPlay.ts'
import { feedStep } from '../fb-drive.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : or)
const sizes = opt('--sizes', '1280x720,1920x1080').split(',').map((s) => s.split('x').map(Number) as [number, number])
const out = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(root, 'shots', 'letters'))
mkdirSync(out, { recursive: true })
const seed = Number(opt('--seed', '1'))
const run = playFollower(seed, (f) => f.beat.kind === 'end')

await driveBuild(900, async (page, url) => {
  await page.goto(url(`?seed=${seed}&headless=1`))
  await page.waitForFunction(() => window.__fb !== undefined)
  let past = false
  const seen = new Set<string>()
  const look = async (): Promise<void> => {
    // The night takes the builder off the page.
    const phase = await page.evaluate(() => (window.__fb?.step(0), window.__fb?.phase() ?? null))
    if (phase === null) past = true
    if (phase !== 'letter') return
    const party = await page.evaluate(() => document.querySelector('.fb-letter strong')?.textContent ?? '')
    if (party === '' || seen.has(party)) return
    seen.add(party)
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => window.__fb!.step(0))
      const lines = await page.evaluate(() => {
        const sheet = document.querySelector('.fb-letter')!.getBoundingClientRect()
        return ['strong', '.says', '.note'].flatMap((sel) => {
          const el = document.querySelector<HTMLElement>(`.fb-letter ${sel}`)
          return el === null ? [] : [{ line: el.textContent, at: getComputedStyle(el).fontSize, over: Math.round(el.getBoundingClientRect().right - sheet.right), inside: Math.round(sheet.right - el.getBoundingClientRect().right) }]
        })
      })
      for (const l of lines) console.log(`${width}x${height} ${l.over > 0 ? 'OVER' : 'fits'} by ${Math.abs(l.over)} px, set at ${l.at}: ${l.line}`)
      await page.screenshot({ path: join(out, `${party.replace(/[^A-Za-z]+/g, '-')}-${width}x${height}.png`) })
    }
  }
  await look()
  for (const step of run.steps) {
    if (past || step.kind === 'night') break
    await feedStep(page, step)
    await look()
  }
  console.log(`${seen.size} letters`)
})
