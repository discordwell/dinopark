// A play-test's steps again on the running hand, a picture after each of the lines asked for: node .audit/again.mjs STEPS PORT OUT LAST LINE,LINE,...
import { copyFileSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs'
const [, , file, port, out, last, shots] = process.argv
const lines = readFileSync(file, 'utf8').split('\n').filter(Boolean), want = new Set(shots.split(',').map(Number))
const ask = async (op) => (await fetch(`http://127.0.0.1:${port}/?${op}`)).text()
writeFileSync(`${out}/said.txt`, '')
for (let i = 1; i <= Math.min(Number(last), lines.length); i++) {
  const op = lines[i - 1].replace(/^.*?(?=op=)/, '')
  // Words are asked for only where a picture is.
  if (op === 'op=text' || op === 'op=shot' || op === 'op=clock') { if (!want.has(i)) continue } else await ask(op)
  if (!want.has(i)) continue
  const f = /(\/[^ ]+\.jpg)/.exec(await ask('op=shot'))?.[1]
  if (f) copyFileSync(f, `${out}/L${String(i).padStart(4, '0')}.jpg`)
  appendFileSync(`${out}/said.txt`, `== ${i} ${op}\n${(await ask('op=text')).replace(/\n+/g, ' | ')}\n`)
  console.log(i, op)
}
