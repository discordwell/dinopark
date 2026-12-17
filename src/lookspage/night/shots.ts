// node src/lookspage/night/shots.ts [--baseline] [turn station ...]
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../../../tools/drive.ts'
import { groups } from './views.ts'

const args = process.argv.slice(2)
const before = args.includes('--baseline')
const selected = args.filter(x => !x.startsWith('--'))
const dir = join(root, 'shots/night', before ? 'before' : 'after')
await mkdir(dir, { recursive: true })
await driveBuild(600, async (page, url) => {
  await page.goto(url('look-night.html' + (before ? '?baseline' : '')))
  await page.waitForFunction(() => window.__viewerReady)
  for (const [group, names] of Object.entries(groups)) {
    if (selected.length && !selected.includes(group)) continue
    const files: string[] = []
    for (const name of names) {
      const data = await page.evaluate(view => window.nightShot(view), name)
      const path = join(dir, name + '.png')
      await writeFile(path, Buffer.from(data.split(',')[1]!, 'base64'))
      files.push(path)
    }
    execFileSync('montage', [...files, '-tile', group === 'turn' ? '2x4' : '3x',
      '-geometry', '+1+1', '-background', '#333', join(dir, group + '.png')])
    console.log(group)
  }
})

// Publish only the sheets, keeping each original pixel. A close study
// places the control directly above its matching negative.
if (!before && args.includes('--publish')) {
  const { copyFile } = await import('node:fs/promises')
  const docs = join(root, 'docs/art/looks/brochure/night')
  await mkdir(docs, { recursive: true })
  for (const [group, names] of Object.entries(groups)) {
    if (selected.length && !selected.includes(group)) continue
    const path = join(dir, group + '.png')
    const base = join(dir, '..', 'before', group + '.png')
    if (names[0]?.startsWith('near-')) {
      execFileSync('convert', [base, path, '-append', join(docs, group + '.png')])
    } else {
      await copyFile(base, join(docs, group + '-before.png'))
      await copyFile(path, join(docs, group + '-after.png'))
    }
  }
}
