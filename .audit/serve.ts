// builds the page once and serves it, then runs a command with its address as URL, and ends: node .audit/serve.ts 'COMMAND with $URL'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { build } from 'vite'

const root = resolve(import.meta.dirname, '..'), dist = join(root, 'dist')
if (process.env.DRIVE_NO_BUILD !== '1' || !existsSync(join(dist, 'index.html'))) await build({ root, logLevel: 'error' })
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const server = createServer((q, s) => { const p = join(dist, decodeURIComponent(new URL(q.url!, 'http://x').pathname)); readFile(p).then((b) => { s.setHeader('content-type', TYPES[extname(p)] ?? 'application/octet-stream'); s.end(b) }, () => { s.statusCode = 404; s.end() }) })
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
const { port } = server.address() as { port: number }
const child = spawn('bash', ['-c', process.argv[2]!], { stdio: 'inherit', env: { ...process.env, URL: `http://127.0.0.1:${port}/index.html` } })
child.on('close', (code) => { server.close(); process.exit(code ?? 1) })
