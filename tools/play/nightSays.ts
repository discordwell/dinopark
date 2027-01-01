/**
 * What the night tells him, on the page: kept nights changed a little, each driven to the moment something is said (a mark on the map, a board, the red at the edges, his hand), and a picture of it. Two builds by the same eye: EYE_DIST=folder.
 *
 *   node tools/play/nightSays.ts take SCENES.ts OUT PORT [name ...]      takes them; SCENES.ts exports `scenes` (below), and says itself where its kept nights lie
 *   node tools/play/nightSays.ts sheet OUT.jpg WIDTH ACROSS a.jpg='words' ...      chosen pictures on one sheet, each with its words under it
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { BreachAct } from '../../src/contract/game.ts'
import { hold, piece } from './newcomerHelper.ts'

export interface Scene {
  readonly name: string
  /** A night as `newcomer.ts at` keeps one. */
  readonly night: string
  /** What is otherwise in it than it was. */
  readonly with?: (act: BreachAct) => BreachAct
  /** What is done on the page once the night goes: the body of an async function that has eye.ts's `e` and `page`, `change('(b) => ...')`, which makes something of the night otherwise, and `map(name)`, which holds the map up for a picture; what it returns is printed. It takes the pictures it wants, `await e.shot('name')`; absent: one, half a second on. */
  readonly drive?: string
}

const [mode, a, b, c, ...rest] = process.argv.slice(2) as [string, string, string, string, ...string[]]
const read = (file: string): BreachAct => { const raw = readFileSync(file); return JSON.parse((file.endsWith('.gz') ? gunzipSync(raw) : raw).toString()) as BreachAct }

const GOES = String.raw`
await page.addStyleTag({ content: '#__cursor,#__nudge{display:none!important}' });
for (let i = 0; i < 1500 && !(await e.state('window.__dino?.ready===true')); i++) { await new Promise((r) => setTimeout(r, 200)); await e.run(1) }
const at = () => e.state('window.__dino.state().game.breach?.tick??-1'), was = await at();
for (let i = 0; i < 20 && (await at()) <= was + 1; i++) await e.click(640, 360);
if ((await at()) <= was + 1) throw new Error('the night never began to go');
// The map up, once the sheet on top is printed (in real time, beside the page; the island's comes after it); so many ticks later a picture of it.
// Something of the night otherwise from now on: a function of its breach, as text, that changes it where it is.
const change = (f) => page.evaluate((c) => (0, eval)('(' + c + ')')(window.__dino.state().game.breach), f);
const map = async (name, ticks = 24) => {
  for (let i = 0; i < 3000 && (await e.state('globalThis.__paperDone?.length ?? 0')) < 1; i++) await new Promise((r) => setTimeout(r, 100));
  if (!(await e.state('window.__dino.state().game.breach.map?.raisedSeconds > 0'))) { await page.keyboard.down('m'); await e.run(3); await page.keyboard.up('m') }
  await e.run(ticks); await e.shot(name);
};
`
async function take(file: string, out: string, port: number, names: readonly string[]): Promise<void> {
  const { scenes } = (await import(resolve(file))) as { scenes: readonly Scene[] }, dist = resolve(process.env.EYE_DIST ?? 'dist'), states = join(dist, 'look-states')
  for (const d of [states, out]) mkdirSync(d, { recursive: true })
  await hold(resolve(out), 'viewer=none', port)
  // The sheet is printed beside the page a few milliseconds at a time while somebody plays; here nobody does, and it takes the card whole.
  await piece(port, `await page.addInitScript(() => { const post = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...more) { return post.call(this, m && m.alone === false ? { alone: true } : m, ...more) } }); return '1'`)
  for (const s of scenes.filter((x) => names.length === 0 || names.includes(x.name))) {
    const act = read(s.night)
    writeFileSync(join(states, `says-${port}.json`), JSON.stringify(s.with?.(act) ?? act))
    try { console.log(s.name, await piece<unknown>(port, `await e.open('state=look-states/says-${port}.json');\n${GOES}\nconst said = await (async () => { ${s.drive ?? `await e.run(15); await e.shot('${s.name}')`} })(); return JSON.stringify(said ?? null)`)) } catch (error) { console.log(s.name, 'FAILED', String(error).slice(0, 600)) }
  }
  await piece(port, '/*close*/').catch(() => {})
}

function sheet(out: string, width: number, across: number, pictures: readonly string[]): void {
  const bits = pictures.map((p) => { const i = p.indexOf('='), file = p.slice(0, i); if (!existsSync(file)) throw new Error(`no picture ${file}`); return ['(', file, '-resize', `${width}x`, '-background', '#222', '-fill', '#eee', '-pointsize', '15', '-size', `${width}x`, `caption:${p.slice(i + 1)}`, '-append', ')'] }).flat()
  const rows = Math.ceil(pictures.length / across), files = Array.from({ length: pictures.length }, (_, i) => `${out}.${i}.png`)
  pictures.forEach((_, i) => { const made = spawnSync('convert', [...bits.slice(i * 15, (i + 1) * 15), files[i]!]); if (made.status !== 0) throw new Error(String(made.stderr)) })
  const made = spawnSync('montage', [...files, '-tile', `${across}x${rows}`, '-geometry', '+6+6', '-gravity', 'north', '-background', '#222', '-quality', '86', out])
  for (const f of files) spawnSync('rm', [f])
  if (made.status !== 0) throw new Error(String(made.stderr))
}

if (mode === 'take') await take(a, b, Number(c), rest)
else if (mode === 'sheet') sheet(a, Number(b), Number(c), rest)
