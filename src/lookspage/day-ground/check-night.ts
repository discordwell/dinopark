// Re-expose each existing still once, serially. Keep changed prints in
// shots for inspection, never write into another proof's packet.
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { subjects, captions } from '../night-life/views.ts'
import { names } from '../night-light/views.ts'
import { exposures } from '../night-read/views.ts'

// NIGHT_CONTROL can point at the difference directory made by running
// this same script on the control checkout. Other stills match the archive.
const control = process.env.NIGHT_CONTROL
const out = join(root, 'shots/day-ground', control ? 'against-control' : 'night')
await mkdir(out, { recursive: true })
async function check(batch: string, name: string, data: string) {
  const file = join(root, 'docs/art/looks/brochure/night-' + batch, name + '.png')
  const shot = Buffer.from(data.split(',')[1]!, 'base64')
  const before = control && join(control, batch + '-' + name + '.png')
  if (shot.equals(await readFile(before && existsSync(before) ? before : file))) return
  console.log('changed', batch, name)
  await writeFile(join(out, batch + '-' + name + '.png'), shot)
}
await driveBuild(1800, async (page, url) => {
  await page.goto(url('look-night-light.html?shoot'))
  await page.waitForFunction(() => window.__viewerReady)
  for (const v of names)
    await check('light', v + '-after', await page.evaluate((s) => window.nightLight(s, false).png, v))
  console.log('Light', names.length)
  await page.goto(url('look-night-read.html?shoot'))
  await page.waitForFunction(() => 'nightRead' in window)
  for (const v of exposures)
    await check('read', v.key + '-after', await page.evaluate((s) => window.nightRead(s).data, v))
  console.log('Read', exposures.length)
  await page.goto(url('look-night-life.html?shoot'))
  await page.waitForFunction(() => 'shoot' in window)
  for (const id of subjects) {
    for (const i of captions(id).keys())
      await check(
        'life',
        id + '-after-' + i,
        await page.evaluate(async ([s, i]) => (await window.shoot(s, i)).data, [id, i] as const),
      )
    console.log('Life', id, captions(id).length)
  }
})
