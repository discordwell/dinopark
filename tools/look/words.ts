// Usage: DRIVE_NO_BUILD=1 node tools/look/words.ts <state.json>... [--seconds 1] [--fps 4]
// Round fifteen, step 5 ("list every word still on screen in a night, counted"): the built game opened at each saved
// state, run on idle, and the words the page shows over the frame (its visible text, the HUD's and the help line's)
// printed with their count. Words drawn into the frame itself (the map's lettering, signs in the world) are not text
// and are listed by hand.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const seconds = Number(flag('--seconds', '1'))
const fps = Number(flag('--fps', '4'))
const states = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const all = new Map<string, number>()
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const state of states) {
    await writeFile(join(served, 'words.json'), await readFile(isAbsolute(state) ? state : join(root, state), 'utf8'))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/words.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < seconds * fps; i++) await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
    const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').trim()
    const words = text === '' ? [] : text.split(' ')
    for (const w of words) all.set(w, (all.get(w) ?? 0) + 1)
    console.log(`${basename(state, '.json')}: ${words.length} words: ${text}`)
  }
})
console.log(`every word: ${[...all.keys()].join(' ') || '(none)'}`)
