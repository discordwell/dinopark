// Usage: node tools/look/door-programs.ts [--parks compact,sprawling,exposed] [--seconds 20]
// Look round twenty-three, step 6: the door's profile spent 4 to 5% of the page's own time in getProgramInfoLog, the
// call three makes after compiling a shader program. A program compiled again and again stalls software GL for whole
// frames. This opens each test park at its door on the built page (dist), steps the night by hand standing, then
// walking with W held and turning, and prints how many programs exist every second and the names of those that came
// after the first second.
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const parks = flag('--parks', 'compact,sprawling,exposed').split(',')
const seconds = Number(flag('--seconds', '20'))

await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const park of parks) {
    await page.goto(url(`index.html?park=${park}&attack=door&headless=1`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const programs = () => page.evaluate(() => (window as unknown as { __fpPrograms: () => string[] }).__fpPrograms())
    const counts: number[] = []
    let first: string[] = []
    for (let s = 0; s < seconds; s++) {
      const walking = s >= seconds / 2
      await page.evaluate((walking) => {
        const d = window.__dino!
        for (let i = 0; i < 30; i++) {
          if (walking) d.act({ hold: { moveZ: 1, yawDelta: 0.02 } })
          d.step(1 / 30)
        }
      }, walking)
      const now = await programs()
      if (s === 0) first = now
      counts.push(now.length)
    }
    const last = await programs()
    const later = last.filter((p) => !first.includes(p))
    const named = new Map<string, number>()
    for (const p of later) named.set(p.split(' ')[0]!, (named.get(p.split(' ')[0]!) ?? 0) + 1)
    console.log(`${park}: programs each second ${counts.join(' ')}; after the first second ${later.length}: ${JSON.stringify(Object.fromEntries(named))}`)
  }
})
