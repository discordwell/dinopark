// Is every word still whole when the player makes the words larger (R338)? Opens each part of the game from the kept save of today's shapes, once with the words as the
// game comes and once at the largest, presses whatever can be pressed, and measures the words themselves after each press: one that runs out of the window with no way to scroll
// to it, one cut off by its box or by "…", one that lies under another panel. What is so at the ordinary size too is told apart: that is the card's own affair.
// Usage: node tools/big-words.ts OUT_DIR [WIDTHxHEIGHT] [part ...]     parts: first zoo closing escape move island far islandEscape night settings
//   OUT_DIR gets a picture of each state in which something was found at the largest size, and of each part as it opens.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { Page } from 'playwright'
import { areaSpec } from '../src/core/data/areas.ts'
import { shapesNow, type OldGame } from '../src/core/keep/old.ts'
import { keepZoo, zooOf } from '../src/core/keep/zooKeep.ts'
import { playRunning } from '../src/core/running/play.ts'
import { encodeGame } from '../src/game/app/gameSave.ts'
import { WORD_SIZES } from '../src/game/front/settings.ts'
import { driveBuild } from './drive.ts'

const [out = '.', size = '1280x800', ...only] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number) as [number, number]
const LARGEST = WORD_SIZES.at(-1)!
/** The most things pressed in one part. */
const PRESSES = 45
const old = JSON.parse(gunzipSync(readFileSync(new URL(`../src/core/keep/old/${shapesNow}.json.gz`, import.meta.url))).toString()) as OldGame
const saves: Record<string, string | null> = { first: null, settings: null }
for (const [part, { save }] of Object.entries(old.parts)) saves[part] = save
saves.far = saves.island!
const zoo = playRunning(5, 'careful', { leaves: true })
saves.move = encodeGame({ at: 'zoo', zoo: keepZoo(zooOf({ seed: 5, endsAt: 3, entries: zoo.entries, tick: zoo.run.tick })) }, Date.now())

interface Fault { readonly what: 'out of the window' | 'cut' | 'under'; readonly text: string; readonly at: string }
/** Every text on the page that is seen, and what is wrong with it. */
const faultsOn = (page: Page): Promise<Fault[]> => page.evaluate(() => {
  const faults: { what: 'out of the window' | 'cut' | 'under'; text: string; at: string }[] = []
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent!.trim(), el = n.parentElement!
    if (!text || el.closest('style,script,noscript,svg,canvas')) continue
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) continue
    const range = document.createRange()
    range.selectNodeContents(n)
    const r = range.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) continue
    const at = [el, el.parentElement, el.parentElement?.parentElement].map((x) => (x?.className && typeof x.className === 'string' ? `.${x.className.split(' ')[0]}` : (x?.tagName.toLowerCase() ?? ''))).reverse().join(' ')
    const say = (what: 'out of the window' | 'cut' | 'under'): void => { faults.push({ what, text: text.slice(0, 60), at }) }
    // What is on a screen that stands in a room is seen as far off as that.
    let far = false
    for (let up: HTMLElement | null = el; up; up = up.parentElement) if (getComputedStyle(up).transform.startsWith('matrix3d')) far = true
    if (far || el.closest('.run-float,.float')) continue
    let box = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, scrolls = false, cut = false
    for (let up: HTMLElement | null = el; up && up !== document.body; up = up.parentElement) {
      const s = getComputedStyle(up), b = up.getBoundingClientRect()
      if (/auto|scroll/.test(s.overflowY + s.overflowX)) { scrolls = true; break }
      if (/hidden|clip/.test(s.overflowX + s.overflowY) && b.width > 0 && (r.right > b.right + 2 || r.left < b.left - 2 || r.bottom > b.bottom + 3 || r.top < b.top - 3)) cut = true
      if (s.textOverflow === 'ellipsis' && up.scrollWidth > up.clientWidth + 1) cut = true
    }
    if (cut) { say('cut'); continue }
    if (scrolls) continue
    if (r.left < box.left - 1 || r.top < box.top - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1) { say('out of the window'); continue }
    const over = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)
    if (over && over.tagName !== 'CANVAS' && !el.contains(over) && !over.contains(el) && getComputedStyle(el).pointerEvents !== 'none') {
      const a = el.closest('.overlay>*'), b = over.closest('.overlay>*')
      // A sheet that fills the window lies over the rest by being one.
      const sheet = b?.getBoundingClientRect(), fills = sheet && sheet.width * sheet.height > 0.4 * innerWidth * innerHeight
      if (a !== b && !fills) say('under')
    }
  }
  return faults
})

const SKIPS = /close|done|×|full screen|mute|sound o|headphone|speaker|new zoo|delete|(load|save).*file|saved games/i
let bad = 0
mkdirSync(out, { recursive: true })
await driveBuild(3400, async (page, url) => {
  await page.setViewportSize({ width, height })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  for (const part of only.length ? only : Object.keys(saves)) {
    const known = new Set<string>()
    for (const words of [1, LARGEST]) {
      await page.goto(url('blank'))
      await page.evaluate(([save, words, through]) => {
        localStorage.clear(); sessionStorage.clear()
        if (save) { localStorage.setItem('dinopark.game', save); sessionStorage.setItem('dinopark.next', 'open') }
        localStorage.setItem('dinopark.settings', JSON.stringify({ words }))
        if (through) localStorage.setItem('dinopark.been', 'night')
      }, [saves[part] ?? null, words, part === 'settings' || part === 'night'] as const)
      await page.goto(url('index.html'))
      await page.waitForFunction(() => '__run' in window || '__areas' in window || '__dino' in window)
      await page.waitForTimeout(part === 'move' ? 9000 : 2500)
      // A tile that the list has not come to yet is transparent and takes no press: here each is scrolled to and pressed in one go.
      await page.addStyleTag({ content: '.half{opacity:1!important;pointer-events:auto!important}' })
      if (part === 'first') { await page.mouse.click(width / 2, height * 0.7); await page.waitForTimeout(1500) }
      if (part === 'settings') { await page.locator('.b-bar [data-b="book:menu"]').click(); await page.locator('.b-win [data-b="set:settings"]').click(); await page.locator('.set').waitFor() }
      if (part === 'far') {
        // The window of the island's gondola from zone to zone, opened at its first station.
        const at = await page.evaluate(() => {
          const g = (window as unknown as { __areas: import('../src/game/areas/areasGame.ts').AreasHooks }).__areas, { zone, post } = g.isle().far![0]!.posts[0]!, corner = post.what === 'station' ? post.corner : 0
          return { zone, x: ((corner % 30) + 1) * 24, z: (Math.floor(corner / 30) + 1) * 24 }
        })
        const s = areaSpec(at.zone), there = { x: s.x + at.x, z: s.z + at.z }
        await page.evaluate(({ zone, there }) => { const g = (window as unknown as { __areas: import('../src/game/areas/areasGame.ts').AreasHooks }).__areas; g.answer(); g.enter(zone); g.look({ ...there, half: 120 }) }, { zone: at.zone, there })
        await page.waitForTimeout(1500)
        const p = await page.evaluate(({ x, z }) => (window as unknown as { __areas: import('../src/game/areas/areasGame.ts').AreasHooks }).__areas.pageOf(x, z), there)
        await page.mouse.click(p.x, p.y)
        await page.waitForTimeout(700)
        console.log(`far at ${words}: ${(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-ride')].find((e) => e.checkVisibility())?.innerText ?? 'no window')).replace(/\s+/g, ' ').slice(0, 120)}`)
      }
      let shots = 0
      const pictured = async (name: string): Promise<void> => { writeFileSync(join(out, `${part}-${words}-${String(shots++).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-').slice(0, 30)}.jpg`), await page.screenshot({ type: 'jpeg', quality: 70 })) }
      const look = async (after: string): Promise<void> => {
        let found = 0
        for (const f of await faultsOn(page)) {
          const id = `${f.what}|${f.text.replace(/\d+/g, '#')}|${f.at}`
          if (known.has(id)) continue
          known.add(id)
          if (words === 1) { console.log(`${part} at the ordinary size, after ${after}: ${f.what}: "${f.text}" (${f.at})`); continue }
          found++; bad++
          console.log(`${part} at ${words}, after ${after}: ${f.what}: "${f.text}" (${f.at})`)
        }
        if (found) await pictured(after)
      }
      if (words !== 1) await pictured('opens')
      await look('it opens')
      // Whatever can be pressed, each once, by the words on it.
      const pressed = new Set<string>()
      let sheets = 0
      for (let i = 0; i < PRESSES; i++) {
        const next = await page.evaluate((done) => {
          for (const b of document.querySelectorAll<HTMLElement>('button,[role=button],[data-act],[data-kind]')) {
            // One further down a card that scrolls is as good as one in view.
            b.scrollIntoView({ block: 'nearest' })
            const r = b.getBoundingClientRect(), id = `${b.className}|${(b.getAttribute('aria-label') ?? b.textContent ?? '').trim().slice(0, 40)}`
            if (done.includes(id) || r.width < 4 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || (b as HTMLButtonElement).disabled) continue
            const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, top = document.elementFromPoint(x, y)
            if (top && (b.contains(top) || top.contains(b))) return { id, x, y }
          }
          return null
        }, [...pressed])
        if (!next) {
          // A sheet may lie over the rest: shut, and on with what is under it.
          const shut = await page.evaluate(() => {
            const b = [...document.querySelectorAll<HTMLElement>('button')].filter((x) => /^(✕|×|x|close|done|back)$/i.test((x.textContent ?? '').trim()) || /^(close|shut)$/i.test(x.getAttribute('aria-label') ?? '')).find((x) => { const r = x.getBoundingClientRect(); return r.width > 4 && document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)?.closest('button') === x })
            b?.click()
            return b !== undefined
          })
          if (!shut || ++sheets > 8) break
          await page.waitForTimeout(500)
          continue
        }
        pressed.add(next.id)
        if (SKIPS.test(next.id)) continue
        await page.mouse.click(next.x, next.y)
        await page.waitForTimeout(500)
        await look(`"${next.id.split('|')[1]}"`)
      }
      console.log(`${part} at ${words}: ${pressed.size} things pressed`)
    }
  }
})
console.log(bad ? `${bad} words are not whole at the largest size and are at the ordinary one` : 'every word is whole at the largest size, or is as it was at the ordinary one')
