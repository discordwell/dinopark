// Usage: DRIVE_NO_BUILD=1 node tools/look/map-arrow.ts <out dir> [park | state.json] [yawDegrees...]
// Round fourteen, step 4 (stranger J read the map's arrow backwards for minutes, breach-j s12): the night just outside
// the door with the map taken (tools/look/outside.ts), the player turned to each yaw, the map held up, and the frame
// saved. The night is drawn as a 320 x 180 print and scaled up, so the screenshot shows the arrow at the print's size.
// Step 6: a saved state (tools/look/shots.ts's, a path) in place of the park holds the map up where it stands.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'
import { outside } from './outside.ts'

const [outArg, park = 'compact', ...yaws] = process.argv.slice(2)
if (!outArg) throw new Error('usage: node tools/look/map-arrow.ts <out dir> [park] [yawDegrees...]')
const out = join(root, outArg)
await mkdir(out, { recursive: true })
const start = park.endsWith('.json') ? JSON.parse(await readFile(join(root, park), 'utf8')) : await outside(park)
const name = basename(park, '.json')

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const deg of yaws.length ? yaws.map(Number) : park.endsWith('.json') ? [0] : [0, 90, 180, 270]) {
    const yaw = (deg * Math.PI) / 180
    const state = { ...start, breach: { ...start.breach, player: { ...start.breach.player, yaw: yaws.length || !park.endsWith('.json') ? yaw : start.breach.player.yaw, pitch: 0 } } }
    await writeFile(join(served, 'map-arrow.json'), JSON.stringify(state))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/map-arrow.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => window.__dino!.act({ hold: { map: true } }))
    for (let i = 0; i < 8; i++) await page.evaluate(() => window.__dino!.step(1 / 4))
    const file = join(out, `${name}-${String(deg).padStart(3, '0')}.png`)
    await page.screenshot({ path: file })
    console.log(file)
  }
})
