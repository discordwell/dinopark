// Usage: pnpm play:headless
// Boots the built game with ?headless=1 and saves shots/play/00-boot.png. Later stages extend this to play a whole run.
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from './drive.ts'

await driveBuild(120, async (page, url) => {
  await page.goto(url('index.html?headless=1'))
  await page.waitForFunction(() => window.__dino?.ready === true)
  const dir = join(root, 'shots', 'play')
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: join(dir, '00-boot.png') })
  console.log('shots/play/00-boot.png')
})
