// edits by exact text, each of which must stand there exactly once: node .audit/edit.ts EDITS.json   [{file, from, to}]
import { readFileSync, writeFileSync } from 'node:fs'
const edits = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as { file: string; from: string; to: string }[]
const texts = new Map<string, string>()
for (const { file, from, to } of edits) {
  const text = texts.get(file) ?? readFileSync(file, 'utf8'), n = text.split(from).length - 1
  if (n !== 1) throw new Error(`${file}: stands ${n} times: ${from.slice(0, 90)}`)
  texts.set(file, text.replace(from, () => to))
}
for (const [file, text] of texts) writeFileSync(file, text)
console.log(`${edits.length} edits in ${texts.size} files`)
