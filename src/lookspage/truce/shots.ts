// node src/lookspage/truce/shots.ts [compy gallimimus ...]
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { labSave } from './replay.ts'
import { ranges, slowTimes, stampTimes } from './views.ts'

const dir = join(root, 'shots/truce')
await mkdir(dir, { recursive: true })
await driveBuild(600, async (page, url) => {
  for (const [view, distances] of Object.entries(ranges)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(view)) continue
    const files: string[] = []
    await page.goto(url('look-truce.html?view=' + view))
    await page.waitForFunction(() => window.__viewerReady)
    for (const m of distances) {
      const shots = view === 'closing'
        ? ['original', 'warn'].flatMap(clip => [0, 0.12, 0.26, 2 / 7, 0.34, 0.42].map(t => ({ clip, t })))
        : view === 'stamp' || view === 'slow'
          ? (view === 'slow' ? slowTimes : stampTimes).map(t => ({ clip: 'attack', t }))
          : [
              { clip: 'eat', t: view === 'compy' ? 0.35 : view === 'velociraptor' ? 1.14 : 2.6 },
              { clip: 'idle', t: 1.14 }, { clip: 'warn', t: 1.14 },
            ]
      for (const pose of shots) {
        const data = await page.evaluate(({ m, clip, t }) => window.truceShot(m, clip, t), { m, ...pose })
        const path = join(dir, view + '-' + files.length + '.png')
        await writeFile(path, Buffer.from(data.split(',')[1]!, 'base64'))
        files.push(path)
      }
    }
    execFileSync('montage', [...files, '-tile', '3x', '-geometry', '+1+1', '-background', '#333', join(dir, view + '.png')])
    console.log(view, files.length)
  }
  if (process.argv.length === 2 || process.argv.includes('lab')) {
    await labSave()
    await page.goto(url('look-truce.html?view=lab'))
    await page.waitForFunction(() => window.__viewerReady)
    const file = join(dir, 'lab.png')
    await page.screenshot({ path: file })
    execFileSync('convert', [file, '-sample', '320x180!', file])
  }
})
