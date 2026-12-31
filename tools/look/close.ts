// Closes his hands on what they hold: searches how the wrist stands and every joint bends so that the balls of the fingers lie on the thing as it is drawn and no part of the hand is in it (close-of.ts). The holds, and
// what is held, are in close-holds.ts; what is found goes to src/assets/looks/brochure/ownhands/found.ts, which the game reads. Run it again when a hand or a thing is cut anew. What comes of it in the game holds.ts beside
// this measures.
//   node tools/look/close.ts [--only revolver,rifle] [--write] [--picture out.png] [--tries 6] [--hand drawnHand] [--as-is]
// `--as-is`: only measures and draws where each begins.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FOUND } from '../../src/assets/looks/brochure/ownhands/found.ts'
import type { Press } from '../../src/assets/looks/brochure/ink.ts'
import { createHand } from '../../src/assets/looks/brochure/ownhands/drawnHand.ts'
import { HAND } from '../../src/assets/looks/brochure/ownhands/hand.ts'
import { COUNTED, HOLDS, KEPT, laid, SPARE } from './close-holds.ts'
import { sheet } from './cut-view.ts'

const args = process.argv.slice(2), opt = (name: string): string | undefined => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined)
const only = opt('only')?.split(',') ?? Object.keys(HOLDS), dir = mkdtempSync(join(tmpdir(), 'close-')), said = new Map<string, string>()
for (const n of only) if (!(n in HOLDS)) throw new Error(`no hold called ${n}: ${Object.keys(HOLDS).join(' ')}`)
const run = (name: string): Promise<void> => new Promise((done) => {
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', new URL('./close-of.ts', import.meta.url).pathname, join(dir, name), '--only', name, '--hand', opt('hand') ?? 'drawnHand', '--tries', opt('tries') ?? '6', ...(args.includes('--as-is') ? ['--as-is'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
  let out = ''
  child.stdout.on('data', (d: Buffer) => { out += d.toString() })
  child.on('close', () => { said.set(name, out.trim()); done() })
})
/** Six side by side, each as soon as what it stands on is found. */
const waits = new Set(only), under = new Map<string, Promise<void>>()
const stands = (n: string): string[] => [...(HOLDS[n]!.needs ?? []), ...(HOLDS[n]!.from === undefined ? [] : [HOLDS[n]!.from!])].filter((x) => waits.has(x))
let free = 6
const queue: (() => void)[] = []
const turn = async (): Promise<void> => { if (free > 0) free--; else await new Promise<void>((go) => queue.push(go)) }
const leave = (): void => { const next = queue.shift(); if (next === undefined) free++; else next() }
const find = (n: string): Promise<void> => {
  let p = under.get(n)
  if (p === undefined) under.set(n, (p = (async () => { await Promise.all(stands(n).map(find)); await turn(); try { await run(n) } finally { leave() } })()))
  return p
}
await Promise.all(only.map(find))
for (const n of only) console.log(said.get(n))
const read = (n: string): unknown => { try { return JSON.parse(readFileSync(join(dir, `${n}.json`), 'utf8')) } catch { return undefined } }
if (args.includes('--write')) {
  const all: Record<string, unknown> = { ...FOUND }
  for (const n of only) { const got = read(n); if (got !== undefined) all[n] = got }
  // Where loose rounds come to lie on his skin: shut in three fingers, and in the open palm to be counted.
  const make = { press: { night: true, stock: undefined } as unknown as Press, hand: (side: 1 | -1) => createHand({ night: true, stock: undefined } as unknown as Press, side), found: () => { throw new Error('none') } }, places = (of: readonly (readonly [number, number, number])[]): string => `[${of.map((p) => `[${p.map((x) => Math.round(x * 1e4) / 1e4).join(', ')}]`).join(', ')}]`
  const lies = { spare: places(laid(make, SPARE, KEPT, 1.06)), counted: places(laid(make, COUNTED, HAND.cup, 1.06)) }
  const names = Object.keys(HOLDS).filter((n) => all[n] !== undefined), line = (o: unknown): string => JSON.stringify(o).replace(/"(\w+)":/g, ' $1: ').replace(/,(?=\S)/g, ', ').replace(/\{ /g, '{ ').replace(/\}/g, ' }').replace(/,  /g, ', ')
  writeFileSync(new URL('../../src/assets/looks/brochure/ownhands/found.ts', import.meta.url), `/** How his hands have hold of what they hold (hold.ts), as tools/look/close.ts found it: the wrist in the thing's own frame, metres and a quaternion, and every joint. Written by \`node tools/look/close.ts --write\`; nobody writes here by hand. */\nexport const FOUND = {\n${names.map((n) => `  ${n}: ${line(all[n])},`).join('\n')}\n} as const\n\n/** Where the middles of loose rounds are that lie across his palm, the right hand's frame: those shut in three fingers, and those lying open to be counted. */\nexport const LAID = { spare: ${lies.spare}, counted: ${lies.counted} } as const\n`)
}
const picture = opt('picture')
if (picture !== undefined) {
  const shown = only.flatMap((n) => { try { const b = readFileSync(join(dir, `${n}.rgb`)), k = b.length / 3; return [b.subarray(0, k), b.subarray(k, 2 * k), b.subarray(2 * k)] } catch { return [] } }), side = Math.round(Math.sqrt(shown[0]!.length / 3))
  sheet(picture, shown, side, side, 12)
}
