// The end of a night on the built page (R370, src/game/app/nightEnd.ts): node tools/look/night-end-page.ts OUT [--kinds=town-5,town-2-dead,town-0-dead,gate,pad,held] [--sizes=1280x720,800x500,390x844] [--at=2.5,6,end] [--still]
// Each ending, so many seconds after its card has come (`end`: when the button is there; it says after how long, and what has the focus); `--still` with reduced motion asked for.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { EndingAct } from '../../src/contract/game.ts'
import type { MemberId } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'night-end')
const isle = playIsle(3, landingZoo(3), 'sensible', 22, { desk: 'good' }).isle, act = layLeg(isle, startJourney(isle)), men = act.park.detail
/** `town-N[-dead]`: N of his men by the lamp and, with `dead`, the others lost, one of them to the claw. */
function endOf(name: string): EndingAct {
  const [kind, n = '0', dead] = name.split('-'), there = kind === 'town' ? men.slice(men.length - Number(n)).map((m) => m.id) : []
  const lost = dead === undefined && kind === 'town' ? [] : kind === 'town' ? men.filter((m) => !there.includes(m.id)) : men.slice(0, 1)
  const fates = men.map((m) => { const k = lost.indexOf(m); return { member: m.id, name: m.name, fate: k < 0 ? ('survived' as const) : k === 0 ? ('culled' as const) : ('died' as const), ...(k < 0 ? {} : { shown: true }) } })
  const card = { ending: kind === 'held' ? 'contain' : 'escape', valuationM: 0, sold: false, sharePercent: 0, fates, hits: lost.slice(1).map((m) => ({ died: true, takenBy: m.id as MemberId, by: 'headline', cause: { kind: 'headline' } })), reloads: 0, breachSeconds: 4000, causedShare: 1, ...(kind === 'town' || kind === 'gate' ? { out: 'town' } : {}), ...(kind === 'town' ? { there } : {}) }
  return { version: act.version, seed: act.seed, act: 'ending', park: act.park, risk: act.risk, card } as unknown as EndingAct
}
const kinds = (flags.get('kinds') ?? 'town-5,town-2-dead,town-0-dead,gate,pad,held').split(','), sizes = (flags.get('sizes') ?? '1280x720,800x500,390x844').split(','), ats = (flags.get('at') ?? 'end').split(',')
await mkdir(out, { recursive: true })
await driveBuild(1800, async (page, url) => {
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  if (flags.has('still')) await page.emulateMedia({ reducedMotion: 'reduce' })
  await mkdir(join(root, 'dist', 'look-states'), { recursive: true })
  for (const kind of kinds) {
    await writeFile(join(root, 'dist', 'look-states', `end-${kind}.json`), JSON.stringify(endOf(kind)))
    for (const size of sizes) {
      const [width, height] = size.split('x').map(Number) as [number, number]
      await page.setViewportSize({ width, height })
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/end-${kind}.json`))
      await page.locator('.night-end').waitFor({ timeout: 60_000 })
      const t0 = Date.now()
      for (const at of ats) {
        if (at === 'end') await page.locator('.night-end button.come').waitFor({ timeout: 60_000 })
        else await page.waitForTimeout(Math.max(0, Number(at) * 1000 - (Date.now() - t0)))
        if (at === 'end') {
          const said = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('.night-end button')!, w = document.querySelector<HTMLElement>('.night-end .words')!, r = b.getBoundingClientRect(); return { button: b.textContent, focus: document.activeElement === b, inside: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, scrolls: w.scrollHeight > w.clientHeight + 1, words: w.innerText.replaceAll('\n', ' | ') } })
          console.log(`${kind} ${size}: the button after ${((Date.now() - t0) / 1000).toFixed(1)} s "${said.button}" focus ${said.focus} inside ${said.inside} scrolls ${said.scrolls}: ${said.words}`)
          await page.waitForTimeout(1500)
        }
        await page.screenshot({ path: join(out, `${kind}-${size}-${at}.jpg`), type: 'jpeg', quality: 88 })
      }
    }
  }
})
