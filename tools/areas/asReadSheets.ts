// Before and after, by the same hand: each fault of "what is pressed is what was read" on a player's own kept game, on two builds, and the pictures beside each other on sheets.
//   node tools/areas/asReadSheets.ts OUT --before=DIST [--after=dist] [--only=3,9,...] [--games=boat-in/games]
// Each scene is pressed by the mouse on a page of its own (tools/look/eye/eye.ts), its pointer drawn. What the page said at each picture stands under it, and in OUT/said.json.
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { keepZoo, openZoo } from '../../src/core/keep/zooKeep.ts'
import { tickRun } from '../../src/core/running/step.ts'
import { keptGame } from './twoRules/harness.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const out = resolve(args.find((a) => !a.startsWith('--')) ?? 'shots/asRead'), games = resolve(flag('games', 'boat-in/games')), only = flag('only', '').split(',').filter(Boolean), BUILDS = [['before', resolve(flag('before', 'dist-before'))], ['after', resolve(flag('after', 'dist'))]] as const
mkdirSync(out, { recursive: true })

/** What every scene begins with: pictures by the clock in the tool's hand, a press as he makes it, and what stands where the pointer is. */
const HEAD = `
const go = (n) => page.evaluate((n) => window.__handClock.run(n, n), n), said = [];
const first = await e.find('Continue'); if (first) { await e.click(first.x, first.y); await go(40) }
const at = (sel, re, fx = 0.5, fy = 0.5) => page.evaluate(([s, r, fx, fy]) => { const b = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0 && (!r || new RegExp(r).test(x.innerText))); if (!b) return null; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const q = b.getBoundingClientRect(); return [q.left + q.width * fx, q.top + q.height * fy, b.innerText.replace(/\\s+/g, ' ').trim().slice(0, 60)] }, [sel, re ?? '', fx, fy]);
const to = async (p, n = 14) => { const a = to.at ?? [640, 300]; for (let i = 1; i <= n; i++) { await page.mouse.move(a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n); await go(1) } to.at = p; await e.move(p[0], p[1], 1) };
const press = async (p) => { await to(p); await go(4); await page.mouse.down(); await go(3); await page.mouse.up(); await go(20) };
const shot = async (name, says) => { await e.run(1); await e.shot(name); said.push([name, says]) };
const words = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.innerText.replace(/\\s+/g, ' ').trim()).join(' | ').slice(0, 90), sel);
const open = () => page.evaluate(() => [...document.querySelectorAll('.run-animal,.b-win,.ar .card,.dp-panel.run-card')].filter((x) => x.offsetWidth > 30).map((x) => (x.querySelector('input')?.value ?? '') || x.innerText.trim().split('\\n')[0]).join(', ') || 'no card');
`
interface Scene { readonly fault: string; readonly title: string; readonly game: string; readonly js: string; /** Another game made of it first. */ readonly makes?: (file: string, to: string) => void; readonly args?: () => unknown }
const secondTrack = (): unknown => { const c = (JSON.parse(keptGame(join(games, 'A/games/0371.json.gz')).text) as { run: { park: { coasters: { station: unknown; track: unknown[] }[] } } }).run.park.coasters[1]!; return { station: c.station, before: c.track.slice(0, Math.floor(c.track.length * 0.6)), after: [] } }
/** The zoo run on over its first goal, when the keepers come, and put away as the page puts it away. */
function afterKeepers(file: string, to: string): void {
  const all = JSON.parse(gunzipSync(readFileSync(file)).toString()) as Record<string, string>, key = Object.keys(all).filter((k) => /^dinopark\.game/.test(k)).sort((a, b) => JSON.parse(all[b]!).savedAt - JSON.parse(all[a]!).savedAt)[0]!, game = JSON.parse(all[key]!) as { stands: { zoo: unknown } }, { run } = openZoo(game.stands.zoo as never)!
  while (!run.park.record.length) tickRun(run)
  for (let i = 0; i < 30; i++) tickRun(run)
  game.stands.zoo = JSON.parse(JSON.stringify(keepZoo({ run, entries: [] })))
  writeFileSync(to, gzipSync(JSON.stringify({ ...all, [key]: JSON.stringify(game) })))
}
const SCENES: readonly Scene[] = [
  { fault: '3', title: 'A hotel in the hand, from its tile to the button', game: 'C/games/0451', js: `
await page.evaluate(() => window.__areas.enter(window.__areas.isle().areas.find((a) => a.id.startsWith('safari')).id)); await go(50);
await press(await at('.b-sign[data-sign="houses"]')); await press(await at('.ar .tools .tile', '^Hotel')); await go(50);
const b = await at('.just .room button'); await shot('3-a-chosen', 'chosen: ' + b[2]); await to(b, 5); await go(6); await shot('3-b-there', 'on it: ' + (await words('.just .room button')));
await page.mouse.down(); await go(3); await page.mouse.up(); await go(40); const acts = await page.evaluate(() => window.__areas.acts().map((a) => a.do + ' ' + (a.action?.type ?? '') + ' in ' + a.area).join(', ')); await shot('3-c-pressed', 'pressed: ' + (acts || 'the view goes there'))` },
  { fault: '9', title: 'The sign "Buildings"', game: 'A/games/0371', js: `await press(await at('.b-sign[data-sign="houses"]')); await to([640, 250]); await shot('9-row', 'its row: ' + (await page.evaluate(() => [...document.querySelectorAll('.fb-pal .dp-tile')].filter((x) => x.offsetWidth > 0).slice(0, 4).map((x) => x.innerText.split('\\n')[0]).join(', '))))` },
  { fault: '10', title: '"Buy" on the SALE sign, the view drawn back', game: 'C/games/0023', js: `
await to([400, 400]); for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 100); await go(6) } await go(30); await press(await at('.fb-sale', '', 0.5, 0.6)); const b = await at('.fb-sale i[data-yes]', '', 0.5, 0.3); await to(b); await go(6);
await shot('10-a-buy', 'under the pointer: ' + (await page.evaluate(([x, y]) => { const k = document.elementFromPoint(x, y).closest('button'); return k.classList.contains('fb-sale') ? 'Buy' : 'an unseen button of a name' }, b))); const had = await page.evaluate(() => window.__run.run().park.bought); await page.mouse.down(); await go(3); await page.mouse.up(); await go(50); await shot('10-b-bought', 'pressed: ' + ((await page.evaluate(() => window.__run.run().park.bought)) > had ? 'the land is his' : 'the card of ' + (await open())))` },
  { fault: '10', title: '"Best place" at the window\'s edge', game: 'A/games/0371', js: `
await press(await at('.b-sign[data-sign="animals"]')); const t = await at('.fb-pal .dp-tile', 'Velociraptor'); await press(t); await go(30); for (let i = 0; i < 12 && !(await page.evaluate(() => [...document.querySelectorAll('.dp-edge.off')].some((x) => !x.hidden))); i++) { await page.keyboard.down('d'); await go(20); await page.keyboard.up('d'); await go(6) }
const b = await page.evaluate(() => { const r = [...document.querySelectorAll('.dp-edge')].find((x) => !x.hidden).querySelector('b').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }); await shot('10-c-star', 'chosen: ' + (await words('.dp-edge'))); to.at = [520, 640]; await to(b, 6); await go(6); await shot('10-d-star-there', 'on it: ' + (await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('.dp-edge') ? 'the sign' : 'the ground under it', b)))` },
  { fault: '15', title: 'The sum of the coaster beside "Finish the track"', game: 'A/games/0290', args: secondTrack, js: `
await page.evaluate((c) => { const r = window.__run.run(); r.park = { ...r.park, chalk: c } }, ARGS); await press(await at('.b-sign[data-sign="rides"]')); await press(await at('[data-id="coaster:lay"]')); await go(20);
const end = ARGS.before.at(-1).cell; for (const d of [1, 31, 30, 29, -1, -29, 2, 60]) { const p = await page.evaluate((c) => window.__run.screenAt(c), end + d); if (p && p.y < 540 && p.y > 40) { await to([p.x, p.y], 6); await go(25) } }
const b = await at('[data-action="co-home"]'); await to(b, 5); await go(3); const sum = /(Finished: |from )\\$[\\d.]+M/.exec((await at('[data-id="coaster:lay"]'))[2])?.[0]; await shot('15-a-sum', 'beside the button: ' + sum); await go(3); await page.mouse.down(); await go(3); await page.mouse.up(); await go(40); await shot('15-b-asks', 'pressed, it asks: ' + (await words('[data-action="co-yes"]')))` },
  { fault: '17', title: 'The zoo opened again after the keepers came', game: 'A/games/0034', makes: afterKeepers, js: `await to([640, 40]); await go(20); await shot('17-opened', 'squares of staff path: ' + (await page.evaluate(() => [...window.__run.run().park.kind].filter((k) => k === 2).length)) + ' (left with 6)')` },
  { fault: '24', title: 'The arrow at the foot of a window', game: 'D/games/0357', js: `
await press(await at('.b-bar [data-b="book:guests"]')); await go(40); const b = await page.evaluate(() => { const r = [...document.querySelectorAll('.b-end.more')].find((x) => x.offsetHeight > 0).getBoundingClientRect(); return [r.left + r.width / 2, r.bottom - 7] }); await to(b); await go(6); await shot('24-a-arrow', 'the pointer on the arrow'); await page.mouse.down(); await go(3); await page.mouse.up(); await page.waitForTimeout(700); await go(40); await shot('24-b-pressed', 'pressed: ' + (await open()))` },
  { fault: '25', title: '"Which animal is mine?", and a name pressed', game: 'B/games/0268', js: `
for (let i = 0; i < 3 && !/Which animal/.test(await page.evaluate(() => document.body.innerText)); i++) { const k = await page.evaluate(() => window.__run.keeperAt(0)); await press([k.x, k.y]); await go(40) }
await to([640, 250]); for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 100); await go(8) } await go(20); const b = await page.evaluate(() => { const b = [...document.querySelectorAll('.fb-name')].find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.top > 40 && r.bottom < 660 && r.left > 10 && r.right < 1270 && document.elementFromPoint(r.left + r.width * 0.4, r.top + r.height / 2) === x }).getBoundingClientRect(); return [b.left + b.width * 0.4, b.top + b.height / 2] });
await press(b); await go(20); await shot('25-keeper', (await page.evaluate(() => document.activeElement instanceof HTMLInputElement)) ? 'he is asked to rename it' : 'its keeper: ' + (await page.evaluate(() => window.__run.run().park.pens.filter((p) => p.carer !== undefined).map((p) => p.name).join() || 'nobody')))` },
  { fault: '25', title: 'The spiral of the viewing tower', game: 'B/games/0213', js: `
const p = await page.evaluate(() => { const k = window.__run.run().park, q = k.pens.find((x) => x.tower), side = Math.round(Math.sqrt([...k.owner].filter((o) => o === q.id).length)), x0 = q.corner % 30, y0 = Math.floor(q.corner / 30), m = (side - 1) / 2, f = { south: [Math.floor(m), side], north: [Math.ceil(m), -1], east: [side, Math.floor(m)], west: [-1, Math.ceil(m)] }[q.turn], at = window.__run.screenAt((y0 + f[1]) * 30 + x0 + f[0]); return [at.x, at.y - 16 * 360 / window.__run.viewNow().half * 0.87] });
await press(p); await go(50); await shot('25-tower', 'pressed near its top: ' + (await page.evaluate(() => [...document.querySelectorAll('.dp-panel,.run-animal')].filter((x) => x.offsetWidth > 30 && !x.matches('.fb-pal,.dp-tip')).map((x) => x.querySelector('input')?.value || x.innerText.trim().split('\\n')[0]).join(', '))))` },
]

const said: Record<string, string> = existsSync(join(out, 'said.json')) ? JSON.parse(readFileSync(join(out, 'said.json'), 'utf8')) as Record<string, string> : {}
/** The page's own process listens there until it is told; told gently, its browser goes and it stays. */
const ends = (port: number): void => void spawnSync('sh', ['-c', `for p in $(ss -ltnp | grep ':${port} ' | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do kill $p; sleep 1; kill -9 $p 2>/dev/null; done`])
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))
/** One scene on one build, on a page of its own, which ends with it. */
async function plays(s: Scene, i: number, [build, dist]: (typeof BUILDS)[number]): Promise<void> {
  const dir = join(out, 'pages', `${i}-${build}`), file = join(dir, 'games', '0001.json.gz'), port = 4900 + i * 2 + (build === 'after' ? 1 : 0)
  mkdirSync(join(dir, 'games'), { recursive: true })
  if (s.makes) s.makes(join(games, `${s.game}.json.gz`), file); else copyFileSync(join(games, `${s.game}.json.gz`), file)
  ends(port)
  const from = spawnSync(process.execPath, [join(import.meta.dirname, '../play/newcomerDay.ts'), 'from', dir, '1', String(port)], { env: { ...process.env, EYE_DIST: dist }, encoding: 'utf8' })
  if (from.status !== 0) { console.log(`${s.fault} ${build}: the page did not open: ${from.stderr.slice(0, 300)}`); return }
  let text = ''
  for (let k = 0; k < 3; k++) try { text = await (await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: `const ARGS = ${JSON.stringify(s.args?.() ?? null)};\n${HEAD}\ntry {\n${s.js}\n} catch (x) { said.push(['broke', String(x).slice(0, 300)]) }\nreturn '@@' + JSON.stringify(said)` })).text(); break } catch { await wait(1500) }
  const line = text.split('\n').find((l) => l.startsWith('@@'))
  for (const [name, says] of line ? (JSON.parse(line.slice(2)) as [string, string][]) : [['broke', text.slice(0, 300)] as const]) { said[`${name}-${build}`] = says; console.log(`${s.fault} ${build} ${name}: ${says}`); if (existsSync(join(dir, 'eye', `${name}.jpg`))) copyFileSync(join(dir, 'eye', `${name}.jpg`), join(out, `${name}-${build}.jpg`)) }
  ends(port)
}
const scenes = SCENES.map((s, i) => [s, i] as const).filter(([s]) => !only.length || only.includes(s.fault)), queue = scenes.flatMap(([s, i]) => BUILDS.map((b) => [s, i, b] as const))
await Promise.all(Array.from({ length: Number(flag('jobs', '3')) }, async () => { for (let q = queue.shift(); q; q = queue.shift()) await plays(...q) }))
writeFileSync(join(out, 'said.json'), JSON.stringify(said, null, 1))
// Two in a row, before and after, each with what the page said under it.
const names = [...new Set(Object.keys(said).map((k) => k.replace(/-(before|after)$/, '')))].filter((n) => existsSync(join(out, `${n}-before.jpg`)) && existsSync(join(out, `${n}-after.jpg`))).sort((a, b) => Number(a.split('-')[0]) - Number(b.split('-')[0]) || a.localeCompare(b))
for (let i = 0; i < names.length; i += 3) spawnSync('montage', [...names.slice(i, i + 3).flatMap((n) => BUILDS.flatMap(([b]) => ['-label', `${n.split('-')[0]}, ${b}. ${said[`${n}-${b}`]}`.replace(/%/g, '%%'), join(out, `${n}-${b}.jpg`)])), '-tile', '2x', '-geometry', '760x+8+6', '-pointsize', '17', '-quality', '82', join(out, `sheet-${i / 3 + 1}.jpg`)])
console.log(`${names.length} pairs on ${Math.ceil(names.length / 3)} sheets in ${out}`)
process.exit(0)
