/**
 * What somebody who knows nothing of the game says of single pictures of it: each reader is a fresh helper (newcomerHelper.ts says how: no tools, no settings, an empty folder) who is shown one picture after another, in an order of
 * his own, and asked the same of each.
 *
 *   node tools/play/readers.ts OUT.md PICTURES... [--readers=4] [--asks=FILE]
 *
 * In OUT.md: by picture, what each reader said of it, word for word.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { createRng } from '../../src/core/rng.ts'
import { flag } from './newcomerHelper.ts'

const [out, ...pictures] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, ...string[]]
const ASKS = flag('asks', '') === '' ? 'This is a picture of a computer game you have never seen. In at most five short sentences: What is this? What is urgent in it, and how do you see that? Where would you click first, and what do you expect to come of it? What on it do you not understand?' : readFileSync(flag('asks', ''), 'utf8').trim()

/** One picture, one answer; each is a session of its own, so that nobody learns the game from the picture before. */
const asks = (picture: string): Promise<string> => new Promise((done, fails) => {
  const c = spawn('claude', ['-p', '--model', flag('model', 'opus'), '--effort', flag('effort', 'medium'), '--tools', '', '--setting-sources', '', '--system-prompt', 'You are a person at home, looking at a picture of a game.', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'], { cwd: mkdtempSync(join(tmpdir(), 'reader-')), stdio: ['pipe', 'pipe', 'ignore'] })
  let all = ''
  c.stdout!.on('data', (d: Buffer) => { all += d })
  c.stdin!.end(`${JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: readFileSync(picture).toString('base64') } }, { type: 'text', text: ASKS }] } })}\n`)
  c.on('close', () => { const last = all.trim().split('\n').map((l) => { try { return JSON.parse(l) as { type: string; result?: string; is_error?: boolean } } catch { return null } }).filter((x) => x?.type === 'result').at(-1); if (last?.result && last.is_error !== true) done(last.result.trim()); else fails(new Error(`${picture}: ${String(last?.result ?? all.slice(-200))}`)) })
})
const readers = Number(flag('readers', '4')), jobs = Array.from({ length: readers }, (_, r) => pictures.map((p) => ({ r, p, at: createRng(r).fork(p).next() })).sort((a, b) => a.at - b.at)).flat(), said = new Map<string, string>()
mkdirSync(join(out, '..'), { recursive: true })
await Promise.all(Array.from({ length: Math.min(6, jobs.length) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const { r, p } = j; said.set(`${r}|${p}`, await asks(p).catch((e: unknown) => `(no answer: ${(e as Error).message})`)) } }))
writeFileSync(out, `# What fresh readers say of each picture, word for word\n\nEach answer is somebody else's, who has seen this one picture and nothing more of the game. Asked: "${ASKS}"\n\n${pictures.map((p) => `## ${basename(p)}\n\n${Array.from({ length: readers }, (_, r) => `**Reader ${r + 1}.** ${said.get(`${r}|${p}`)}`).join('\n\n')}`).join('\n\n')}\n`)
console.log(`${out}: ${pictures.length} pictures, ${readers} readers each`)
