// Run once with --baseline in the parent tree, then with --publish here.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { rows, views } from './views.ts'

const args = process.argv.slice(2)
const baseline = args.includes('--baseline')
const side = baseline ? 'before' : 'after'
const only = args.filter(s => !s.startsWith('--'))
const dir = join(root, 'shots/doors')
const docs = join(root, 'docs/art/looks/brochure/doors')
await mkdir(dir, { recursive: true })
await driveBuild(600, async (page, url) => {
  await page.goto(url('look-doors.html' + (baseline ? '?baseline' : '')))
  await page.waitForFunction(() => window.__viewerReady)
  for (const group of Object.keys(rows)) {
    if (only.length && !only.includes(group)) continue
    const files: string[] = []
    for (const [i, view] of views.entries()) {
      if (view.group !== group) continue
      const data = await page.evaluate(index => window.doorShot(index), i)
      const path = join(dir, view.name + '-' + side + '.png')
      await writeFile(path, Buffer.from(data.split(',')[1]!, 'base64'))
      files.push(path)
    }
    execFileSync('montage', [...files, '-tile', '3x', '-geometry', '+1+1', '-background', '#333', join(dir, group + '-' + side + '.png')])
    if (!baseline && args.includes('--publish')) {
      await mkdir(docs, { recursive: true })
      for (const suffix of ['-before.png', '-after.png'])
        await copyFile(join(dir, group + suffix), join(docs, group + suffix))
    }
    console.log(group, files.length)
  }
})
