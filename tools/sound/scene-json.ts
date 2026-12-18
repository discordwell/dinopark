// A scripted or measuring scene as a timeline file, so another build (an older commit's worktree)
// renders the very same scene: `node tools/sound/render.ts timeline <file.json>` there.
//
//   node tools/sound/scene-json.ts <scene> <out.json>
import { writeFileSync } from 'node:fs'
import { MEASURES, SCENES } from '../../src/soundpage/scenes.ts'

const [name, out] = process.argv.slice(2)
const make = (name && (SCENES[name] ?? MEASURES[name])) || null
if (!make || !out) throw new Error(`usage: node tools/sound/scene-json.ts <scene> <out.json>; scenes: ${[...Object.keys(SCENES), ...Object.keys(MEASURES)].join(' ')}`)
writeFileSync(out, JSON.stringify(make()))
