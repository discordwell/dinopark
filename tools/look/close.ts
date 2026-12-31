// Closes his hand on a thing: searches how the wrist stands and every joint bends so that the balls of the fingers lie on the thing as it is drawn and no part of the hand is in it (close-of.ts). Prints the hold as
// numbers for the rig, and draws each from three sides. The holds and what is held are in close-holds.ts. What comes of them in the game holds.ts beside this measures.
//   node tools/look/close.ts <out.png> --only revolver,rifle [--hand ownHand] [--tries 12] [--json out.json] [--as-is]
// `--as-is`: only measures and draws where each begins.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const args = process.argv.slice(2), only = args[args.indexOf('--only') + 1]!.split(',')
if (args.includes('--one')) {
  const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
  try {
    await server.ssrLoadModule('/tools/look/close-of.ts')
  } finally {
    await server.close()
  }
} else {
  // Each hold in a process of its own, five side by side; then their pictures one under the other.
  const dir = mkdtempSync(join(tmpdir(), 'close-')), waits = only.map((name, i) => ({ name, i })), said: string[] = []
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let w = waits.shift(); w !== undefined; w = waits.shift()) await new Promise<void>((done) => {
      const { name, i } = w!, rest = args.slice(1).filter((a, k, all) => a !== '--only' && all[k - 1] !== '--only' && a !== '--json' && all[k - 1] !== '--json')
      const child = spawn(process.execPath, [process.argv[1]!, join(dir, `${i}`), '--one', '--only', name, ...rest], { stdio: ['ignore', 'pipe', 'inherit'] })
      let out = ''
      child.stdout.on('data', (d: Buffer) => { out += d.toString() })
      child.on('close', () => { said[i] = out.trim(); done() })
    })
  }))
  console.log(said.join('\n'))
  const { sheet } = await import('./cut-view.ts')
  const made = only.flatMap((_, i) => { try { const b = readFileSync(join(dir, `${i}.rgb`)); return [b.subarray(0, b.length / 3), b.subarray(b.length / 3, (2 * b.length) / 3), b.subarray((2 * b.length) / 3)] } catch { return [] } })
  const side = Math.round(Math.sqrt(made[0]!.length / 3))
  sheet(args[0]!, made, side, side, 6)
  const j = args.indexOf('--json')
  if (j >= 0) writeFileSync(args[j + 1]!, JSON.stringify(Object.fromEntries(only.map((n, i) => [n, JSON.parse(readFileSync(join(dir, `${i}.json`), 'utf8'))])), null, 1))
}
