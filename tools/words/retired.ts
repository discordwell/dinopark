/**
 * Words the pass has given up (TERMS.md: one name for each thing) that still stand in a line a player can meet by day, by file: what the lever could not see, a word alone in a gap above all.
 *   node tools/words/retired.ts [FILE-RE]
 */
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { dayLines } from '../dayWords.ts'
import { linesIn } from './strings.ts'

const GONE = /\b(works|lanes?|rails?|platforms?|ranges?|loops?|saddled?|saddles|lamps?|nests?|lays?|laying|young|hatchery|yard|hunters?|grazers?|drawn|wants?|metres|towers?|lent|guns|earshot|houses?|the bold|gate|rockets?|posts?|rack|mend(?:s|ed)?|shut|crate it|jars?|laboratory|twin|marks?|markings?|wire|falconer|fare|strip|we|our|ours|us|colours?|grey|stirred|ground)\b/i
const root = join(import.meta.dirname, '../..'), only = new RegExp(process.argv[2] ?? '.')
const day = new Set(dayLines(root).map((l) => l.file))
for (const file of globSync('src/**/*.ts', { cwd: root }).filter((f) => day.has(f) && only.test(f)).sort()) {
  const hits = linesIn(readFileSync(join(root, file), 'utf8')).filter((l) => !l.asked && GONE.test(l.text) && (l.within !== null || /[A-Z ]/.test(l.text)) && !/^[\w-]+\.[\w.-]+$|[;{]\s*\w+:|^#|px\b/.test(l.text.replaceAll('{}', 'x')))
  if (hits.length > 0) console.log(`\n## ${file}\n${hits.map((l) => `${l.line} ${l.key}: ${l.text}${l.within ? `   (in: ${l.within.text})` : ''}`).join('\n')}`)
}
