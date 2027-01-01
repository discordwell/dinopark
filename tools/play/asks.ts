/**
 * Pictures put before people who know nothing of the game, each asked one thing and given nothing else: no tool, no folder, no settings (newcomerHelper.ts `playOn` has its players so).
 *
 *   node tools/play/asks.ts OUT.json 'What ...?' a.jpg b.jpg ... [--each=2] [--model=opus] [--effort=high] [--who='You are ...']
 *
 * Each picture goes to `each` fresh readers, several pictures joined by + to one reader together. OUT.json: [{ pictures, reader, said }], word for word; the same on the screen.
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { flag } from './newcomerHelper.ts'

const [out, question, ...pictures] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string, ...string[]]
const who = flag('who', 'You are a person at home. You are shown a picture out of a game you have never seen and know nothing about.')

function asked(files: readonly string[]): Promise<string> {
  const content = [...files.map((f) => ({ type: 'image', source: { type: 'base64', media_type: extname(f) === '.png' ? 'image/png' : 'image/jpeg', data: readFileSync(f).toString('base64') } })), { type: 'text', text: question }]
  return new Promise((done) => {
    const c = spawn('claude', ['-p', '--model', flag('model', 'opus'), '--effort', flag('effort', 'high'), '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--system-prompt', who, '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'], { cwd: mkdtempSync(join(tmpdir(), 'reader-')), stdio: ['pipe', 'pipe', 'inherit'] })
    let all = ''
    c.stdout!.on('data', (d: Buffer) => { all += d })
    c.stdin!.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content } })}\n`)
    c.on('close', () => {
      const last = all.trim().split('\n').flatMap((l) => { try { const x = JSON.parse(l) as { type: string; result?: string; is_error?: boolean }; return x.type === 'result' ? [x] : [] } catch { return [] } }).at(-1)
      done(last?.is_error === true || last?.result === undefined ? `NO ANSWER: ${String(last?.result ?? all.slice(-300))}` : last.result)
    })
  })
}

const all = await Promise.all(pictures.flatMap((p) => Array.from({ length: Number(flag('each', '1')) }, async (_, i) => ({ pictures: p.split('+'), reader: i + 1, said: await asked(p.split('+')) }))))
writeFileSync(out, `${JSON.stringify(all, null, 1)}\n`)
for (const a of all) console.log(`--- ${a.pictures.map((p) => p.split('/').pop()).join(' + ')}, reader ${a.reader}\n${a.said}\n`)
