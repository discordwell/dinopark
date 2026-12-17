// node src/lookspage/truce/shots.ts [compy gallimimus ...]
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { ranges, stampTimes } from './views.ts'

const dir = join(root, 'shots/truce')
await mkdir(dir, { recursive: true })
await driveBuild(600, async (page, url) => {
  for (const [view, distances] of Object.entries(ranges)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(view)) continue
    const files: string[] = []
    for (const m of distances) {
      const shots = view === 'stamp' ? stampTimes.map(t => 'clip=attack&t=' + t) : [
        'clip=eat&t=' + (view === 'compy' ? 0.35 : view === 'velociraptor' ? 1.14 : 2.6),
        'clip=idle', 'clip=warn',
      ]
      for (const pose of shots) {
        await page.goto(url(`look-truce.html?view=${view}&m=${m}&${pose}`))
        await page.waitForFunction(() => window.__viewerReady)
        const data = await page.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL())
        const path = join(dir, view + '-' + files.length + '.png')
        await writeFile(path, Buffer.from(data.split(',')[1]!, 'base64'))
        files.push(path)
      }
    }
    execFileSync('montage', [...files, '-tile', '3x', '-geometry', '+1+1', '-background', '#333', join(dir, view + '.png')])
    console.log(view, files.length)
  }
})
