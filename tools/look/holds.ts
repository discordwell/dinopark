// How his hands have hold of what they hold, measured on the skin and on the things as they are drawn, over every step of every movement (holds-of.ts): how far the balls of the fingers are off what they hold, and how
// deep anything is in anything. No browser. Each kind of movement in a process of its own, side by side.
//   node tools/look/holds.ts [--only loading,rifle,...] [--json out.json] [--worst 1] [--steps]
// `--worst`: millimetres from which a depth is named with its step; `--steps`: every step over that, not the worst alone. In another tree: copy holds*.ts, solidOf.ts and bones.ts into it and run it there.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const args = process.argv.slice(2), opt = (name: string): string | undefined => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined)
const KINDS = ['empty', 'two', 'one', 'full', 'gun', 'rifle', 'took', 'dressing', 'carried', 'reach', 'hold'] as const
const kinds = opt('only')?.split(',') ?? [...KINDS]
if (args.includes('--one')) {
  const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
  try {
    const { measure } = (await server.ssrLoadModule('/tools/look/holds-of.ts')) as typeof import('./holds-of.ts')
    console.log(JSON.stringify(measure(kinds[0]!, args.includes('--steps') ? Number(opt('worst') ?? 1) : null)))
  } finally {
    await server.close()
  }
} else {
  const { rowsOf } = await import('./holds-table.ts')
  const started = Date.now(), all: import('./holds-of.ts').Row[] = []
  const run = (kind: string): Promise<void> => new Promise((done) => {
    const child = spawn(process.execPath, [process.argv[1]!, '--one', '--only', kind, ...(args.includes('--steps') ? ['--steps', '--worst', opt('worst') ?? '1'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let said = ''
    child.stdout.on('data', (d: Buffer) => { said += d.toString() })
    child.on('close', () => { const line = said.trim().split('\n').at(-1) ?? ''; if (line.startsWith('[')) all.push(...(JSON.parse(line) as import('./holds-of.ts').Row[])); else console.error(`${kind}: no answer\n${said}`); done() })
  })
  // Five at a time: more and they wait for one another.
  const waits = [...kinds]
  await Promise.all(Array.from({ length: 5 }, async () => { for (let k = waits.shift(); k !== undefined; k = waits.shift()) await run(k) }))
  all.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind))
  console.log(rowsOf(all, Number(opt('worst') ?? 1)))
  console.log(`${all.reduce((n, r) => n + r.steps, 0)} steps in ${((Date.now() - started) / 1000).toFixed(0)} s`)
  if (opt('json') !== undefined) writeFileSync(opt('json')!, JSON.stringify(all, null, 1))
}
