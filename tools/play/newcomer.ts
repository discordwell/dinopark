/**
 * The night played by somebody who has never seen the game: a page held open whose clock stands between two moves, and a player who has his hands on it and nothing else.
 *
 *   pnpm vite build
 *   node tools/play/newcomer.ts open DIR PORT 'areas=1&seed=10&days=18&player=sensible&tunnels=1&cut=landing&journey=1'      a night from its first moment, in the control room; stays up in the background
 *   node tools/play/newcomer.ts play DIR PORT [--helper=1] [--pictures=70] [--minutes=90] [--until=wires] [--effort=high]                     helper after helper plays it, till it is over
 *   node tools/play/newcomer.ts move DIR PORT '{"hold":["w"],"seconds":3,"turn":90}'                                         one move by one's own hand
 *   node tools/play/newcomer.ts read DIR 130 154                                                                          his words beside what was true: second, place, keys, what was to be heard, and what he wrote of it
 *   node tools/play/newcomer.ts sheet OUT.jpg 'DIR/137=A, second 415: the parting under the pen' ...                          chosen pictures on one sheet, two in a row, each with its words under it
 *   node tools/play/newcomer.ts hands DIR PORT                                                                              what `play` gives the helper: a tool server on stdin with `move` and `note`
 *
 * A move: the mouse turns, keys go down, some seconds go by; back come a picture of what he sees at its end, over three small ones from on the way there (somebody at home sees all of it, and these players see
 * only pictures), and in words what is heard: near or far and from which side, his own sounds by themselves. No place, no name out of the code, no help. A helper has no other tool, no folder and no
 * file (`claude -p --tools ""`, no settings), so he can know nothing of the project. Whoever has looked at so many pictures stops and writes, and a fresh one goes on from his notes.
 * A move breaks off where anybody at home would let go of the keys: as he is hit, or as something growls or comes that he had not heard a moment ago (`STARTS`). These players cannot be quick, and are not asked to be.
 *
 * In DIR: pictures/0001.jpg ..., moves.jsonl (each move, every sound by its name, and where he truly was: for whoever reads it afterwards, never for him), nights/0001.json.gz (`breach` at each picture, and
 * legs/N.json.gz the whole night as each leg of it began;
 * `at DIR N OUT.json` puts the two together for `?state=`), notes.md (what he wrote down, with the second of the night), helper-N.jsonl and said-N.md (all he said).
 */
import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { BreachAct } from '../../src/contract/game.ts'
import { heardWords } from '../../src/core/data/heardWords.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { sideOf, type Heard } from '../../src/game/sound/ears.ts'
import { PLACE } from '../../src/core/data/sound.ts'

const [mode, dirArg, portArg, rest] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string, string?, string?]
const flag = (name: string, usual: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? usual
const dir = resolve(dirArg), port = Number(portArg)
const PICTURES = Number(flag('pictures', '70')), MINUTES = Number(flag('minutes', '90'))
/** `--until=wires`: he plays no further than till the wires behind a terminal are out. */
const UNTIL_WIRES = flag('until', '') === 'wires'
/** Longest move, seconds: nobody walks on longer without looking. */
const LONGEST = 15
/** Below this a sound is not heard at all (nightPlay.ts HEARING.leastGain); below the second it is faint. */
const LEAST = 0.05, FAINT = 0.12
/** What makes one let go of the keys, if it was not to be heard in the last seconds. */
const STARTS = /^(player\.(hurt|thrown|die)|animal\.(tell|near|coming|charge|roar|growl|bark|bounds)|pack\.rise|headline|grate\.(groans|falls)|shutter\.(gives|bursts)|jeep\.(mounts|struck)|gate\.hit)/
const FORGETS = 6
/** Pictures he may still look at when the night has ended. */
const LOOKS_AFTER = 5
/** And no further off than this, metres: what roars across the park stops nobody. */
const CLOSE = 25

interface Move { readonly hold?: string[]; readonly tap?: string[]; readonly turn?: number; readonly up?: number; readonly fire?: number; readonly seconds?: number }
interface Went { /** What the page says of a fault of its own (src/game/main.ts `say`). */ readonly stopped: string | null; readonly from: number; readonly to: number; readonly asked: number; readonly broke: boolean; readonly heard: Heard[]; readonly small: string[]; readonly big: string; readonly leg: string; readonly over: boolean; readonly truth: unknown }

const KEYS: Readonly<Record<string, string>> = { w: 'w', a: 'a', s: 's', d: 'd', shift: 'Shift', c: 'c', e: 'e', m: 'm', r: 'r', q: 'q', l: 'l', f: 'f', '1': '1', '2': '2', enter: 'Enter', space: ' ', escape: 'Escape', right: 'mouse:right', left: 'mouse:left' }
const keyOf = (k: string): string => {
  const to = KEYS[k.trim().toLowerCase().replace(/^(right|left)[ _-]?(mouse|button).*$/, '$1')]
  if (to === undefined) throw new Error(`no such key: ${k}`)
  return to
}

/** A piece of code for the held page (tools/look/eye/eye.ts). */
async function piece<T>(code: string): Promise<T> {
  const said = await (await fetch(`http://127.0.0.1:${port}`, { method: 'POST', body: code })).text(), end = said.lastIndexOf('\n[tick ')
  if (end < 0) throw new Error(said.slice(0, 1500))
  return JSON.parse(said.slice(0, end)) as T
}

/** One move, in the page's hand. Runs there: `e` and `page` are eye.ts's. */
const MOVE = String.raw`
const nc = (e.nc ??= { keys: [], mouse: [], last: {} }), T = ${TICK_HZ};
const frame = () => page.evaluate(() => window.__handClock.frame);
const go = async (n, seen) => page.evaluate(([n, u]) => window.__handClock.run(n, u), [n, seen ? Math.max(0, n - 1) : n]);
const now = () => page.evaluate(() => {
  const g = window.__dino.state().game;
  if (g.act !== 'breach') return { over: true, leg: 'over', through: false, hits: 0, reloads: 0 };
  const j = g.journey;
  return { over: false, through: j?.through !== undefined, leg: j === undefined ? 'one' : j.seen.length + ':' + (j.leg.kind === 'area' ? j.leg.area : 'road to ' + j.leg.road.to.join('/')), hits: g.breach.hits.length, reloads: g.breach.reloads };
});
const take = () => page.evaluate(() => window.__heard.splice(0));
const shot = async () => { await page.evaluate(() => window.__handClock.redraw()); return (await e.picture()).toString('base64') };
await page.evaluate(() => { window.__tape = null });
const from = await frame(), heard = await take(), small = [];
let broke = false, st = await now();
const starts = (some) => {
  let up = false;
  for (const h of some) { if (!STARTS.test(h.key) || (!h.key.startsWith('player.') && (h.gain < 0.2 || (h.metres ?? 0) > CLOSE))) continue; const k = h.key.split(':')[0], was = nc.last[k]; nc.last[k] = h.t; if (was === undefined || h.t - was > FORGETS * 1000 || k.startsWith('player.')) up = true }
  return up;
};
const mouse = M.hold.filter((k) => k.startsWith('mouse:')).map((k) => k.slice(6)), keys = M.hold.filter((k) => !k.startsWith('mouse:'));
// What he held and goes on holding stays down while he turns; the rest goes up first, and down after it.
for (const b of nc.mouse) if (!mouse.includes(b)) await page.mouse.up({ button: b });
await e.keys(...nc.keys.filter((k) => keys.includes(k)));
if (M.turn || M.up) await e.look(M.turn, M.up, Math.max(3, Math.min(18, Math.ceil(Math.hypot(M.turn, M.up) / 11))));
for (const k of M.tap) { await page.keyboard.down(k); await go(3); await page.keyboard.up(k); await go(2) }
await e.keys(...keys);
const aims = mouse.includes('right') && !nc.mouse.includes('right');
for (const b of mouse) if (!nc.mouse.includes(b)) await page.mouse.down({ button: b });
nc.keys = keys; nc.mouse = mouse;
const turned = await frame(), ticks = Math.round(M.seconds * T), quarters = ticks >= 2 * T ? [1, 2, 3].map((k) => Math.round(ticks * k / 4)) : [];
if (M.fire) { if (aims) await go(12); for (let i = 0; i < M.fire; i++) { await page.mouse.down(); await go(3); await page.mouse.up(); await go(10) } }
for (let done = (await frame()) - turned; done < ticks;) {
  const to = quarters.find((q) => q > done) ?? ticks, n = Math.min(6, to - done);
  await go(n); done += n;
  const some = await take(), was = st;
  heard.push(...some);
  st = await now();
  // Between two legs of the night the next is being laid beside the page, in real time.
  // And the card at its end is written by the browser's own timers.
  if (st.through || st.over) await new Promise((r) => setTimeout(r, st.over ? n * 1000 / T : 120));
  if (quarters.includes(done)) small.push(await shot());
  if ((starts(some) || st.reloads > was.reloads) && done >= T && done < ticks) { await go(7); broke = true; break }
}
heard.push(...await take());
const big = await shot();
const truth = await page.evaluate(() => {
  const g = window.__dino.state().game;
  if (g.act !== 'breach') return { act: g.act, card: g.card };
  const b = g.breach, p = b.player, d = (a) => Math.hypot(a.at.x - p.at.x, a.at.z - p.at.z);
  return { x: +p.at.x.toFixed(1), z: +p.at.z.toFixed(1), yaw: Math.round(p.yaw * 57.2958), stance: p.stance, below: p.underground, inside: p.inside, feet: p.feet, jeep: p.jeep, reloads: b.reloads, hits: b.hits.length, opening: b.opening?.beat, armed: b.armed, rounds: b.rounds, holding: b.holding, map: b.map?.raisedSeconds, wires: b.rooms?.zones.some((z) => z.thrownAt !== undefined) === true, near: b.actors.filter((a) => a.mode !== 'dead').map((a) => ({ s: a.species ?? a.kind ?? a.id, d: Math.round(d(a)), m: a.mode })).sort((a, c) => a.d - c.d).slice(0, 4) };
});
const said = await page.evaluate(() => document.getElementById('status')?.textContent ?? '');
return JSON.stringify({ stopped: /^Error/.test(said) ? said : null, from, to: await frame(), asked: M.seconds, broke, heard, small, big, leg: st.leg, over: st.over, truth });
`

const pad = (n: number): string => String(n).padStart(4, '0')
const pictures = (): number => (existsSync(join(dir, 'pictures')) ? readdirSync(join(dir, 'pictures')).filter((f) => /^\d+\.jpg$/.test(f)).length : 0)

/** The end of the move over what he saw on the way there. */
function composed(w: Went, n: number): Buffer {
  const at = join(dir, 'pictures'), file = join(at, `${pad(n)}.jpg`)
  const bits = [w.big, ...w.small].map((b, i) => { const f = join(dir, `bit-${i}.jpg`); writeFileSync(f, Buffer.from(b, 'base64')); return f })
  const bar = (size: string): string[] => ['(', '-size', size, 'xc:#444', ')'], [main, ...small] = bits as [string, ...string[]]
  const row = small.flatMap((f, i) => [...(i === 0 ? [] : bar('9x177')), '(', f, '-resize', '314x177!', ')'])
  const args = ['(', main, '-resize', '960x540', ')', ...(small.length === 0 ? [] : [...bar('960x6'), '(', ...row, '+append', ')', '-append'])]
  const made = spawnSync('convert', [...args, '-quality', '88', file])
  if (made.status !== 0) throw new Error(String(made.stderr))
  return readFileSync(file)
}

/** What was heard, as somebody would say it who does not know the game. */
export function heardSaid(heard: readonly Heard[], from: number): string {
  const others: { at: number; words: string; where: string; n: number }[] = [], own = new Map<string, number>()
  for (const h of heard) {
    if (h.gain < LEAST) continue
    const words = heardWords(h.key) ?? 'a sound you cannot name'
    // A voice is somebody's own words, wherever it comes from.
    if (h.placed === false && !h.key.startsWith('voice.')) { own.set(words, (own.get(words) ?? 0) + 1); continue }
    const near = h.metres !== undefined && h.metres <= PLACE.nearMetres
    const where = h.placed === false || h.ahead === undefined ? '' : `${h.over === true ? 'overhead, ' : ''}${{ ahead: 'ahead', behind: 'behind you', left: 'to the left', right: 'to the right' }[sideOf(h.pan, h.ahead)]}, ${near ? 'near' : 'far'}${h.gain < FAINT ? ', faint' : ''}`
    const same = others.find((o) => o.words === words && o.where === where)
    if (same) same.n++
    else others.push({ at: Math.max(0, h.t - from) / 1000, words, where, n: 1 })
  }
  const times = (n: number): string => (n > 1 ? ` (${n} times)` : '')
  return [...(others.length ? ['You hear:', ...others.map((o) => `  after ${o.at.toFixed(1)} s: ${o.words}${o.where === '' ? '' : ` - ${o.where}`}${times(o.n)}`)] : ['You hear nothing but the night.']), ...(own.size ? [`Your own sounds: ${[...own].map(([w, n]) => `${w}${times(n)}`).join('; ')}.`] : [])].join('\n')
}

interface Ended { readonly result?: string; readonly is_error?: boolean }
/** A page that has stopped is no night any more: nobody plays on before it, and it eats the machine's memory. */
const STOPPED = 'The game has stopped by a fault of its own. Play no further, and write down what you know.'
const stopped = (): boolean => existsSync(join(dir, 'stopped.txt'))
interface Begun { readonly frame: number }
const begun = (): Begun => JSON.parse(readFileSync(join(dir, 'begun.json'), 'utf8')) as Begun
const legs = (): string[] => (existsSync(join(dir, 'legs.txt')) ? readFileSync(join(dir, 'legs.txt'), 'utf8').trim().split('\n') : [])

async function moved(raw: Move, helper: number): Promise<{ readonly words: string; readonly picture: Buffer; readonly over: boolean; readonly second: number; readonly n: number }> {
  const m = { hold: [...new Set((raw.hold ?? []).map(keyOf))], tap: (raw.tap ?? []).map(keyOf).filter((k) => !k.startsWith('mouse:')), turn: Math.max(-180, Math.min(180, raw.turn ?? 0)), up: Math.max(-120, Math.min(120, raw.up ?? 0)), fire: Math.max(0, Math.min(6, Math.round(raw.fire ?? 0))), seconds: Math.max(0, Math.min(LONGEST, raw.seconds ?? 0)) }
  const w = await piece<Went>(`const M = ${JSON.stringify(m)}, STARTS = ${STARTS}, LEAST = ${LEAST}, FORGETS = ${FORGETS}, CLOSE = ${CLOSE};\n${MOVE}`)
  if (w.stopped !== null) { appendFileSync(join(dir, 'stopped.txt'), `${w.leg}: ${w.stopped}\n`); throw new Error(STOPPED) }
  const n = pictures() + 1, picture = composed(w, n), start = begun().frame, second = (w.to - start) / TICK_HZ
  if (!w.over) {
    const all = legs()
    if (all.at(-1) !== w.leg) {
      appendFileSync(join(dir, 'legs.txt'), `${w.leg}\n`)
      writeFileSync(join(dir, 'legs', `${all.length + 1}.json.gz`), gzipSync(await piece<string>('return JSON.stringify(await page.evaluate(() => JSON.stringify(window.__dino.state().game)))')))
    }
    writeFileSync(join(dir, 'nights', `${pad(n)}.json.gz`), gzipSync(await piece<string>('return JSON.stringify(await page.evaluate(() => { const { breach, journey } = window.__dino.state().game; return JSON.stringify({ breach, journey }) }))')))
  }
  appendFileSync(join(dir, 'moves.jsonl'), `${JSON.stringify({ n, helper, second: Math.round(second * 10) / 10, move: m, took: (w.to - w.from) / TICK_HZ, broke: w.broke, leg: w.leg, over: w.over, truth: w.truth, heard: w.heard.map((h) => [Math.round(h.t), h.key, Math.round(h.gain * 1000) / 1000, h.placed, h.metres === undefined ? null : Math.round(h.metres)]) })}\n`)
  const took = (w.to - w.from) / TICK_HZ
  const words = [`${w.broke ? `Something made you stop after ${took.toFixed(1)} of ${m.seconds} seconds.` : `${took.toFixed(1)} seconds went by.`}`, heardSaid(w.heard, (w.from * 1000) / TICK_HZ)].join('\n')
  return { words, picture, over: w.over, second, n }
}

// ---------------------------------------------------------------- the night

async function open(query: string): Promise<void> {
  for (const d of ['pictures', 'nights', 'legs']) mkdirSync(join(dir, d), { recursive: true })
  const log = openSync(join(dir, 'page.log'), 'a')
  spawn(process.execPath, [resolve(import.meta.dirname, '../look/eye/eye.ts'), join(dir, 'eye'), query, String(port)], { detached: true, stdio: ['ignore', log, log], env: { ...process.env, EYE_GL: process.env.EYE_GL ?? 'swiftshader' } }).unref()
  for (let i = 0; i < 600; i++) { try { await piece('return "1"'); break } catch { await new Promise((r) => setTimeout(r, 500)) } }
  const frame = await piece<number>(String.raw`
await page.addStyleTag({ content: '#__cursor,#__nudge{display:none!important}' });
for (let i = 0; i < 1500 && !(await e.state('window.__dino?.ready===true')); i++) { await new Promise((r) => setTimeout(r, 200)); await e.run(1) }
await e.shot('sign');
const at = () => e.state('window.__dino.state().game.breach?.tick??-1'), was = await at();
for (let i = 0; i < 20; i++) { await e.click(640, 360); if ((await at()) > was + 1) return JSON.stringify(await page.evaluate(() => window.__handClock.frame)) }
throw new Error('the night never began to go');`)
  writeFileSync(join(dir, 'begun.json'), JSON.stringify({ frame, query }))
  console.log(`${dir}: begun at frame ${frame} on port ${port}`)
}

/** The night as it stood at picture N, whole, for `?state=`. Its later legs are not laid from there. */
function at(n: number, out: string): void {
  const line = readFileSync(join(dir, 'moves.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { n: number; leg: string }).find((l) => l.n === n)!
  const read = (f: string): BreachAct => JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString()) as BreachAct
  const all = legs(), night = read(`nights/${pad(n)}.json.gz`)
  writeFileSync(out, JSON.stringify({ ...read(`legs/${all.lastIndexOf(line.leg) + 1}.json.gz`), ...night }))
  console.log(`${out}: ${line.leg}`)
}

/** His night as one reads it afterwards, to find where he was lost: each picture with its second, where he truly was, his keys, what was to be heard by the game's names (`*`: his own), and under it what he wrote then. */
function read(from: number, to: number): void {
  const wrote = [...readFileSync(join(dir, 'notes.md'), 'utf8').matchAll(/\[helper \d+, picture (\d+), second \d+\] (.*?)(?=\n\n\[helper|\n*$(?![\s\S]))/gs)]
  let leg = ''
  for (const l of readFileSync(join(dir, 'moves.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x) as Logged)) {
    if (l.n < from || l.n > to) continue
    if (l.leg !== leg) console.log(`=== ${(leg = l.leg)}`)
    const { truth: t, move: m } = l, heard = new Map<string, number>()
    for (const [, key, gain, placed] of l.heard) if (gain >= LEAST && !key.startsWith('step.')) heard.set(`${key}${placed === false ? '*' : ''}`, (heard.get(`${key}${placed === false ? '*' : ''}`) ?? 0) + 1)
    const keys = [m.hold.join('+'), ...m.tap.map((k) => `tap ${k}`), m.turn ? `turn ${m.turn}` : '', m.up ? `up ${m.up}` : '', m.fire ? `fire ${m.fire}` : ''].filter(Boolean).join(' ')
    console.log(`${l.n} s${l.second.toFixed(0)} (${t.x},${t.z} y${t.yaw}${t.below == null ? '' : ' below'}${t.jeep == null ? '' : ' jeep'}) ${l.took.toFixed(1)} s ${keys} | ${[...heard].map(([k, v]) => (v > 1 ? `${k} x${v}` : k)).join(', ')}`)
    for (const [, n, text] of wrote) if (Number(n) === l.n) console.log(`      "${text!.replace(/\s+/g, ' ')}"`)
  }
}
interface Logged { readonly n: number; readonly second: number; readonly took: number; readonly leg: string; readonly move: { readonly hold: string[]; readonly tap: string[]; readonly turn: number; readonly up: number; readonly fire: number }; readonly truth: { readonly x?: number; readonly z?: number; readonly yaw?: number; readonly below?: unknown; readonly jeep?: unknown }; readonly heard: [number, string, number, boolean | undefined, number | null][] }

/** Pictures for a report: what each shows is said under it, for a reader and never for a player. */
function sheet(out: string, wants: readonly string[]): void {
  const cells = wants.flatMap((w) => { const [, at, n, says] = /^(.*)\/(\d+)=(.*)$/s.exec(w)!; return ['-label', says!, join(at!, 'pictures', `${pad(Number(n))}.jpg`)] })
  const made = spawnSync('montage', ['-background', '#111', '-fill', '#ddd', '-pointsize', '17', ...cells, '-tile', '2x', '-geometry', '640x+8+8', '-quality', '86', out])
  if (made.status !== 0) throw new Error(String(made.stderr))
  console.log(`${out}: ${wants.length} pictures`)
}

// ---------------------------------------------------------------- the player

/** What each is told, word for word (the task's of 2026-12-31). */
const TOLD = `You are playing a game you have never seen. It is a first-person game in the dark. You hold the keyboard and the mouse; time stands still between your moves. Play as you would at home: you want to get out alive. Keys: W A S D walk, Shift run, C crouch, E use (hold), M map, R reload, Q switch gun, left button fire, right button aim. Write down as you go, for each time you were not sure: what you saw or heard, what you took it for, what you tried, and what came of it. When you have looked at seventy pictures, stop and write what somebody needs to know who goes on from here.`
const TOOLS = [
  {
    name: 'move',
    description: `Your hands on the keyboard and the mouse, for up to ${LONGEST} seconds of the game. First the mouse turns your head, then the keys go down and stay down while the seconds go by. Back come a picture of what you see at the end (under it, small, left to right, three from on the way there) and what you heard meanwhile. With 0 seconds and nothing else you only look. If something hits or startles you, you stop by yourself and the move ends there, so long moves cost you nothing: where nothing presses, somebody at home walks on for five to twelve seconds between two looks at where he is. The picture is about 80 degrees wide. Keys you hold again in the next move are not let go in between.`,
    inputSchema: { type: 'object', properties: {
      hold: { type: 'array', items: { type: 'string' }, description: 'Keys held down all the while, such as ["w","shift"] or ["e"]; "right" and "left" are the mouse buttons.' },
      tap: { type: 'array', items: { type: 'string' }, description: 'Keys pressed once and let go at the beginning, such as ["m"].' },
      turn: { type: 'number', description: 'Degrees you turn your head: to the right, or with a minus to the left. 90 is a quarter turn.' },
      up: { type: 'number', description: 'Degrees you raise your head, or with a minus lower it.' },
      fire: { type: 'number', description: 'So many clicks of the left button.' },
      seconds: { type: 'number', description: 'How long, 0 to 15.' },
    } },
  },
  { name: 'note', description: 'Your notebook: writes down what you say. No time goes by in the game.', inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } },
]

/** A tool server by the Model Context Protocol, a line of JSON a message. */
function hands(): void {
  const helper = Number(flag('helper', '1')), answer = (id: unknown, result: unknown): void => void process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`)
  let seen = lines().filter((l) => l.helper === helper).length, after = lines().filter((l) => l.over).length, late = false, last = Promise.resolve()
  const call = async (name: string, args: Move & { text?: string }): Promise<unknown[]> => {
    if (name === 'note') {
      const moves = existsSync(join(dir, 'moves.jsonl')) ? (JSON.parse(readFileSync(join(dir, 'moves.jsonl'), 'utf8').trim().split('\n').at(-1)!) as { n: number; second: number }) : { n: 0, second: 0 }
      appendFileSync(join(dir, 'notes.md'), `[helper ${helper}, picture ${moves.n}, second ${Math.round(moves.second)}] ${args.text ?? ''}\n\n`)
      return [{ type: 'text', text: 'Written down.' }]
    }
    if (after >= LOOKS_AFTER || late) return [{ type: 'text', text: 'Play no further, and write your last words.' }]
    if (seen >= PICTURES) return [{ type: 'text', text: `You have looked at ${PICTURES} pictures. Play no further: write what somebody needs to know who goes on from here.` }]
    const m = await moved(args, helper)
    seen++
    // That it is over he is not told: whether the picture says so is one of the questions.
    if (m.over) after++
    late = m.second > MINUTES * 60 || (UNTIL_WIRES && lines().at(-1)?.truth.wires === true)
    const left = PICTURES - seen
    return [{ type: 'image', data: m.picture.toString('base64'), mimeType: 'image/jpeg' }, { type: 'text', text: `${m.words}\n(Your picture ${seen} of ${PICTURES}.${left === 0 ? ' It was the last: stop here, and write what somebody needs to know who goes on from here.' : ''})` }]
  }
  createInterface({ input: process.stdin }).on('line', (line) => {
    const { id, method, params } = JSON.parse(line) as { id?: number; method: string; params?: { name: string; arguments?: Move; protocolVersion?: string } }
    if (method === 'initialize') return answer(id, { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'game', version: '1' } })
    if (method === 'tools/list') return answer(id, { tools: TOOLS })
    if (method === 'ping') return answer(id, {})
    // One move after the other, however many are asked at once.
    if (method === 'tools/call') last = last.then(() => call(params!.name, params!.arguments ?? {}).then((content) => answer(id, { content }), (why: unknown) => answer(id, { content: [{ type: 'text', text: `That did not work: ${(why as Error).message.slice(0, 200)}` }], isError: true })))
    else if (id !== undefined) process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32601, message: 'no such method' } })}\n`)
  })
}

const lines = (): { n: number; helper: number; second: number; over: boolean; leg: string; truth: { reloads?: number; x?: number; z?: number; wires?: boolean } }[] => (existsSync(join(dir, 'moves.jsonl')) ? readFileSync(join(dir, 'moves.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [])

/** Three deaths within thirty metres of one another. */
function thrice(): boolean {
  const fell = lines().filter((l, i, all) => i > 0 && (l.truth.reloads ?? 0) > (all[i - 1]!.truth.reloads ?? 0)).map((l) => lines()[lines().findIndex((x) => x.n === l.n) - 1]!)
  return fell.some((a) => fell.filter((b) => b.leg === a.leg && Math.hypot(a.truth.x! - b.truth.x!, a.truth.z! - b.truth.z!) < 30).length >= 3)
}

async function play(): Promise<void> {
  for (let helper = Number(flag('helper', '1')); ; helper++) {
    const all = lines(), lastOne = all.at(-1)
    if (lastOne?.over || (UNTIL_WIRES && lastOne?.truth.wires === true) || (lastOne?.second ?? 0) > MINUTES * 60 || thrice()) { console.log(`${dir}: ${lastOne?.over ? 'over' : lastOne?.truth.wires === true ? 'the wires are out' : thrice() ? 'dead three times at one place' : `${MINUTES} minutes`} at second ${lastOne?.second}, helper ${helper - 1}`); return }
    if (stopped()) { console.log(`${dir}: the page has stopped (stopped.txt)`); process.exitCode = 1; return }
    const before = join(dir, `said-${helper - 1}.md`), handed = helper > 1 && existsSync(before) ? `\n\nSomebody has played before you and stopped here. This is what they wrote for you:\n\n${readFileSync(before, 'utf8')}` : ''
    const config = join(dir, `hands-${helper}.json`), log = join(dir, `helper-${helper}.jsonl`), home = join(dir, 'empty')
    mkdirSync(home, { recursive: true })
    writeFileSync(config, JSON.stringify({ mcpServers: { game: { command: process.execPath, args: [resolve(import.meta.filename), 'hands', dir, String(port), `--helper=${helper}`, `--pictures=${PICTURES}`, `--minutes=${MINUTES}`, ...(UNTIL_WIRES ? ['--until=wires'] : [])] } } }))
    // One whose line to the model broke goes on in his own session.
    let end: Ended | undefined
    for (let tries = 0; tries < 6 && end === undefined; tries++) {
      const text = existsSync(log) ? readFileSync(log, 'utf8') : '', session = /"session_id":"([0-9a-f-]+)"/.exec(text)?.[1]
      if (tries > 0) await new Promise((r) => setTimeout(r, 30_000 * tries))
      const said = await new Promise<string>((done) => {
        const p = spawn('claude', ['-p', ...(session === undefined ? [] : ['--resume', session]), '--model', flag('model', 'opus'), '--effort', flag('effort', 'high'), '--tools', '', '--strict-mcp-config', '--mcp-config', config, '--allowedTools', 'mcp__game__move,mcp__game__note', '--setting-sources', '', '--system-prompt', 'You are a person at home, playing a game.', '--output-format', 'stream-json', '--verbose'], { cwd: home, stdio: ['pipe', 'pipe', openSync(join(dir, 'helper.err'), 'a')] })
        let all = ''
        p.stdout!.on('data', (d: Buffer) => { all += d; appendFileSync(log, d) })
        p.stdin!.end(session === undefined ? TOLD + handed : 'The line was cut. Go on from where you were.')
        p.on('close', () => done(all))
      })
      const last = said.trim().split('\n').map((l) => { try { return JSON.parse(l) as Ended & { type: string } } catch { return null } }).filter((x) => x?.type === 'result').at(-1)
      if (last != null && last.is_error !== true && typeof last.result === 'string') end = last
      else console.log(`${dir}: helper ${helper} broke off: ${String(last?.result ?? said.slice(-200)).slice(0, 200)}`)
    }
    if (end === undefined) { process.exitCode = 1; return }
    writeFileSync(join(dir, `said-${helper}.md`), `${end.result}\n`)
    if (!lines().some((x) => x.helper === helper)) { console.log(`${dir}: helper ${helper} could not move: is the page there?`); process.exitCode = 1; return }
    const l = lines().at(-1)
    console.log(`${dir}: helper ${helper} done, picture ${l?.n}, second ${l?.second}, ${l?.leg}`)
    if (flag('one', '') === '1') return
  }
}

if (mode === 'open') await open(portArg === undefined ? '' : rest ?? '')
else if (mode === 'move') { const m = await moved(JSON.parse(rest ?? '{}') as Move, 0); console.log(`${m.words}\npicture ${m.n}, second ${m.second.toFixed(1)}`) }
else if (mode === 'at') at(Number(portArg), rest!)
else if (mode === 'read') read(Number(portArg), Number(rest))
else if (mode === 'sheet') sheet(resolve(dirArg), process.argv.slice(4))
else if (mode === 'hands') hands()
else if (mode === 'play') await play()
else throw new Error('node tools/play/newcomer.ts open|play|move|hands|at|read|sheet DIR ...')
