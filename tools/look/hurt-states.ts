// Usage: node tools/look/hurt-states.ts <out dir> <state.json>... [--ago 0]
// Look round nineteen (05 rule 3, staged): each saved breach state made hurt, as lane/gameplay 424d5efe's rules write
// it (`BreachState.hurt`: { at: the hit's tick, by }), --ago seconds after the hit, as <name>-hurt-<ago>.json, and well
// (no `hurt`), as <name>-well.json, for tools/look/stepped.ts. The rules on main neither write nor clear the field; it
// rides through their ticks unchanged, so the screen shows hurt until the state is opened well.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { TICK_HZ } from '../../src/core/data/scale.ts'

const args = process.argv.slice(2)
const i = args.indexOf('--ago')
const ago = i >= 0 ? Number(args[i + 1]) : 0
const [out, ...states] = args.filter((a, k) => !a.startsWith('--') && args[k - 1] !== '--ago')
if (!out || states.length === 0) throw new Error('usage: node tools/look/hurt-states.ts <out dir> <state.json>... [--ago 0]')
mkdirSync(out, { recursive: true })
for (const file of states) {
  const s = JSON.parse(readFileSync(file, 'utf8'))
  const name = basename(file, '.json')
  const { hurt: _, ...well } = s.breach
  writeFileSync(join(out, `${name}-well.json`), JSON.stringify({ ...s, breach: well }))
  writeFileSync(join(out, `${name}-hurt-${ago}.json`), JSON.stringify({ ...s, breach: { ...well, hurt: { at: s.breach.tick - Math.round(ago * TICK_HZ), by: 0 } } }))
  console.log(`${name}: well, hurt ${ago} s after the hit`)
}
