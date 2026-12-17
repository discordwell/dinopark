// node tools/diff-look.ts <saved shots/look> [shots/look]
// Playwright writes deterministic PNGs. Compare decoded RGBA too if the encodings differ.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const [, , before, after = 'shots/look'] = process.argv
if (!before) throw Error('Pass the saved shots/look directory')
const frames = (dir: string) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.png'))
const oldFrames = new Set(frames(before)), newFrames = new Set(frames(after))
const paths = [...new Set([...oldFrames, ...newFrames])].sort()
if (!paths.length) throw Error('No photographs')
const pixels = (file: string) => execFileSync('convert', [file, '-depth', '8', 'rgba:-'], { maxBuffer: 8 << 20 })
let changed = 0
for (const path of paths) {
  const a = join(before, path), b = join(after, path)
  if (!oldFrames.has(path) || !newFrames.has(path)) {
    console.log(path, oldFrames.has(path) ? 'missing' : 'added')
    changed++
    continue
  }
  const original = readFileSync(a), current = readFileSync(b)
  if (original.equals(current)) continue
  // Width and height are the first eight bytes of the PNG's IHDR data.
  if (!original.subarray(16, 24).equals(current.subarray(16, 24))) {
    console.log(path, 'dimensions changed')
    changed++
    continue
  }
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
