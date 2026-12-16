import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'

const dir = join(root, 'shots/style/canopy')
await mkdir(dir, { recursive: true })
await driveBuild(240, async (page, url) => {
  let plateReady = false
  async function shoot(view: string, t: number, clip?: string) {
    const params = new URLSearchParams({ view, t: String(t) })
    if (clip) params.set('clip', clip)
    if (clip && plateReady) {
      await page.evaluate(([name, seconds]) => window.__setSpecimenPose!(name, seconds), [clip, t] as const)
    } else {
      await page.goto(url('style-canopy.html?' + params))
    }
    await page.waitForFunction(() => window.__viewerReady)
    plateReady = view === 'specimen'
    const stats = await page.evaluate(() => window.__stats)
    if (!stats || stats.scene.calls < 1 || stats.animal.triangles > 20000 || stats.animal.calls > 26) {
      throw new Error('Invalid render statistics for ' + params)
    }
    const name = clip ? 'apex-' + clip + '-mid' : view
    await page.screenshot({ path: join(dir, name + '.png') })
    console.log(name, stats)
  }
  await shoot('builder', .6)
  await shoot('eye-day', .52)
  await shoot('eye-breach', .46)
  await shoot('chase', .39)
  for (const [clip, t] of Object.entries({ idle: .75, walk: .52, run: .47, attack: .49, roar: .87, death: .82 })) {
    await shoot('specimen', t, clip)
  }
})
