// Plays a play-test's steps again on the running hand (tools/proof/hand.ts --step), as fast as it goes:
//
//   node tools/proof/replay.ts <steps.txt> <port> [first line] [last line]
//
// Prints each step's line number, wall milliseconds and the hand's clock line; every picture lands in the hand's folder.
import { readFileSync } from 'node:fs'
const [file, port, first = '1', last = '1e9'] = process.argv.slice(2) as [string, string, string?, string?]
const lines = readFileSync(file, 'utf8').split('\n').filter(Boolean)
for (let i = Number(first); i <= Math.min(lines.length, Number(last)); i++) {
  const began = performance.now()
  const said = await (await fetch(`http://127.0.0.1:${port}/?${lines[i - 1]!.replace(/^.*?(?=op=)/, '')}`)).text()
  console.log(i, Math.round(performance.now() - began), said.split('\n').find((l) => /^\d+\.\d (breach|ending|build)/.test(l)) ?? '')
}
