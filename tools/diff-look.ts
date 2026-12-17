// node tools/diff-look.ts <saved shots/look> [shots/look]
// Playwright writes deterministic PNGs. Compare decoded RGBA too if the encodings differ.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const [, , before, after = 'shots/look'] = process.argv
if (!before) throw Error('Pass the saved shots/look directory')
const frames = (dir: string) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.png'))
const paths = [...new Set([...frames(before), ...frames(after)])].sort()
if (!paths.length) throw Error('No photographs')
const pixels = (file: string) => execFileSync('convert', [file, '-depth', '8', 'rgba:-'], { maxBuffer: 8 << 20 })
let changed = 0
for (const path of paths) {
  const a = join(before, path), b = join(after, path)
  if (readFileSync(a).equals(readFileSync(b))) continue
  const left = pixels(a), right = pixels(b)
  if (left.length !== right.length) throw Error('Size changed in ' + path)
  let count = 0
  for (let i = 0; i < left.length; i += 4) if (left.readUInt32LE(i) !== right.readUInt32LE(i)) count++
  if (count) {
    console.log(path, count, 'pixels')
    changed++
  }
}
console.log(changed, 'changed of', paths.length)
if (changed) process.exitCode = 1
