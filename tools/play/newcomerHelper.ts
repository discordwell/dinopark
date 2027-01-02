/**
 * What the two tools of the newcomer share (newcomer.ts the night, newcomerDay.ts the park by day): the held page asked by pieces of code, and a player who is a fresh helper with the tools he is given and nothing else
 * (`claude -p --tools ""`, no settings, an empty folder), so he can know nothing of the project. Whoever has looked at so many pictures stops and writes, and a fresh one goes on from his notes.
 */
import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { heardWords } from '../../src/core/data/heardWords.ts'
import { PLACE } from '../../src/core/data/sound.ts'
import { sideOf, type Heard } from '../../src/game/sound/ears.ts'

/** Below this a sound is not heard at all (nightPlay.ts HEARING.leastGain); below the second it is faint. */
export const LEAST = 0.05
const FAINT = 0.12

/** `--name=value` of the command line, or what is usual. */
export const flag = (name: string, usual: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? usual
export const pad = (n: number): string => String(n).padStart(4, '0')
export const pictures = (dir: string): number => (existsSync(join(dir, 'pictures')) ? readdirSync(join(dir, 'pictures')).filter((f) => /^\d+\.jpg$/.test(f)).length : 0)
/** The rows of `moves.jsonl`. */
export const linesOf = <T>(dir: string): T[] => (existsSync(join(dir, 'moves.jsonl')) ? readFileSync(join(dir, 'moves.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as T) : [])

/** What the page answers, however long it takes: `fetch` gives up after five minutes, and a move that draws a whole island for the first time was lost by it. */
const asked = (port: number, code: string): Promise<string> => new Promise((done, fails) => {
  const q = request({ host: '127.0.0.1', port, method: 'POST' }, (r) => { let all = ''; r.setEncoding('utf8').on('data', (d: string) => { all += d }).on('end', () => done(all)).on('error', fails) })
  q.on('error', fails).end(code)
})

/** A piece of code for the held page (tools/look/eye/eye.ts). */
export async function piece<T>(port: number, code: string): Promise<T> {
  const said = await asked(port, code), end = said.lastIndexOf('\n[tick ')
  if (end < 0) throw new Error(said.slice(0, 1500))
  return JSON.parse(said.slice(0, end)) as T
}

/** The held page on this port, in the background, till it answers. */
export async function hold(dir: string, query: string, port: number): Promise<void> {
  const log = openSync(join(dir, 'page.log'), 'a')
  spawn(process.execPath, [resolve(import.meta.dirname, '../look/eye/eye.ts'), join(dir, 'eye'), query, String(port)], { detached: true, stdio: ['ignore', log, log], env: { ...process.env, EYE_GL: process.env.EYE_GL ?? 'swiftshader' } }).unref()
  for (let i = 0; i < 600; i++) { try { await piece(port, 'return "1"'); return } catch { await new Promise((r) => setTimeout(r, 500)) } }
  throw new Error(`no page on port ${port}: ${join(dir, 'page.log')}`)
}

/** Sounds that go on, to which heardWords.ts gives the words of the one they are named after: who came into a zone hurt was told that he was hit (2027-01-01). */
const GOES_ON: Readonly<Record<string, string>> = { 'player.hurt:breath': 'your own breath, short and sore, and your heart pounding', 'player.hurt:stop': 'your breath going easier' }

/** What was heard, as somebody would say it who does not know the game. `from`: the page's time at which the move began, ms; `silence`: what is said where there was nothing; `nameOf`: words for what heardWords.ts has none for. */
export function heardSaid(heard: readonly Heard[], from: number, silence = 'You hear nothing but the night.', nameOf: (key: string) => string | null = () => null): string {
  const others: { at: number; words: string; where: string; n: number }[] = [], own = new Map<string, number>()
  for (const h of heard) {
    if (h.gain < LEAST) continue
    const words = GOES_ON[h.key] ?? heardWords(h.key) ?? nameOf(h.key) ?? 'a sound you cannot name'
    // A voice is somebody's own words, wherever it comes from.
    if (h.placed === false && !h.key.startsWith('voice.')) { own.set(words, (own.get(words) ?? 0) + 1); continue }
    const near = h.metres !== undefined && h.metres <= PLACE.nearMetres
    const where = h.placed === false || h.ahead === undefined ? '' : `${h.over === true ? 'overhead, ' : ''}${{ ahead: 'ahead', behind: 'behind you', left: 'to the left', right: 'to the right' }[sideOf(h.pan, h.ahead)]}, ${near ? 'near' : 'far'}${h.gain < FAINT ? ', faint' : ''}`
    const same = others.find((o) => o.words === words && o.where === where)
    if (same) same.n++
    else others.push({ at: Math.max(0, h.t - from) / 1000, words, where, n: 1 })
  }
  const times = (n: number): string => (n > 1 ? ` (${n} times)` : '')
  return [...(others.length ? ['You hear:', ...others.map((o) => `  after ${o.at.toFixed(1)} s: ${o.words}${o.where === '' ? '' : ` - ${o.where}`}${times(o.n)}`)] : [silence]), ...(own.size ? [`Your own sounds: ${[...own].map(([w, n]) => `${w}${times(n)}`).join('; ')}.`] : [])].join('\n')
}

/** What the page's own sounds sound like: heardWords.ts has the night's and the control screen's. By the name, or by what it begins with. */
const DAY_SOUNDS: readonly (readonly [RegExp, string])[] = [
  [/^ui\.cash|^island\.coin/, 'coins'], [/^ui\.refuse/, 'a short dull note, as for no'], [/^ui\.letter/, 'a letter dropping into a box'], [/^ui\./, 'a click of the page'],
  [/^build\./, 'hammering, something being built'], [/^verdict\.met/, 'a short fanfare'], [/^verdict\./, 'a few low notes'], [/^island\.crate/, 'a crate set down'], [/^island\.young/, 'a small animal\'s cry'], [/^advisor\.say/, 'somebody clearing his throat to speak'],
]
export const daySound = (key: string): string | null => DAY_SOUNDS.find(([of]) => of.test(key))?.[1] ?? null

// ---------------------------------------------------------------- his tools

export interface Tool { readonly name: string; readonly description: string; readonly inputSchema: object }
/** What a tool answers with, by the Model Context Protocol. */
export type Content = { readonly type: 'text'; readonly text: string } | { readonly type: 'image'; readonly data: string; readonly mimeType: string }
export const words = (text: string): Content[] => [{ type: 'text', text }]
export const jpeg = (picture: Buffer): Content => ({ type: 'image', data: picture.toString('base64'), mimeType: 'image/jpeg' })

/** His notebook, into notes.md with where he was as he wrote. */
export const NOTE: Tool = { name: 'note', description: 'Your notebook: writes down what you say. No time goes by in the game.', inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } }
export function wrote(dir: string, helper: number, text: string): Content[] {
  const last = linesOf<{ n: number; second: number }>(dir).at(-1) ?? { n: 0, second: 0 }
  appendFileSync(join(dir, 'notes.md'), `[helper ${helper}, picture ${last.n}, second ${Math.round(last.second)}] ${text}\n\n`)
  return words('Written down.')
}

/** The notebook as it was written: by whom, at which picture. */
export const notesOf = (dir: string): { readonly helper: number; readonly n: number; readonly text: string }[] => (existsSync(join(dir, 'notes.md')) ? [...readFileSync(join(dir, 'notes.md'), 'utf8').matchAll(/\[helper (\d+), picture (\d+), second \d+\] (.*?)(?=\n\n\[helper|\n*$(?![\s\S]))/gs)].map((m) => ({ helper: Number(m[1]), n: Number(m[2]), text: m[3]! })) : [])

/** A tool server by the Model Context Protocol on stdin, a line of JSON a message. */
export function serve(tools: readonly Tool[], call: (name: string, args: Record<string, unknown>) => Promise<Content[]>): void {
  const answer = (id: unknown, result: unknown): void => void process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`)
  let last = Promise.resolve()
  createInterface({ input: process.stdin }).on('line', (line) => {
    const { id, method, params } = JSON.parse(line) as { id?: number; method: string; params?: { name: string; arguments?: Record<string, unknown>; protocolVersion?: string } }
    if (method === 'initialize') return answer(id, { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'game', version: '1' } })
    if (method === 'tools/list') return answer(id, { tools })
    if (method === 'ping') return answer(id, {})
    // One move after the other, however many are asked at once.
    if (method === 'tools/call') last = last.then(() => call(params!.name, params!.arguments ?? {}).then((content) => answer(id, { content }), (why: unknown) => answer(id, { content: words(`That did not work: ${(why as Error).message.slice(0, 200)}`), isError: true })))
    else if (id !== undefined) process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32601, message: 'no such method' } })}\n`)
  })
}

// ---------------------------------------------------------------- one helper after the other

/** How the command line says that the model was not let answer. */
const REFUSED = 'safeguards flagged'
interface Ended { readonly result?: string; readonly is_error?: boolean }
export interface Played {
  readonly dir: string
  /** The command line (after `node`) that serves helper N his tools. */
  readonly hands: (helper: number) => string[]
  /** What each is told, word for word. */
  readonly told: string
  /** Why nobody plays on, or null. */
  readonly over: () => string | null
  /** A page that has stopped is no game any more. */
  readonly stopped: () => boolean
  /** Where the last move left him, for the log. */
  readonly where: () => string
}

/** Helper after helper plays till it is over; the first is given `said-0.md`, where there is one. In DIR: hands-N.json, helper-N.jsonl (all he said and did) and said-N.md (his last words, which the next is given). */
export async function playOn(p: Played): Promise<void> {
  const { dir } = p
  for (let helper = Number(flag('helper', '1')); ; helper++) {
    const why = p.over()
    if (why !== null) { console.log(`${dir}: ${why}, helper ${helper - 1}`); return }
    if (p.stopped()) { console.log(`${dir}: the page has stopped (stopped.txt)`); process.exitCode = 1; return }
    const before = join(dir, `said-${helper - 1}.md`), handed = existsSync(before) ? `\n\nSomebody has played before you and stopped here. This is what they wrote for you:\n\n${readFileSync(before, 'utf8')}` : ''
    const config = join(dir, `hands-${helper}.json`), log = join(dir, `helper-${helper}.jsonl`), home = join(dir, 'empty')
    mkdirSync(home, { recursive: true })
    writeFileSync(config, JSON.stringify({ mcpServers: { game: { command: process.execPath, args: p.hands(helper) } } }))
    // One whose line to the model broke goes on in his own session. One whose words were refused there begins a new one, with the same words and what he has written so far: resumed, he no longer sees what he was told (2027-01-01: B played on as if he had been told nothing). After three refusals nobody asks again: it is then the words that want changing (`--told`).
    let end: Ended | undefined
    for (let tries = 0, refused = 0; tries < 6 && refused < 3 && end === undefined; tries++) {
      const text = existsSync(log) ? readFileSync(log, 'utf8') : '', session = text.lastIndexOf(REFUSED) > text.lastIndexOf('"subtype":"init"') ? undefined : [...text.matchAll(/"session_id":"([0-9a-f-]+)"/g)].at(-1)?.[1]
      const own = session === undefined && text !== '' ? notesOf(dir).filter((x) => x.helper === helper).map((x) => x.text).join('\n\n') : ''
      if (tries > 0) await new Promise((r) => setTimeout(r, 30_000 * tries))
      const said = await new Promise<string>((done) => {
        const c = spawn('claude', ['-p', ...(session === undefined ? [] : ['--resume', session]), '--model', flag('model', 'opus'), '--effort', flag('effort', 'high'), '--tools', '', '--strict-mcp-config', '--mcp-config', config, '--allowedTools', 'mcp__game__move,mcp__game__note', '--setting-sources', '', '--system-prompt', 'You are a person at home, playing a game.', '--output-format', 'stream-json', '--verbose'], { cwd: home, stdio: ['pipe', 'pipe', openSync(join(dir, 'helper.err'), 'a')] })
        let all = ''
        c.stdout!.on('data', (d: Buffer) => { all += d; appendFileSync(log, d) })
        c.stdin!.end(session !== undefined ? 'The line was cut. Go on from where you were.' : p.told + handed + (own === '' ? '' : `${handed === '' ? '\n\nSomebody has played before you and stopped here. This is what they wrote for you:' : '\n\nAnd after that, as they went on:'}\n\n${own}`))
        c.on('close', () => done(all))
      })
      const last = said.trim().split('\n').map((l) => { try { return JSON.parse(l) as Ended & { type: string } } catch { return null } }).filter((x) => x?.type === 'result').at(-1)
      if (last != null && last.is_error !== true && typeof last.result === 'string') end = last
      else { if (String(last?.result).includes(REFUSED)) refused++; console.log(`${dir}: helper ${helper} broke off: ${String(last?.result ?? said.slice(-200)).slice(0, 200)}`) }
    }
    if (end === undefined) { process.exitCode = 1; return }
    writeFileSync(join(dir, `said-${helper}.md`), `${end.result}\n`)
    if (!linesOf<{ helper: number }>(dir).some((x) => x.helper === helper)) { console.log(`${dir}: helper ${helper} could not move: is the page there?`); process.exitCode = 1; return }
    console.log(`${dir}: helper ${helper} done, ${p.where()}`)
    if (flag('one', '') === '1') return
  }
}

// ---------------------------------------------------------------- for a report

/** Chosen pictures on one sheet, two in a row: what each shows is said under it, for a reader and never for a player. `DIR/137=words`, or the file of a picture, `shot.jpg=words`. */
export function sheet(out: string, wants: readonly string[]): void {
  const cells = wants.flatMap((w) => { const [, at, says] = /^([^=]*)=(.*)$/s.exec(w)!, n = /^(.*)\/(\d+)$/.exec(at!); return ['-label', says!, n ? join(n[1]!, 'pictures', `${pad(Number(n[2]))}.jpg`) : at!] })
  const made = spawnSync('montage', ['-background', '#111', '-fill', '#ddd', '-pointsize', '17', ...cells, '-tile', '2x', '-geometry', '640x+8+8', '-quality', '86', out])
  if (made.status !== 0) throw new Error(String(made.stderr))
  console.log(`${out}: ${wants.length} pictures`)
}
