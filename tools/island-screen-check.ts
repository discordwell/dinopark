// Usage: pnpm check:island [--seeds=20] [--need=15]
// 07's check for its build order step 7 (the island screen, locked only), on the built page in a real browser: a
// scripted follower lands on each seed's island (`?island=1&seed=N&headless=1`, the page's clock moved only by its
// hooks) and does what each assistant line says, through the screen's own clicks: it opens every crate in the zone the
// crate line names ("Drop the crates here"), takes one cheap zone touching ours when the zone line says land far from
// town is cheap, and builds a resort in our zone when the beds-full line says one sleeps more. It reads only what the
// screen shows: the line on screen, the letter on the top bar, the hover's price, and where each zone is drawn. It
// passes when the council is met by month 4 on --need seeds of --seeds (07: 15 of 20), and when no word on the screen
// is missing from the judged lists (src/core/data/words.ts WORDS_JUDGED and ISLAND_WORDS_JUDGED; docs/design/words.md).
// Each failure is one sentence a person can act on.
import type { Page } from 'playwright'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { ISLAND_WORDS_JUDGED, WORDS_JUDGED } from '../src/core/data/words.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { ISLAND_LINES } from '../src/game/island/islandWords.ts'
import { driveBuild } from './drive.ts'

const arg = (name: string, fallback: number): number => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback)
const SEEDS = arg('seeds', 20)
const NEED = arg('need', 15)
/** The council's date: met by its month-4 letter, not in the bridge (07 section 19, step 7's check). */
const BY_MONTH = 4

declare global {
  interface Window { __island?: IslandHooks }
}

const tokens = (text: string): string[] =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/'s\b/g, '').split(/[^a-z']+/).map((t) => t.replace(/^'+|'+$/g, '')).filter((t) => t.length > 0)

interface Seen {
  readonly seed: number
  met: number | null
  readonly unjudged: Map<string, string>
  readonly did: string[]
}

async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
}

/** The words on screen now: the page's text, the hover's tip and every ticket (all in the DOM). */
const screenText = (page: Page): Promise<string> => page.evaluate(() => document.body.innerText)

async function read(page: Page, s: Seen, crateNames: Set<string>): Promise<void> {
  const judged = new Set([...WORDS_JUDGED, ...ISLAND_WORDS_JUDGED])
  const text = await screenText(page)
  for (const line of text.split('\n')) {
    if (crateNames.has(line.trim().toLowerCase())) continue
    for (const w of tokens(line)) if (!judged.has(w) && !crateNames.has(w) && !s.unjudged.has(w)) s.unjudged.set(w, line.trim())
  }
}

const zoneAt = (page: Page, zone: number) => page.evaluate((z) => window.__island!.zoneAt(z), zone)
const lineNow = (page: Page) => page.evaluate(() => window.__island!.line())
const letterNow = (page: Page) => page.evaluate(() => document.querySelector('.il .letter')?.textContent ?? '')
const clockOn = (page: Page, seconds: number) => page.evaluate((s) => window.__island!.seconds(s), seconds)

async function follow(page: Page, url: (file: string) => string, seed: number): Promise<Seen> {
  const s: Seen = { seed, met: null, unjudged: new Map(), did: [] }
  await page.goto(url(`?island=1&seed=${seed}&headless=1`))
  await ready(page)
  // Where things are drawn: the zones' places (what a person sees), which is ours, which touch it.
  const layout = await page.evaluate(() => {
    const f = window.__island!.view()
    return { landing: f.landing.zone, zones: f.zones.map((z) => ({ index: z.zone, x: z.x, y: z.y, land: z.land })) }
  })
  const crateNames = new Set((await page.$$eval('.il .crates button', (bs) => bs.map((b) => (b.textContent ?? '').trim().toLowerCase()))))
  const ours = layout.zones[layout.landing]!
  const clickZone = async (zone: number): Promise<void> => {
    const p = await zoneAt(page, zone)
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
  }
  let took = false
  let builtResort = false
  const heard = new Set<string>()
  const answer = async (): Promise<void> => {
    const line = await lineNow(page)
    if (line) heard.add(line)
    await read(page, s, crateNames)
    // The hand's first act (07 section 2, minute 0.3) and "This one's ours. Drop the crates here.": every crate into our zone.
    if (!heard.has('opened')) {
      for (;;) {
        const crate = await page.$('.il .crates button')
        if (!crate) break
        await crate.click()
        await clickZone(layout.landing)
        s.did.push('pen')
      }
      heard.add('opened')
    }
    // "Each square's a zone. Far from town it's dirt cheap.": one zone touching ours, its price read off the hover.
    if (!took && [...heard].includes(ISLAND_LINES.zone)) {
      const near = layout.zones.filter((z) => z.land === 'wild' && Math.max(Math.abs(z.x - ours.x), Math.abs(z.y - ours.y)) === 1)
      for (const z of near) {
        const p = await zoneAt(page, z.index)
        await page.mouse.move(p.x, p.y)
        const tip = await page.evaluate(() => document.querySelector('.il .tip')?.textContent ?? '')
        await read(page, s, crateNames)
        if (/\$4M$/.test(tip)) {
          await page.mouse.click(p.x, p.y)
          s.did.push(`take ${z.index}`)
          took = true
          break
        }
      }
    }
    // "Beds are full! A resort sleeps 40 more.": a resort in our zone.
    if (!builtResort && [...heard].includes(ISLAND_LINES.bedsFull)) {
      const b = await page.$('.il .build button')
      if (b) {
        await b.click()
        await clickZone(layout.landing)
        s.did.push('resort')
        builtResort = true
      }
    }
  }
  // The first frame: the hand hovers the land as it looks round, and the lines come as they come.
  const mid = await zoneAt(page, layout.zones.find((z) => z.land === 'wild')!.index)
  await page.mouse.move(mid.x, mid.y)
  for (let step = 0; step < (BY_MONTH + 1) * 4; step++) {
    await answer()
    const letter = await letterNow(page)
    if (!/^Island council/.test(letter) && s.met === null) {
      // Scored from the rules' record (met by its own date, not in the bridge); every act above was a click on the screen.
      const council = await page.evaluate(() => window.__island!.state().letters.decided.find((d) => d.id === 'council'))
      if (council?.how === 'first') s.met = council.month
      break
    }
    await clockOn(page, ISLAND_LOOK.monthSeconds / 4)
  }
  await read(page, s, crateNames)
  return s
}

await driveBuild(60 * 30, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const results: Seen[] = []
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = await follow(page, url, seed)
    results.push(r)
    console.log(`seed ${seed}: council ${r.met === null ? 'not met' : `met at month ${r.met}`} (${r.did.join(', ')})`)
  }
  const metBy = results.filter((r) => r.met !== null)
  console.log(`the follower met the council by month ${BY_MONTH} on ${metBy.length} of ${SEEDS} seeds (07 wants ${NEED})`)
  const unjudged = new Map<string, string>()
  for (const r of results) for (const [w, where] of r.unjudged) if (!unjudged.has(w)) unjudged.set(w, `seed ${r.seed}: "${where}"`)
  const failures: string[] = []
  if (metBy.length < NEED) {
    const missed = results.filter((r) => r.met === null).map((r) => r.seed)
    failures.push(`The follower met the island council by month ${BY_MONTH} on ${metBy.length} of ${SEEDS} seeds, short of ${NEED} (missed on seeds ${missed.join(', ')}): the guests the zoo's crates draw from our first zone fall short of the council's 30 there; look at the core's pens reading (R158: READINGS_SIM) and at what the screen's lines ask the player to do.`)
  }
  for (const [w, where] of unjudged) failures.push(`The word "${w}" is on the island's screen (${where}) and in no judged list: add it to ISLAND_WORDS_JUDGED in src/core/data/words.ts with its line in docs/design/words.md, or take it off the screen.`)
  for (const f of failures) console.error(`FAILED: ${f}`)
  if (failures.length) process.exitCode = 1
  else console.log('island screen check passed')
})
