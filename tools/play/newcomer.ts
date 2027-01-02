/**
 * The night played by somebody who has never seen the game: a page held open whose clock stands between two moves, and a player who has his hands on it and nothing else.
 *
 *   pnpm vite build
 *   node tools/play/newcomer.ts open DIR PORT 'areas=1&seed=10&days=18&player=sensible&tunnels=1&cut=landing&journey=1'      a night from its first moment, in the control room; stays up in the background
 *   node tools/play/newcomer.ts open DIR PORT --game=GAME.json [--notes=NOTES.md]                                            a night begun already, as laterNight.ts keeps it; NOTES: what its first player is told, as from a helper before him
 *   node tools/play/newcomer.ts play DIR PORT [--helper=1] [--pictures=70] [--minutes=90] [--reads=8] [--until=wires] [--effort=high]                     helper after helper plays it, till it is over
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
 * Once the night is over the arrow of the mouse is on the screen: `turn` and `up` move it by points of the picture and `fire` clicks, which he is told then and not before, so that he can press the card's button and look at the next morning (`LOOKS_AFTER`).
 *
 * In DIR: pictures/0001.jpg ..., moves.jsonl (each move, every sound by its name, and where he truly was: for whoever reads it afterwards, never for him), nights/0001.json.gz (`breach` at each picture, and
 * legs/N.json.gz the whole night as each leg of it began;
 * `at DIR N OUT.json` puts the two together for `?state=`), notes.md (what he wrote down, with the second of the night), helper-N.jsonl and said-N.md (all he said).
 */
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { BreachAct } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { Heard } from '../../src/game/sound/ears.ts'
import { LEAST, NOTE, daySound, flag, heardSaid, hold, jpeg, linesOf, pad, pictures, piece as pieceOf, playOn, serve, sheet, words, wrote, type Content, type Tool } from './newcomerHelper.ts'

const [mode, dirArg, portArg, rest] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string, string?, string?]
const dir = resolve(dirArg), port = Number(portArg)
const piece = <T>(code: string): Promise<T> => pieceOf<T>(port, code)
const PICTURES = Number(flag('pictures', '70')), MINUTES = Number(flag('minutes', '90'))
/** `--until=wires`: he plays no further than till the wires behind a terminal are out. */
const UNTIL_WIRES = flag('until', '') === 'wires'
/**
 * `--reads=8`: whoever takes the map up reads it for so many seconds of the night. Without it reading costs him nothing, and his ring, which closes in 10 to 20 seconds while one looks, stays as wide as it was: on 2027-01-01 four players had the map up for 1.3 seconds
 * a look, 419 times, and the middle of their ring stood some 20 m off, 45 at the most. Left out it is as on 2026-12-31 and 2027-01-01.
 */
const READS = Number(flag('reads', '0'))
/** Longest move, seconds: nobody walks on longer without looking. */
const LONGEST = 15
/** What makes one let go of the keys, if it was not to be heard in the last seconds. */
const STARTS = /^(player\.(hurt|thrown|die)|animal\.(tell|near|coming|charge|roar|growl|bark|bounds)|pack\.rise|headline|grate\.(groans|falls)|shutter\.(gives|bursts)|jeep\.(mounts|struck)|gate\.hit)/
const FORGETS = 6
/** Pictures he may still look at when the night has ended: the card, its button, the next morning. */
const LOOKS_AFTER = 10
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

/** One move, in the page's hand. Runs there: `e` and `page` are eye.ts's. */
const MOVE = String.raw`
const nc = (e.nc ??= { keys: [], mouse: [], last: {} }), T = ${TICK_HZ};
const frame = () => page.evaluate(() => window.__handClock.frame);
const go = async (n, seen) => page.evaluate(([n, u]) => window.__handClock.run(n, u), [n, seen ? Math.max(0, n - 1) : n]);
const now = () => page.evaluate(() => {
  const g = window.__dino?.state().game;
  if (g?.act !== 'breach') return { over: true, leg: 'over', through: false, hits: 0, reloads: 0 };
  const j = g.journey;
  return { over: false, through: j?.through !== undefined, leg: j === undefined ? 'one' : j.seen.length + ':' + (j.leg.kind === 'area' ? j.leg.area : 'road to ' + j.leg.road.to.join('/')), hits: g.breach.hits.length, reloads: g.breach.reloads };
});
const take = () => page.evaluate(() => window.__heard.splice(0));
const shot = async () => { await page.evaluate(() => window.__handClock.redraw()); return (await e.picture()).toString('base64') };
await page.evaluate(() => { window.__tape = null });
const from = await frame(), heard = await take(), small = [];
let broke = false, st = await now();
// The night is over: the mouse is an arrow again.
if (st.over) {
  const at = nc.arrow ?? [640, 360], to = [Math.max(2, Math.min(1278, at[0] + M.turn * 4 / 3)), Math.max(2, Math.min(718, at[1] - M.up * 4 / 3))];
  if (nc.arrow === undefined || to[0] !== at[0] || to[1] !== at[1]) await e.move(to[0], to[1]);
  if (nc.arrow === undefined) await page.addStyleTag({ content: '#__cursor{display:block!important}' });
  nc.arrow = to;
  M.turn = 0; M.up = 0;
  // The page may be another once it is pressed, and the page's own clock with it.
  for (; M.fire > 0; M.fire--) { await e.click(to[0], to[1]); await new Promise((r) => setTimeout(r, 1500)) }
}
const starts = (some) => {
  let up = false;
  for (const h of some) { if (!STARTS.test(h.key) || (!h.key.startsWith('player.') && (h.gain < 0.2 || (h.metres ?? 0) > CLOSE))) continue; const k = h.key.split(':')[0], was = nc.last[k]; nc.last[k] = h.t; if (was === undefined || h.t - was > FORGETS * 1000 || k.startsWith('player.')) up = true }
  return up;
};
const mouse = M.hold.filter((k) => k.startsWith('mouse:')).map((k) => k.slice(6)), keys = M.hold.filter((k) => !k.startsWith('mouse:'));
// What he held and goes on holding stays down while he turns; the rest goes up first, and down after it.
for (const b of nc.mouse) if (!mouse.includes(b)) await page.mouse.up({ button: b });
const stays = nc.keys.filter((k) => keys.includes(k) && !M.tap.includes(k));
await e.keys(...stays);
// The game sees a key only tick by tick: let go of and pressed again between two of them it was one long press, and a tap of E after E held did nothing (2027-01-01).
if (stays.length < nc.keys.length) await go(1);
if (M.turn || M.up) await e.look(M.turn, M.up, Math.max(3, Math.min(18, Math.ceil(Math.hypot(M.turn, M.up) / 11))));
for (const k of M.tap) { await page.keyboard.down(k); await go(3); await page.keyboard.up(k); await go(2) }
await e.keys(...keys);
const aims = mouse.includes('right') && !nc.mouse.includes('right');
for (const b of mouse) if (!nc.mouse.includes(b)) await page.mouse.down({ button: b });
nc.keys = keys; nc.mouse = mouse;
const reads = READS > 0 && M.tap.includes('m') && await page.evaluate(() => (window.__dino?.state().game.breach?.map?.raisedSeconds ?? 0) > 0);
const turned = await frame(), ticks = Math.round(Math.max(M.seconds, reads ? READS : 0) * T), quarters = ticks >= 2 * T ? [1, 2, 3].map((k) => Math.round(ticks * k / 4)) : [];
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
  const g = window.__dino?.state().game;
  if (g === undefined) return { act: window.__areas === undefined ? 'another page' : 'the morning', day: window.__areas?.isle().day };
  if (g.act !== 'breach') return { act: g.act, card: g.card };
  const b = g.breach, p = b.player, d = (a) => Math.hypot(a.at.x - p.at.x, a.at.z - p.at.z);
  return { x: +p.at.x.toFixed(1), z: +p.at.z.toFixed(1), yaw: Math.round(p.yaw * 57.2958), stance: p.stance, below: p.underground, inside: p.inside, feet: p.feet, jeep: p.jeep, reloads: b.reloads, hits: b.hits.length, opening: b.opening?.beat, armed: b.armed, rounds: b.rounds, holding: b.holding, map: b.map?.raisedSeconds, wires: b.rooms?.zones.some((z) => z.thrownAt !== undefined) === true, near: b.actors.filter((a) => a.mode !== 'dead').map((a) => ({ s: a.species ?? a.kind ?? a.id, d: Math.round(d(a)), m: a.mode })).sort((a, c) => a.d - c.d).slice(0, 4) };
});
const said = await page.evaluate(() => document.getElementById('status')?.textContent ?? '');
return JSON.stringify({ stopped: /^Error/.test(said) ? said : null, from, to: await frame(), asked: M.seconds, broke, heard, small, big, leg: st.leg, over: st.over, truth });
`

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

/** A page that has stopped is no night any more: nobody plays on before it, and it eats the machine's memory. */
const STOPPED = 'The game has stopped by a fault of its own. Play no further, and write down what you know.'
const stopped = (): boolean => existsSync(join(dir, 'stopped.txt'))
interface Begun { readonly frame: number }
const begun = (): Begun => JSON.parse(readFileSync(join(dir, 'begun.json'), 'utf8')) as Begun
const legs = (): string[] => (existsSync(join(dir, 'legs.txt')) ? readFileSync(join(dir, 'legs.txt'), 'utf8').trim().split('\n') : [])

async function moved(raw: Move, helper: number): Promise<{ readonly words: string; readonly picture: Buffer; readonly over: boolean; readonly second: number; readonly n: number }> {
  // By degrees while his head turns, by points of the picture once the mouse is an arrow.
  const arrow = lines().at(-1)?.over === true, most = arrow ? [960, 540] as const : [180, 120] as const
  const m = { hold: [...new Set((raw.hold ?? []).map(keyOf))], tap: (raw.tap ?? []).map(keyOf).filter((k) => !k.startsWith('mouse:')), turn: Math.max(-most[0], Math.min(most[0], raw.turn ?? 0)), up: Math.max(-most[1], Math.min(most[1], raw.up ?? 0)), fire: Math.max(0, Math.min(6, Math.round(raw.fire ?? 0))), seconds: Math.max(0, Math.min(LONGEST, raw.seconds ?? 0)) }
  const w = await piece<Went>(`const M = ${JSON.stringify(m)}, STARTS = ${STARTS}, LEAST = ${LEAST}, FORGETS = ${FORGETS}, CLOSE = ${CLOSE}, READS = ${READS};\n${MOVE}`)
  if (w.stopped !== null) { appendFileSync(join(dir, 'stopped.txt'), `${w.leg}: ${w.stopped}\n`); throw new Error(STOPPED) }
  // What comes after the night may be another page, whose clock begins anew.
  const n = pictures(dir) + 1, picture = composed(w, n), start = begun().frame, took = (w.to - w.from) / TICK_HZ, second = arrow ? lines().at(-1)!.second + took : (w.to - start) / TICK_HZ
  if (!w.over) {
    const all = legs()
    if (all.at(-1) !== w.leg) {
      appendFileSync(join(dir, 'legs.txt'), `${w.leg}\n`)
      writeFileSync(join(dir, 'legs', `${all.length + 1}.json.gz`), gzipSync(await piece<string>('return JSON.stringify(await page.evaluate(() => JSON.stringify(window.__dino.state().game)))')))
    }
    writeFileSync(join(dir, 'nights', `${pad(n)}.json.gz`), gzipSync(await piece<string>('return JSON.stringify(await page.evaluate(() => { const { breach, journey } = window.__dino.state().game; return JSON.stringify({ breach, journey }) }))')))
  }
  appendFileSync(join(dir, 'moves.jsonl'), `${JSON.stringify({ n, helper, second: Math.round(second * 10) / 10, move: m, took, broke: w.broke, leg: w.leg, over: w.over, truth: w.truth, heard: w.heard.map((h) => [Math.round(h.t), h.key, Math.round(h.gain * 1000) / 1000, h.placed, h.metres === undefined ? null : Math.round(h.metres)]) })}\n`)
  const said = [`${w.broke ? `Something made you stop after ${took.toFixed(1)} of ${m.seconds} seconds.` : `${took.toFixed(1)} seconds went by.`}`, w.over ? heardSaid(w.heard, (w.from * 1000) / TICK_HZ, 'You hear nothing in particular.', daySound) : heardSaid(w.heard, (w.from * 1000) / TICK_HZ), ...(w.over ? [ARROW] : [])].join('\n')
  return { words: said, picture, over: w.over, second, n }
}

// ---------------------------------------------------------------- the night

async function open(query: string): Promise<void> {
  for (const d of ['pictures', 'nights', 'legs']) mkdirSync(join(dir, d), { recursive: true })
  const game = flag('game', ''), notes = flag('notes', '')
  if (notes !== '') writeFileSync(join(dir, 'said-0.md'), readFileSync(notes))
  await hold(dir, game === '' ? query : 'tunnels=1', port)
  // A kept game goes on by the first button of its title, as for a person (pageNight.ts).
  if (game !== '') await piece<string>(`await page.evaluate((v) => { localStorage.clear(); localStorage.setItem('dinopark.game', v) }, ${JSON.stringify(readFileSync(game, 'utf8'))});${String.raw`
await e.open('tunnels=1');
const go = () => page.evaluate(() => { const r = document.querySelector('.plate button.go')?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null });
let to = null;
for (let i = 0; i < 300 && to === null; i++) { await e.run(2); await new Promise((r) => setTimeout(r, 100)); to = await go() }
if (to === null) throw new Error('no title before the kept game');
await e.click(to[0], to[1]);
return '"on"'`}`)
  const frame = await piece<number>(String.raw`
await page.addStyleTag({ content: '#__cursor,#__nudge{display:none!important}' });
for (let i = 0; i < 1500 && !(await e.state('window.__dino?.ready===true')); i++) { await new Promise((r) => setTimeout(r, 200)); await e.run(1) }
await e.shot('sign');
const at = () => e.state('window.__dino.state().game.breach?.tick??-1'), was = await at();
for (let i = 0; i < 20; i++) { await e.click(640, 360); if ((await at()) > was + 1) return JSON.stringify(await page.evaluate(() => window.__handClock.frame)) }
throw new Error('the night never began to go');`)
  // The map of where he stands is printed beside the page, by the clock on the wall: at home it lies ready behind the title.
  if (game !== '') await piece<string>('for (let i = 0; i < 60; i++) { await page.evaluate(() => window.__handClock.redraw(true)); await new Promise((r) => setTimeout(r, 500)) } return "1"')
  writeFileSync(join(dir, 'begun.json'), JSON.stringify({ frame, query: game === '' ? query : resolve(game) }))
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

// ---------------------------------------------------------------- the player

/** And this with each picture once the night is over and the mouse is no head any more. */
const ARROW = 'The mouse is an arrow on the screen now. From here on `turn` moves it to the right and `up` moves it up, by points of a picture 960 wide and 540 high (with a minus to the left and down), and `fire` clicks.'
/** What each is told, word for word (the task's of 2026-12-31). */
const TOLD = `You are playing a game you have never seen. It is a first-person game in the dark. You hold the keyboard and the mouse; time stands still between your moves. Play as you would at home: you want to get out alive. Keys: W A S D walk, Shift run, C crouch, E use (hold), M map, R reload, Q switch gun, left button fire, right button aim. Write down as you go, for each time you were not sure: what you saw or heard, what you took it for, what you tried, and what came of it. When you have looked at seventy pictures, stop and write what somebody needs to know who goes on from here.`
const TOOLS: readonly Tool[] = [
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
  NOTE,
]

/** What `play` gives the helper: his hands and his notebook. */
function hands(): void {
  const helper = Number(flag('helper', '1'))
  let seen = lines().filter((l) => l.helper === helper).length, after = lines().filter((l) => l.over).length, late = false
  serve(TOOLS, async (name, args): Promise<Content[]> => {
    if (name === 'note') return wrote(dir, helper, String(args.text ?? ''))
    if (after >= LOOKS_AFTER || late) return words('Play no further, and write your last words.')
    if (seen >= PICTURES && after === 0) return words(`You have looked at ${PICTURES} pictures. Play no further: write what somebody needs to know who goes on from here.`)
    const m = await moved(args as Move, helper)
    seen++
    // That it is over he is not told: whether the picture says so is one of the questions. He looks on, however many he has seen.
    if (m.over) after++
    else late = Math.round(m.second * 10) / 10 >= MINUTES * 60 || (UNTIL_WIRES && lines().at(-1)?.truth.wires === true)
    const last = m.over ? after >= LOOKS_AFTER : seen >= PICTURES
    return [jpeg(m.picture), ...words(`${m.words}\n(Your picture ${seen}${m.over ? '' : ` of ${PICTURES}`}.${last ? ' It was the last: stop here, and write what somebody needs to know who goes on from here.' : ''})`)]
  })
}

interface Row { readonly n: number; readonly helper: number; readonly second: number; readonly over: boolean; readonly leg: string; readonly truth: { readonly reloads?: number; readonly x?: number; readonly z?: number; readonly wires?: boolean } }
const lines = (): Row[] => linesOf<Row>(dir)

/** Three deaths within thirty metres of one another. */
function thrice(): boolean {
  const fell = lines().filter((l, i, all) => i > 0 && (l.truth.reloads ?? 0) > (all[i - 1]!.truth.reloads ?? 0)).map((l) => lines()[lines().findIndex((x) => x.n === l.n) - 1]!)
  return fell.some((a) => fell.filter((b) => b.leg === a.leg && Math.hypot(a.truth.x! - b.truth.x!, a.truth.z! - b.truth.z!) < 30).length >= 3)
}

/** And whoever begins when the night is over. */
const OUT = `You are out, and the night is over. Go on as you would at home with what comes after it, and look at ten pictures of it before you stop.`
const play = (): Promise<void> => playOn({
  dir, stopped,
  get told() { return lines().at(-1)?.over === true ? `${TOLD}\n\n${OUT}` : TOLD },
  hands: (helper) => [resolve(import.meta.filename), 'hands', dir, String(port), `--helper=${helper}`, `--pictures=${PICTURES}`, `--minutes=${MINUTES}`, `--reads=${READS}`, ...(UNTIL_WIRES ? ['--until=wires'] : [])],
  over() {
    const last = lines().at(-1), late = (last?.second ?? 0) >= MINUTES * 60, after = lines().filter((l) => l.over)
    const out = UNTIL_WIRES && last?.truth.wires === true
    // Whoever is out stops at the card, for that is all he was asked for (the first who came so far, 2027-01-01). At home one presses its button: others go on, and are told so (`OUT`).
    if (last?.over === true && after.length < LOOKS_AFTER && new Set(after.map((l) => l.helper)).size < 5) return null
    return last?.over || out || late || thrice() ? `${last?.over ? 'over' : out ? 'the wires are out' : thrice() ? 'dead three times at one place' : `${MINUTES} minutes`} at second ${last?.second}` : null
  },
  where: () => `picture ${lines().at(-1)?.n}, second ${lines().at(-1)?.second}, ${lines().at(-1)?.leg}`,
})

if (mode === 'open') await open(portArg === undefined ? '' : rest ?? '')
else if (mode === 'move') { const m = await moved(JSON.parse(rest ?? '{}') as Move, 0); console.log(`${m.words}\npicture ${m.n}, second ${m.second.toFixed(1)}`) }
else if (mode === 'at') at(Number(portArg), rest!)
else if (mode === 'read') read(Number(portArg), Number(rest))
else if (mode === 'sheet') sheet(resolve(dirArg), process.argv.slice(4))
else if (mode === 'hands') hands()
else if (mode === 'play') await play()
else throw new Error('node tools/play/newcomer.ts open|play|move|hands|at|read|sheet DIR ...')
