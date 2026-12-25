// The end of a night's picture (src/assets/looks/brochure/ui/nightEnd.ts) with no browser: node tools/look/night-end.ts [folder]
// Each ending as it is shown, 200 rows of it scaled up with hard pixels, at 1280 by 720, 800 by 500 and 390 by 844; and whole at 1600 by 1000. No words: those are the page's. Wants ImageMagick, whose own
// drawing knows paths, circles, ellipses, lines, groups, transforms, opacity and plain linear and radial gradients, and no filter, mask, clip, pattern, style sheet or text.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { nightEndPicture, type NightEndKind } from '../../src/assets/looks/brochure/ui/nightEnd.ts'
const dir = process.argv[2] ?? 'shots/night-end'
mkdirSync(dir, { recursive: true })
const all: readonly (readonly [string, NightEndKind, readonly number[]])[] = [['town-5', 'town', [0, 1, 2, 3, 4]], ['town-6', 'town', [0, 1, 2, 3, 4, 5]], ['town-2', 'town', [1, 4]], ['town-1', 'town', [2]], ['town-0', 'town', []], ['gate', 'gate', []], ['pad', 'pad', []], ['held', 'held', []]]
for (const [name, kind, there] of all) {
  const svg = nightEndPicture(kind, there), file = `${dir}/${name}.svg`
  writeFileSync(file, svg)
  execFileSync('magick', ['-background', '#000', file, '-resize', '1600x1000!', `${dir}/${name}-whole.png`])
  for (const [w, h] of [[1280, 720], [800, 500], [390, 844]] as const) {
    const cols = Math.round((200 * w) / h)
    execFileSync('magick', [`${dir}/${name}-whole.png`, '-resize', `${cols}x200^`, '-gravity', 'center', '-extent', `${cols}x200`, '-filter', 'point', '-resize', `${w}x${h}!`, `${dir}/${name}-${w}x${h}.png`])
  }
  console.log(`${name}: ${(svg.length / 1024).toFixed(1)} kB`)
}
