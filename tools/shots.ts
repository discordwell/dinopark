// Usage: pnpm shots [asset ...]
// Saves shots/<asset>/<n>-<angle>.png for the four viewer angles at t=0 and shots/<asset>/<clip>.png
// halfway through the clip for every clip. With no names it shoots every registered asset.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { driveBuild, isFlat, root } from './drive.ts'

const ANGLE_NAMES = ['front', 'side', 'back', 'eye']
await driveBuild(process.argv.length > 2 ? 180 : 900, async (page, url) => {
  const show = async (query: Record<string, string>) => {
    await page.goto(url(`viewer.html?${new URLSearchParams(query)}`))
    await page.waitForFunction(() => window.__viewerReady === true)
    const info = await page.evaluate(() => window.__viewer)
    if (!info) throw new Error('viewer did not report what it shows')
    return info
  }
  const shoot = async (file: string) => {
    const png = await page.screenshot()
    const shown = relative(root, file)
    if (await isFlat(page, png)) throw new Error(`${shown} is one flat colour`)
    await writeFile(file, png)
    console.log(shown)
  }

  const { assets } = await show({ t: '0' })
  const names = process.argv.slice(2)
  const unknown = names.filter((name) => !assets.includes(name))
  if (unknown.length) throw new Error(`not registered: ${unknown.join(', ')}. Registered: ${assets.join(', ')}`)

  for (const asset of names.length ? names : assets) {
    const dir = join(root, 'shots', asset)
    await rm(dir, { recursive: true, force: true })
    await mkdir(dir, { recursive: true })
    const { clips, lengths } = await show({ asset, t: '0' })
    for (const [angle, name] of ANGLE_NAMES.entries()) {
      await show({ asset, angle: String(angle), t: '0' })
      await shoot(join(dir, `${angle}-${name}.png`))
    }
    for (const clip of clips) {
      await show({ asset, angle: asset.startsWith('animal.') ? '1' : '0', clip, t: String(lengths[clip]! / 2) })
      await shoot(join(dir, `${clip}.png`))
    }
  }
})
