import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../tools/drive.ts'

const dir = join(root, 'shots/look')
await mkdir(dir, { recursive: true })
await driveBuild(240, async (page, url) => {
  let plateReady = false
  async function shoot(view: string, t: number, clip?: string) {
    const params = new URLSearchParams({ view, t: String(t) })
    if (clip) params.set('clip', clip)
    if (plateReady && clip) {
      await page.evaluate(([name, seconds]) => window.__setSpecimenPose!(name, seconds), [clip, t] as const)
    } else {
      await page.goto(url('look.html?' + params))
    }
    await page.waitForFunction(() => window.__viewerReady)
    plateReady = view === 'specimen'
    const stats = await page.evaluate(() => window.__stats)
    if (!stats || stats.scene.calls < 1 || stats.animal.triangles > 20000 || stats.animal.calls > 8) {
      throw new Error('Invalid render statistics for ' + params)
    }
    for (const [name, cost] of Object.entries(stats.plants)) {
      if (cost.triangles >= 1500) throw new Error(name + ' exceeds the plant triangle budget')
    }
    const name = clip ? 'apex-' + clip + '-mid' : view
    await page.screenshot({ path: join(dir, name + '.png') })
    console.log(name, stats.animal, stats.scene)
    if (view === 'builder') console.log('Plant prototypes', stats.plants)
  }
  await shoot('builder', .6)
  await shoot('eye-day', .52)
  await shoot('eye-breach', .46)
  await shoot('chase', .39)
  await page.goto(url('look.html?view=specimen&t=0'))
  await page.waitForFunction(() => window.__viewerReady)
  plateReady = true
  const lengths = await page.evaluate(() => window.__clipLengths!)
  for (const [clip, duration] of Object.entries(lengths)) await shoot('specimen', duration / 2, clip)
})
