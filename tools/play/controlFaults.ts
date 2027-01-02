/**
 * The ten faults strangers found on and about the control screen (2027-01-02), each looked up with the same moves on any build, from the game as it was kept just before it: what stands there, what is heard, and a picture.
 *
 *   node tools/play/controlFaults.ts GAMES OUT [--dist=dist] [--faults=1,2,...] [--at=3]     GAMES: the folder of `N-name.json.gz`; into OUT/N.jpg and OUT/N.json; so many pages at once
 *   node tools/play/controlFaults.ts sheet OUT.jpg BEFORE AFTER                              two such folders side by side, a row a fault
 *
 * 1 the red line; 2 the ring after a press on CLEAR; 3 CLEAR with enough darts in the one clicked last; 4 presses on the red line on the great evening; 5 CLEAR in an empty zone; 6 the card of the truck by the road;
 * 7 the pointer on LETHAL; 8 a press and a key while the chair turns; 9 the Threat window before the first escape; 10 the closing card of an escape that cost nothing.
 */
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { flag, piece } from './newcomerHelper.ts'

const [games, out, before] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string, string?]
const SAYS: Readonly<Record<number, string>> = { 1: 'the red line', 2: 'after a press on CLEAR', 3: 'CLEAR, enough darts in the one clicked last', 4: 'the great evening: presses till the screen', 5: 'CLEAR in an empty zone', 6: 'the truck by the road', 7: 'the pointer on LETHAL', 8: 'pressed as the chair turns', 9: 'before the first escape', 10: 'the closing card' }
/** Which kept game a fault is looked up in, where it is another's. */
const IN: Readonly<Record<number, number>> = { 8: 5, 10: 1 }

/** In the held page, as eye.ts runs it. Frames nobody looks at are not drawn. */
const HANDS = String.raw`
const go = (n) => page.evaluate((k) => window.__handClock.run(k, k), n);
const to = async (x, y) => { await page.mouse.move(x - 4, y - 2); await page.mouse.move(x, y); await page.evaluate(([a, b]) => window.__cursorAt(a, b), [x, y]); await go(1) };
const press = async ([x, y]) => { await to(x, y); await page.mouse.down(); await go(2); await page.mouse.up(); await go(1) };
const mid = (q) => page.evaluate((s) => { const el = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); if (!el) return null; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }, q);
const button = (t) => page.evaluate((s) => { const el = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === s && x.getBoundingClientRect().width > 0); if (!el) return null; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }, t);
const text = (q) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' | '), q);
const heard = () => page.evaluate(() => window.__heard.splice(0).map((h) => h.key));
const beat = () => page.evaluate(() => window.__control?.beat() ?? null);
const till = async (is, most = 600) => { let n = 0; for (; n < most && !(await is()); n++) await go(1); return n };
const drawn = () => page.evaluate(() => window.__handClock.redraw());
const desk = () => page.evaluate(() => { const e = window.__control.escape(); return { tick: e.tick, beasts: e.beasts.map((b) => ({ name: b.name, mood: b.mood, darts: b.darts, down: b.downAt, at: window.__control.pageOf(b.at) })) } });
const opens = async () => { if (await beat() === null) { await press(await mid('.b-news')); await till(async () => await beat() !== null) } await till(async () => await beat() === 'fight'); await go(10) };
{ const b = await button('Continue'); if (b) await press(b); await go(6) }
`
const DOES: Readonly<Record<number, string>> = {
  1: `said.line = await text('.b-news')`,
  2: `await opens(); await till(async () => (await desk()).tick >= 33); await press(await mid('.ctl-clear')); await go(20)`,
  3: `await opens(); const leo = (await desk()).beasts.find((b) => b.darts > 0); await press([leo.at.x, leo.at.y - 16]); await to(640, 60); said.seconds = (await till(async () => (await desk()).beasts.some((b) => b.down >= 0), 900)) / 30; await go(6); await drawn(); said.clear = await text('.ctl-clear')`,
  4: `await till(() => page.evaluate(() => !!window.__areas?.run().escape), 900); await heard(); let n = 0, frames = 0; for (; frames < 200 && await beat() === null; frames++) { if (frames % 15 === 4) { await press(await mid('.b-news')); frames += 2; n++ } else await go(1) } said.presses = n; said.seconds = frames / 30; await till(async () => await beat() === 'fight'); await go(20); await drawn(); said.clear = await text('.ctl-clear')`,
  5: `await opens(); await drawn(); said.clear = await text('.ctl-clear'); await heard(); await press(await mid('.ctl-clear')); said.heard = (await heard()).filter((k) => k.startsWith('ui.')); await to(640, 60)`,
  6: `await opens(); await drawn(); said.cards = await text('.ctl-card')`,
  7: `await opens(); await to(...(await mid('.ctl-arms .lethal'))); await go(4); await drawn(); said.guns = await text('.ctl-arms'); said.cards = await text('.ctl-card')`,
  8: `const at = await mid('.b-news'); await press(at); await till(async () => await beat() === 'there'); await heard(); await go(8); await press(at); said.again = (await heard()).filter((k) => k.startsWith('ui.')); await go(36); await page.keyboard.press('l'); await go(1); said.key = (await heard()).filter((k) => k !== 'chair.roll')`,
  9: `await press(await mid('.b-shield')); await go(12); await drawn(); said.window = await text('.run-threatens')`,
  10: `await opens(); await to(640, 60); await till(async () => await beat() === 'bill', 3000); await go(20); await drawn(); said.card = await text('.ctl-bill')`,
}

async function look(n: number, port: number): Promise<void> {
  const from = readdirSync(games).find((f) => f.startsWith(`${IN[n] ?? n}-`))!, dir = join(out, `page-${n}`)
  await new Promise<void>((done, fails) => { spawn(process.execPath, [join(import.meta.dirname, 'newcomerDay.ts'), 'open', dir, String(port), `--game=${join(games, from)}`], { stdio: 'ignore', env: { ...process.env, EYE_DIST: resolve(flag('dist', 'dist')) } }).on('close', (code) => (code ? fails(new Error(`fault ${n}: no page`)) : done())) })
  const said = await piece<object>(port, `${HANDS}\nconst said = {};\n${DOES[n]!};\nawait e.shot('look');\nreturn JSON.stringify(said)`)
  copyFileSync(join(dir, 'eye', 'look.jpg'), join(out, `${n}.jpg`))
  writeFileSync(join(out, `${n}.json`), `${JSON.stringify(said)}\n`)
  console.log(`${n} ${SAYS[n]}: ${JSON.stringify(said)}`)
  await piece(port, '/*close*/').catch(() => null)
}

if (games === 'sheet') {
  const has = (dir: string, n: number): string => { try { return Object.entries(JSON.parse(readFileSync(join(dir, `${n}.json`), 'utf8')) as Record<string, unknown>).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join('; ').slice(0, 150) } catch { return '' } }
  const cells = Object.keys(SAYS).map(Number).flatMap((n) => [before!, process.argv[5]!].flatMap((dir, i) => ['-label', `${n} ${SAYS[n]}, ${i ? 'after' : 'before'}. ${has(dir, n)}`, join(dir, `${n}.jpg`)]))
  const made = spawnSync('montage', ['-background', '#111', '-fill', '#ddd', '-pointsize', '13', ...cells, '-tile', '2x', '-geometry', '760x+8+6', '-quality', '84', out])
  if (made.status !== 0) throw new Error(String(made.stderr))
} else {
  mkdirSync(out, { recursive: true })
  const left = flag('faults', Object.keys(SAYS).join()).split(',').map(Number), first = Number(flag('port', '4950'))
  await Promise.all(Array.from({ length: Number(flag('at', '3')) }, async (_, k) => { for (let n = left.shift(); n !== undefined; n = left.shift()) await look(n, first + k * 20 + n).catch((why: unknown) => { console.log(`${n}: ${(why as Error).message.slice(0, 400)}`); process.exitCode = 1 }) }))
}
