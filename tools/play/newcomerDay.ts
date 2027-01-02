/**
 * The park built by somebody who has never seen the game: a page held open whose clock stands between two moves, and a player who has the mouse, the keyboard and a notebook, and nothing else. The night's is newcomer.ts.
 *
 *   pnpm vite build
 *   node tools/play/newcomerDay.ts open DIR PORT ['seed=7'] [--game=FILE.json.gz]      a new game at its first page, or one that was kept (of any DIR's games/); stays up in the background
 *   node tools/play/newcomerDay.ts play DIR PORT [--helper=1] [--pictures=70] [--minutes=150] [--effort=high] [--told=FILE: other words than TOLD]      helper after helper plays it, till a year of its calendar is over
 *   node tools/play/newcomerDay.ts play DIR PORT --helper=7 --isle=6 ...      somebody goes on with a kept game till six months of the island are over; said-6.md in DIR is what he is given to read
 *   node tools/play/newcomerDay.ts play DIR PORT --escapes=3 --out=3 ...               to the control screen: till so many escapes are over and by nothing else but the minutes, or the night; and while one is out no move is longer than so many seconds. The games to begin with: controlGames.ts
 *   node tools/play/newcomerDay.ts escapes DIR                         each escape by itself: who, where, how long, each order with its second, and what it came to
 *   node tools/play/newcomerDay.ts move DIR PORT '{"do":"click","at":[65,698],"seconds":2}'      one move by one's own hand
 *   node tools/play/newcomerDay.ts read DIR 130 154                    his words beside what was true: month, money, guests, what his hand did, what it changed, and what he wrote of it
 *   node tools/play/newcomerDay.ts spent DIR                           what his time went on, in seconds of the game, a line a month; and the longest stretches in which he decided nothing
 *   node tools/play/newcomerDay.ts from DIR N PORT                     the game as it was kept at picture N, opened on a page of its own, to look a fault up
 *   node tools/play/newcomerDay.ts sheet OUT.jpg 'DIR/137=the plate that is gone' ...      chosen pictures on one sheet, two in a row, each with its words under it
 *   node tools/play/newcomerDay.ts quarters DIR OUT.jpg                his whole park at the end of each quarter, from the games kept there (--first=8: from the eighth on)
 *   node tools/play/newcomerDay.ts account DIR OUT.md 'Player C'        all he wrote, word for word: his notes with the picture and the month, and what each helper left for the next
 *
 * A move is what a hand does (the pointer goes to a place in the picture and rests there, clicks, drags, turns the wheel; a key) and then some seconds of the game at the speed he has set. Back come the picture at its end,
 * 1280 x 720, so that a place in it is a place on the page, three small ones from on the way, and in words what was heard. It ends by itself when something new comes up on the page (`FRESH`).
 *
 * In DIR: pictures/0001.jpg (and 0001-way.jpg), moves.jsonl (each move, what was heard by its name, and how the park truly stood: for whoever reads it afterwards, never for him), games/0001.json.gz (the game as the page
 * itself keeps it), notes.md, helper-N.jsonl and said-N.md.
 */
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { Heard } from '../../src/game/sound/ears.ts'
import { LEAST, NOTE, daySound, flag, heardSaid, hold, jpeg, linesOf, pad, pictures, piece as pieceOf, playOn, serve, sheet, words, notesOf, wrote, type Content, type Tool } from './newcomerHelper.ts'

const [mode, dirArg, portArg, rest] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string, string?, string?]
const dir = resolve(dirArg)
const PICTURES = Number(flag('pictures', '70')), MINUTES = Number(flag('minutes', '150'))
/** Longest he lets it run without looking, seconds. */
const LONGEST = 60
/** `--skips=12`: after so many moves with nothing out, the clock runs on to the next warning of an escape by itself: for whoever is here for the control screen, on an island, where building takes an hour and more between two. */
const SKIPS = Number(flag('skips', '0'))
/** `--bare`: no pictures from on the way, but on the control screen: on an island each costs a machine without a graphics card some ten seconds, and a move was a minute and a half. */
const BARE = process.argv.includes('--bare')
/** And while an animal is out: these players cannot be quick, so they look oftener. */
const OUT = Number(flag('out', '5'))
/** A year of the calendar, and so many escapes dealt with, are enough (the task's of 2027-01-01). */
const MONTHS = 12, ESCAPES = 3
/** Till so many escapes are over, whatever the month (`--escapes`): for the control screen. */
const SCREEN = Number(flag('escapes', '0'))
/** So many months of the island, for one who goes on with a kept game (`--isle`): then neither the year nor the escapes end it. */
const ISLE = Number(flag('isle', '0'))

const DOES = ['rest', 'click', 'doubleclick', 'rightclick', 'drag', 'wheel'] as const
interface Move { readonly do?: (typeof DOES)[number]; readonly at?: [number, number]; readonly to?: [number, number]; readonly wheel?: number; readonly key?: string; readonly hold?: string[]; readonly type?: string; readonly seconds?: number; /** What he means it to do, in his words, said with the move. */ readonly for?: string }
/** How the park stood. `month`: since the first, March of year 1, which is 0, through zoo and island; -1 where no date stands. */
/** The control screen as it truly stands, and the orders he has given on it since the last picture; `ended`: what the last one came to, in the picture after it. */
interface Desk { readonly beat: string; readonly second: number; readonly kind: string; readonly rain: boolean; readonly killed: number; readonly menHurt: number; readonly beasts: readonly string[]; readonly units: readonly string[]; readonly orders: readonly string[] }
interface Truth { readonly desk?: Desk | null; readonly ended?: unknown; readonly where: 'zoo' | 'island' | 'between' | 'night'; readonly month: number; readonly date: string; readonly cash: string; readonly guests: string; readonly speed: string; readonly control: boolean; readonly inbox: string; readonly news: string; readonly rating: string; readonly seat: readonly string[]; readonly did: readonly string[]; readonly counts: Readonly<Record<string, number>> }
interface Went { readonly stopped: string | null; /** Ticks the clock has run on by itself. */ readonly passed: number; readonly errors: readonly string[]; readonly from: number; readonly to: number; readonly broke: string | null; readonly heard: Heard[]; readonly small: string[]; readonly big: string; readonly truth: Truth; readonly game: string }
interface Row { readonly passed?: number; readonly n: number; readonly helper: number; readonly second: number; readonly move: Move; readonly took: number; readonly broke: string | null; readonly truth: Truth; readonly errors: readonly string[]; readonly heard: [number, string, number][]; readonly escapes: number }


const KEYS: Readonly<Record<string, string>> = { space: ' ', escape: 'Escape', esc: 'Escape', enter: 'Enter', tab: 'Tab', backspace: 'Backspace', delete: 'Delete', shift: 'Shift', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown' }
const keyOf = (k: string): string => {
  const low = k.trim().toLowerCase(), to = KEYS[low] ?? (/^[a-z0-9+\-=,.\[\]/?]$/.test(low) ? low : /^f\d\d?$/.test(low) ? low.toUpperCase() : undefined)
  if (to === undefined) throw new Error(`no such key: ${k}`)
  return to
}

/**
 * What is new on the page, asked in it: a line of news, one letter more, a window or a card, the control screen, a screen of its own. Numbers in a line do not make it a new one. What floats over the ground (boards, thoughts) does not count,
 * nor what the pointer says, nor a tray; and a line he has had once in this game is not new again, unless an animal is out. What came within the first second is the answer to his own hand.
 */
const FRESH = String.raw`() => {
  const seen = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 30 && r.height > 12 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.3 };
  const plain = (t) => (t ?? '').replace(/[\d.,$%+−-]+/g, '#').replace(/\s+/g, ' ').trim();
  const out = [];
  for (const el of document.querySelectorAll('.b-news p, .b-alarm, .b-owner, #status')) if (seen(el) && plain(el.textContent)) out.push('line: ' + plain(el.textContent).slice(0, 90));
  const post = document.querySelector('.b-key.post'); if (post) out.push('letters: ' + (parseInt(post.textContent, 10) || 0));
  for (const el of document.querySelectorAll('.b-win, .dp-panel:not(.fb-pal):not(.dp-tip), .ctl, .mv, .overlay.front > *, .b-letter.new.open')) if (seen(el)) { const head = el.querySelector('h1, h2, h3, header, b'); out.push('window: ' + plain((head ?? el).textContent).slice(0, 50)) }
  return out;
}`

/** How it stands, asked in the page: of the run itself, and of the bar he reads. */
const STANDS = String.raw`(had) => {
  const text = (s) => (document.querySelector(s)?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const z = window.__run, a = window.__areas, at = z ? z.run() : null, isle = a ? a.run() : null;
  const date = text('.b-date .long') || text('.b-date'), m = /([A-Z][a-z]{2})[a-z]*, year (\d+)/.exec(date);
  const month = m ? (Number(m[2]) - 1) * 12 + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m[1]) - 2 : -1;
  const counts = {}, add = (k, n) => { if (n) counts[k] = (counts[k] ?? 0) + n };
  for (const p of at ? [at.park] : isle ? isle.isle.areas.map((x) => x.site) : []) for (const k of ['pens', 'buildings', 'decor', 'lines', 'coasters', 'rides']) add(k, Array.isArray(p[k]) ? p[k].length : 0);
  if (isle) { add('zones', isle.isle.areas.length); add('crates', isle.isle.crates.length); for (const x of isle.isle.areas) { add('resorts', x.resorts.length); add('ranges', x.ranges.length); add('young', x.brood?.young.length ?? 0) } }
  const entries = z ? (z.log().entries ?? []) : [], short = (x) => { const s = JSON.stringify({ ...x, tick: undefined }); return x.tick + ' ' + (s.length > 260 ? s.slice(0, 260) + '…' : s) };
  // What is new since the last picture: in the zoo his own log, on the island what happened.
  const told = isle ? isle.events.slice(Math.max(0, isle.events.length - Math.max(0, isle.told - had.events))) : [];
  // The island lists what he has pressed this month.
  const isles = a ? a.acts() : [], pressed = isles.slice(isles.length >= had.acts ? had.acts : 0).map((action) => ({ tick: isle.tick, kind: 'act', action }));
  const c = window.__control, e = c ? c.escape() : null, one = (n) => Math.round(n * 10) / 10, aim = (a) => a === null ? 'no order' : 'beast' in a ? 'at ' + e.beasts[a.beast].name : 'to a place';
  const desk = e && {
    beat: c.beat(), second: e.tick / 10, kind: e.case.kind, rain: e.case.rain, killed: e.killed, menHurt: e.menHurt,
    beasts: e.beasts.map((b) => b.name + ' the ' + b.species + ': ' + (b.fate ?? b.mood) + ', killed ' + b.had + ', darts ' + b.darts + '/' + b.wild.darts + ', rounds ' + b.rounds + '/' + b.wild.rounds),
    units: e.units.map((u) => u.kind + ' ' + u.id + ': ' + u.mode + ' ' + aim(u.aim) + ', ' + u.arms + ', ' + (u.men - u.down) + ' men, fired ' + u.fired),
    orders: e.orders.filter((o) => o.tick / 10 > (had.desk ?? -1)).map(({ tick, order: o }) => tick / 10 + ' s: ' + (o.kind === 'send' ? 'team ' + o.unit + ' ' + aim(o.aim) : o.kind === 'arms' ? o.arms + (o.unit === undefined ? ' all' : ' team ' + o.unit) : o.kind === 'gate' ? 'gate ' + o.gate + (o.shut ? ' shut' : ' open') : 'CLEAR at ' + one(o.at.x) + ',' + one(o.at.y))),
  };
  const ended = had.desk !== null && !(z ?? a)?.control() ? (at ?? isle?.isle)?.ended?.result ?? null : null;
  return {
    desk, ...(ended ? { ended } : {}),
    where: z ? 'zoo' : a ? 'island' : window.__dino ? 'night' : 'between', month, date, cash: text('.b-purse'), guests: text('.b-guests'), speed: document.querySelector('.b-time.on')?.getAttribute('aria-label') ?? '', control: !!(z ?? a)?.control(),
    inbox: text('.b-key.post'), news: text('.b-news'), seat: [...document.querySelectorAll('.b-bar .b-key')].map((b) => b.dataset.tip).filter(Boolean),
    acts: isles.length, rating: text('.b-rating'), did: [...entries.slice(had.entries), ...pressed, ...told].map(short), counts, entries: entries.length, events: isle ? isle.told : 0,
  };
}`

/** One move, in the page's hand. Runs there: `e` and `page` are eye.ts's. */
const MOVE = String.raw`
const T = ${TICK_HZ}, FRESH = ${FRESH}, STANDS = ${STANDS};
if (!e.day) { e.day = { at: [640, 360], errors: [], told: new Set(), entries: 0, events: 0, acts: 0 }; page.on('pageerror', (x) => e.day.errors.push('error: ' + (x.stack ?? x.message).slice(0, 600))); page.on('console', (c) => { if (c.type() === 'error') e.day.errors.push('console: ' + c.text().slice(0, 600)) }) }
const d = e.day, ALARM = /breaks out|is out|escaped/;
const frame = () => page.evaluate(() => window.__handClock.frame);
/** So many frames, the last of them drawn if it is to be seen. */
const go = (n, seen = false) => page.evaluate(([n, u]) => window.__handClock.run(n, u), [n, seen ? Math.max(0, n - 2) : n]);
const take = () => page.evaluate(() => window.__heard.splice(0));
const shot = async () => { await page.evaluate(() => window.__handClock.redraw()); return (await e.picture()).toString('base64') };
const ease = (u) => u * u * (3 - 2 * u);
/** The pointer goes there as a hand takes it, some 1,500 dots a second, and the page sees every step of it. */
const glide = async (x, y) => {
  const [x0, y0] = d.at, n = Math.max(2, Math.min(16, Math.round(Math.hypot(x - x0, y - y0) / 50)));
  for (let i = 1; i <= n; i++) { const u = ease(i / n); await page.mouse.move(x0 + (x - x0) * u, y0 + (y - y0) * u); await go(1) }
  await page.evaluate(([a, b]) => window.__cursorAt(a, b), [x, y]);
  // eye.ts keeps the arrow's place for the picture by its own hand.
  d.at = [x, y];
};
await page.evaluate(() => { window.__tape = null });
const from = await frame(), heard = await take(), small = [];
if (M.at) await glide(...M.at);
// A list that hangs open under its box is the browser's own, and without a window no click of the mouse comes to it: the line he points at is taken by the keyboard, which does.
const box = () => page.evaluate(() => { const s = document.activeElement; if (!(s instanceof HTMLSelectElement)) return null; const r = s.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, foot: r.bottom, n: s.options.length, on: s.selectedIndex } });
const list = M.do === 'click' && d.hangs ? await box() : null, LINE = 25, [lx, ly] = d.at;
const line = list && lx > list.left - 6 && lx < list.right + 60 ? (ly > list.foot ? Math.floor((ly - list.foot) / LINE) : ly < list.top ? list.n - 1 - Math.floor((list.top - ly) / LINE) : -1) : -1;
if (list && line >= 0 && line < list.n) {
  for (let i = list.on; i !== line; i += Math.sign(line - list.on)) await page.keyboard.press(line > list.on ? 'ArrowDown' : 'ArrowUp');
  await page.keyboard.press('Enter'); await go(3); d.hangs = false;
} else if (M.do === 'click' || M.do === 'doubleclick' || M.do === 'rightclick') { const button = M.do === 'rightclick' ? 'right' : 'left'; await go(4); for (let i = 0; i < (M.do === 'doubleclick' ? 2 : 1); i++) { await page.mouse.down({ button }); await go(3); await page.mouse.up({ button }); await go(3) } d.hangs = !d.hangs && (await box()) !== null }
if (M.do === 'drag') { await go(3); await page.mouse.down(); await go(3); await glide(...M.to); await go(4); await page.mouse.up(); await go(3) }
if (M.do === 'wheel') for (let i = 0; i < Math.abs(M.wheel); i++) { await page.mouse.wheel(0, M.wheel > 0 ? -100 : 100); await go(4) }
if (M.type) { for (const c of M.type) { await page.keyboard.type(c); await go(2) } }
if (M.key) { await page.keyboard.down(M.key); await go(3); await page.keyboard.up(M.key); await go(2) }
for (const k of M.hold) await page.keyboard.down(k);
const began = await frame(), ticks = Math.round(M.seconds * T), quarters = ticks >= 2 * T && !(${BARE} && await page.evaluate(() => !window.__control)) ? [1, 2, 3].map((k) => Math.round(ticks * k / 4)) : [], known = new Set();
let broke = null, letters = 0;
const look = async () => page.evaluate('(' + FRESH + ')()');
for (let done = 0; done < ticks;) {
  const to = quarters.find((q) => q > done) ?? ticks, n = Math.min(10, to - done);
  await go(n, to === done + n); done += n;
  heard.push(...await take());
  if (quarters.includes(done)) small.push(await shot());
  const now = await look(), post = Number(/^letters: (\d+)/.exec(now.find((x) => x.startsWith('letters')) ?? '')?.[1] ?? 0);
  const fresh = now.filter((x) => !x.startsWith('letters') && !known.has(x) && !d.told.has(x));
  // A line of the assistant's is new once in a game; a window, and the line of an alarm, each time.
  for (const x of now) if (x.startsWith('line: ') && !ALARM.test(x)) d.told.add(x);
  if (post > letters) fresh.push('a letter');
  letters = post;
  for (const x of now) known.add(x);
  if (done > T && fresh.length && done < ticks) { await go(15); broke = fresh.join(' | '); break }
  // Between the zoo and the island, and on the way to either, the page fetches what it needs in its own time.
  if (!(await page.evaluate(() => window.__run || window.__areas))) await new Promise((r) => setTimeout(r, 200));
}
for (const k of M.hold) await page.keyboard.up(k);
// The clock runs on, unseen, till one is about to break out.
let passed = 0;
if (M.skip) {
  const warned = () => page.evaluate(() => { const n = document.querySelector('.b-news'), game = window.__run ?? window.__areas; return !game || !!game.control() || (!!n && (n.classList.contains('warns') || n.classList.contains('alarm')) && ALARM_IN(n.textContent ?? '')); }).catch(() => true);
  // While he has it stand nothing is asked whether it goes, and so none ever did: six months went by (2027-01-02).
  if (await page.evaluate(() => /^Pause/.test(document.querySelector('.b-time.on')?.getAttribute('aria-label') ?? ''))) { await page.keyboard.press('1'); await go(3) }
  await page.evaluate(() => { window.ALARM_IN = (t) => /breaks? out|(is|are) out/.test(t) });
  while (passed < 6 * 1080 && !(await warned())) { await page.evaluate(() => (window.__run ?? window.__areas).skip(20)); passed += 20; await go(1) }
  await go(10);
}
await go(2, true);
heard.push(...await take());
const big = await shot();
const said = await page.evaluate(() => document.getElementById('status')?.textContent ?? '');
const truth = await page.evaluate('(' + STANDS + ')(' + JSON.stringify({ entries: d.entries, events: d.events, acts: d.acts ?? 0, desk: d.desk ?? null }) + ')');
d.entries = truth.entries; d.events = truth.events; d.acts = truth.acts; d.desk = truth.desk ? truth.desk.second : null;
// Kept as the page keeps it when it is left (src/game/front/gamesPage.ts does the same), without the photographs.
const game = await page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => !/picture|keepsake|ownday|wall|left/.test(k)))) });
const errors = d.errors.splice(0);
return JSON.stringify({ stopped: /^Error/.test(said) ? said : null, passed, errors, from, to: await frame(), broke, heard, small, big, truth, game });
`

const rows = (): Row[] => linesOf<Row>(dir)
const begun = (): { readonly frame: number; readonly query: string } => JSON.parse(readFileSync(join(dir, 'begun.json'), 'utf8')) as { frame: number; query: string }

const inPicture = (at: unknown, what: string): [number, number] => {
  const [x, y] = Array.isArray(at) ? at.map(Number) : []
  if (!Number.isFinite(x) || !Number.isFinite(y) || x! < 0 || y! < 0 || x! > 1279 || y! > 719) throw new Error(`${what} is a place in the picture, [0..1279, 0..719]`)
  return [Math.round(x!), Math.round(y!)]
}
/** His move as the page's hand takes it; whatever is no move is said to him and not done. */
function meant(raw: Move): object {
  const act = raw.do ?? (raw.wheel ? 'wheel' : raw.to ? 'drag' : 'rest')
  if (!DOES.includes(act)) throw new Error(`no such thing to do: ${String(act)}`)
  if (act === 'drag' && !raw.to) throw new Error('a drag needs "to"')
  return { do: act, at: raw.at ? inPicture(raw.at, '"at"') : null, to: raw.to ? inPicture(raw.to, '"to"') : null, wheel: Math.max(-12, Math.min(12, Math.round(raw.wheel ?? 0))), key: raw.key ? keyOf(raw.key) : null, hold: (raw.hold ?? []).map(keyOf), type: (raw.type ?? '').slice(0, 60), seconds: Math.max(0.3, Math.min(LONGEST, Number(raw.seconds ?? 1))) }
}

/** The three from on the way, small, in a row. */
function strip(w: Went, n: number): Buffer | null {
  if (w.small.length === 0) return null
  const out = join(dir, 'pictures', `${pad(n)}-way.jpg`), bits = w.small.map((b, i) => { const f = join(dir, `bit-${i}.jpg`); writeFileSync(f, Buffer.from(b, 'base64')); return f })
  const made = spawnSync('montage', [...bits, '-tile', 'x1', '-geometry', '420x236+3+0', '-background', '#444', '-quality', '82', out])
  if (made.status !== 0) throw new Error(String(made.stderr))
  return readFileSync(out)
}

async function moved(raw: Move, helper: number, skip = false): Promise<{ readonly says: string; readonly pictures: readonly Buffer[]; readonly row: Row }> {
  const m = { ...meant(raw), skip }, w = await pieceOf<Went>(Number(portArg), `const M = ${JSON.stringify(m)};\n${MOVE}`)
  const n = pictures(dir) + 1, big = Buffer.from(w.big, 'base64'), small = strip(w, n), before = rows().at(-1)
  writeFileSync(join(dir, 'pictures', `${pad(n)}.jpg`), big)
  writeFileSync(join(dir, 'games', `${pad(n)}.json.gz`), gzipSync(w.game))
  if (w.stopped !== null) appendFileSync(join(dir, 'stopped.txt'), `picture ${n}: ${w.stopped}\n`)
  const row: Row = { n, helper, second: Math.round(((w.to - begun().frame) / TICK_HZ) * 10) / 10, move: raw, took: Math.round(((w.to - w.from) / TICK_HZ) * 10) / 10, broke: w.broke, truth: w.truth, errors: w.errors, ...(w.passed ? { passed: w.passed } : {}), heard: w.heard.map((h) => [Math.round(h.t), h.key, Math.round(h.gain * 1000) / 1000]), escapes: (before?.escapes ?? 0) + (before?.truth.control === true && !w.truth.control ? 1 : 0) }
  appendFileSync(join(dir, 'moves.jsonl'), `${JSON.stringify(row)}\n`)
  const says = [...(w.passed ? [`After that you let the park run, for some ${(w.passed / 1080).toFixed(1)} months.`] : []), `${w.broke === null ? `${row.took} seconds went by.` : `Something new came up: the move ended after ${row.took} seconds.`}`, heardSaid(w.heard.filter((h) => h.gain >= LEAST), (w.from * 1000) / TICK_HZ, 'You hear nothing in particular.', daySound)].join('\n')
  return { says, pictures: small ? [big, small] : [big], row }
}

// ---------------------------------------------------------------- the page

/** The page's own timers of half a second and more run on the frames' time, as everything else of it does: what goes away by itself after some seconds had gone while he thought. */
const TIMERS = String.raw`() => {
  const own = window.setTimeout, clear = window.clearTimeout, due = new Map(); let next = 1e9;
  // 3000: the clock's own guard for a pointer lock nobody answers (stepClock.ts) is meant in real time.
  window.setTimeout = (fn, ms = 0, ...a) => { if (ms < 500 || ms === 3000) return own(fn, ms, ...a); due.set(++next, { at: performance.now() + ms, fn: () => fn(...a) }); return next };
  window.clearTimeout = (id) => { if (!due.delete(id)) clear(id) };
  const each = () => { for (const [id, t] of due) if (performance.now() >= t.at) { due.delete(id); t.fn() } requestAnimationFrame(each) };
  requestAnimationFrame(each);
}`

/** The game begun anew on the page held on this port. `kept`: what its storage holds before the game looks into it. */
const begin = (query: string, port: number, kept: string | null): Promise<number> => pieceOf<number>(port, String.raw`
const kept = ${JSON.stringify(kept)};
if (!e.begun) { e.begun = true; await page.addInitScript(${TIMERS}); await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#__nudge{display:none!important}'; document.documentElement.append(s) })) }
// From a page of this address where no game runs: one that is left keeps itself once more, over whatever was put there.
await page.goto(new URL('dinopark.jpg', page.url()).href);
await page.evaluate((k) => { localStorage.clear(); if (k) for (const [key, v] of Object.entries(JSON.parse(k))) localStorage.setItem(key, v) }, kept);
await e.open(${JSON.stringify(query)});
await e.move(640, 360);
await e.run(20);
return JSON.stringify(await page.evaluate(() => window.__handClock.frame))`)
async function page(query: string, port: number, kept: string | null): Promise<number> {
  await hold(dir, query, port)
  return begin(query, port, kept)
}

async function open(query: string): Promise<void> {
  for (const d of ['pictures', 'games']) mkdirSync(join(dir, d), { recursive: true })
  const game = flag('game', ''), frame = await page(query, Number(portArg), game === '' ? null : unpacked(resolve(game)))
  writeFileSync(join(dir, 'begun.json'), JSON.stringify({ frame, query }))
  console.log(`${dir}: ${game === '' ? 'a new game' : game} on port ${portArg}, ${query || 'its own site'}`)
}

const unpacked = (file: string): string => gunzipSync(readFileSync(file)).toString()
const kept = (n: number): string => unpacked(join(dir, 'games', `${pad(n)}.json.gz`))

// ---------------------------------------------------------------- to read it afterwards

/** His game as one reads it afterwards: each picture with its month, his money, guests and what his hand did; what it changed in the park, by the game's own log; what made the move end; and under it what he wrote then. */
function read(from: number, to: number): void {
  const notes = notesOf(dir)
  let month = ''
  for (const l of rows()) {
    if (l.n < from || l.n > to) continue
    if (l.truth.date !== month) console.log(`=== ${(month = l.truth.date)}: ${l.truth.cash}, ${l.truth.guests} guests, ${Object.entries(l.truth.counts).map(([k, v]) => `${v} ${k}`).join(', ')}`)
    console.log(`${l.n} s${l.second.toFixed(0)} ${l.truth.cash} ${l.truth.guests}${l.truth.control ? ' CONTROL' : ''} ${l.took} s ${JSON.stringify(l.move)}${l.broke ? ` << ${l.broke}` : ''}${l.errors.length ? ` !! ${l.errors.join(' ; ')}` : ''}`)
    for (const x of l.truth.did) console.log(`      + ${x}`)
    for (const { n, text } of notes) if (n === l.n) console.log(`      "${text.replace(/\s+/g, ' ')}"`)
  }
}

/** Word for word, for whoever reads the report: nothing of it is left out or mended. */
function account(out: string, who: string): void {
  const all = rows(), dates = new Map(all.map((l) => [l.n, l.truth.date || l.truth.where])), notes = notesOf(dir), helpers = [...new Set(all.map((l) => l.helper))], first = join(dir, `said-${helpers[0]! - 1}.md`)
  // A head of his own stands below ours.
  const left = (file: string): string => readFileSync(file, 'utf8').trim().replace(/^#+ /gm, '##### ')
  const parts = helpers.map((h) => {
    const file = join(dir, `said-${h}.md`)
    return `## Helper ${h}\n\n${notes.filter((x) => x.helper === h).map((x) => `**${x.n}** (${dates.get(x.n) ?? '?'}). ${x.text.trim()}`).join('\n\n')}\n${existsSync(file) ? `\n### For the one after him\n\n${left(file)}\n` : ''}`
  })
  writeFileSync(out, `# ${who}, word for word\n\nWhat each helper wrote in the notebook as he played, with the picture he was at and the month of his park, and at the end of each what he left for the one after him.\n\n${helpers[0]! > 1 && existsSync(first) ? `## What the first of them was given to read\n\n${left(first)}\n\n` : ''}${parts.join('\n')}`)
  console.log(`${out}: ${notes.length} notes of ${helpers.length} helpers`)
}

/** Each escape he had, for a report: what was out, each order of his with its second on the screen, and what it came to by the game's own account. */
function escapes(): void {
  const all = rows()
  let n = 0
  for (const [i, l] of all.entries()) {
    const d = l.truth.desk, was = all[i - 1]?.truth.desk
    if (d && !was) console.log(`\n${++n}. ${l.truth.date || l.truth.where}, from picture ${l.n}: ${d.kind}${d.rain ? ' in a storm' : ''}`)
    if (d && l.move.for) console.log(`   ${l.n}: "${l.move.for}" ${JSON.stringify({ ...l.move, for: undefined })}`)
    if (d) for (const o of d.orders) console.log(`   ${l.n}: ${o}`)
    if (d) console.log(`   ${l.n}: at ${d.second} s (${d.beat}) ${d.killed} dead, ${d.menHurt} men hurt; ${d.beasts.join('; ')}`)
    if (was && !d) console.log(`   over at picture ${l.n}: ${JSON.stringify(l.truth.ended ?? null).slice(0, 900)}`)
  }
}

/** What a move was for. `built`: his hand changed the park in it, or he had something from a tray in it and was finding the place; `read`: a window of the bar, a letter or a card stood open; `waited`: he let it run for five seconds or more; `looked`: all else. */
type For = 'built' | 'read' | 'looked' | 'waited' | 'escape'
const FORS: readonly For[] = ['built', 'looked', 'read', 'waited', 'escape']
const acts = (l: Row): readonly string[] => l.truth.did.filter((x) => x.includes('"kind":"act"') && !x.includes('"type":"look"'))
/** By where he pressed on the page of 1280 x 720, and not by what the page says of itself: the signs of the bar at its left open a tray, the rest of it opens windows; a press in the tray takes something into the hand, and Escape, or the bar, puts it down. */
function wasFor(all: readonly Row[]): readonly For[] {
  let now: 'looked' | 'built' | 'read' = 'looked', tray = false
  return all.map((l) => {
    const { at, key } = l.move, press = l.move.do === 'click' || l.move.do === 'doubleclick', [x, y] = at ?? [0, 0]
    if (key !== undefined && /^esc/i.test(key)) { now = 'looked'; tray = false }
    if (press && y >= 676) { tray = x < 258; now = tray || (x >= 1124 && x < 1236) ? (tray ? 'looked' : now) : 'read' }
    else if (press && y >= 564 && (tray || now !== 'read')) now = 'built'
    else if (press && l.truth.did.some((d) => d.includes('"type":"look"'))) now = 'read'
    return l.truth.control ? 'escape' : acts(l).length > 0 ? 'built' : l.took >= 5 && l.truth.speed !== 'Pause (Space)' ? 'waited' : now
  })
}

/** A line a month: money, guests, what he had, what he built, and the seconds of each kind; then the longest stretches between two decisions. */
function spent(): void {
  const all = rows(), kinds = wasFor(all), kind = new Map(all.map((l, i) => [l.n, kinds[i]!])), months = new Map<string, Row[]>()
  for (const l of all) months.set(l.truth.date || l.truth.where, [...(months.get(l.truth.date || l.truth.where) ?? []), l])
  const total: Record<For, number> = { built: 0, looked: 0, read: 0, waited: 0, escape: 0 }
  for (const [date, of] of months) {
    const s: Record<For, number> = { built: 0, looked: 0, read: 0, waited: 0, escape: 0 }, last = of.at(-1)!.truth
    for (const l of of) { s[kind.get(l.n)!] += l.took; total[kind.get(l.n)!] += l.took }
    const did = of.flatMap((l) => acts(l)).map((x) => /"type":"([a-zA-Z]+)"(?:,"(?:species|kind)":"([a-zA-Z]+)")?/.exec(x)).map((m) => (m ? m[2] ?? m[1]! : '?')), n = new Map<string, number>()
    for (const d of did) n.set(d, (n.get(d) ?? 0) + 1)
    console.log(`${date}: ${last.cash}, ${last.guests} guests, rated ${last.rating ?? '?'}; ${Object.entries(last.counts).map(([k, v]) => `${v} ${k}`).join(', ')} | ${[...n].map(([k, v]) => (v > 1 ? `${k} x${v}` : k)).join(', ') || 'built nothing'} | ${FORS.filter((f) => s[f] >= 1).map((f) => `${f} ${Math.round(s[f])} s`).join(', ')} | pictures ${of[0]!.n}-${of.at(-1)!.n}`)
  }
  const sum = FORS.reduce((x, f) => x + total[f], 0)
  console.log(`in all ${Math.round(sum)} s: ${FORS.map((f) => `${f} ${Math.round((100 * total[f]) / sum)} %`).join(', ')}`)
  const at = all.filter((l) => acts(l).length > 0 || l.truth.control || l.truth.did.some((d) => /"kind":"(open|further|storm|evening|lobby|offer|page|back)"/.test(d))), gaps = at.slice(1).map((l, i) => ({ from: at[i]!, to: l, s: l.second - l.took - at[i]!.second }))
  for (const g of gaps.sort((a, b) => b.s - a.s).slice(0, 3)) console.log(`${Math.round(g.s)} s with no decision: pictures ${g.from.n} to ${g.to.n}, ${g.from.truth.date} to ${g.to.truth.date}, with ${g.from.truth.cash} to ${g.to.truth.cash}`)
}

/** The last picture of each quarter, in which he has the whole of his park drawn for him by the page's own photograph. */
async function quarters(out: string): Promise<void> {
  const all = rows(), cells: string[] = [], port = Number(flag('port', '4899'))
  await hold(dir, '', port)
  for (let q = Number(flag('first', '1')); q <= Math.ceil((1 + Math.max(...all.map((x) => x.truth.month))) / 3); q++) {
    const l = all.filter((x) => x.truth.month >= 0 && x.truth.month < q * 3).at(-1)
    if (!l || l.truth.month < (q - 1) * 3) continue
    const shot = join(dir, `quarter-${q}.jpg`)
    await begin('', port, kept(l.n))
    const url = await pieceOf<string>(port, String.raw`
for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window.__run ?? window.__areas))); i++) { const go = await e.find('Go on') ?? await e.find('Continue'); if (go) await e.click(go.x, go.y); await e.run(10) }
await e.run(30);
// The island takes no photograph of itself: from under the plate with the title, the view is set over all of his zones, near enough for the near drawing (up to 320 m of half its height).
if (await page.evaluate(() => !!window.__areas)) {
  const on = await e.find('Continue'); if (on) await e.click(on.x, on.y);
  const at = [];
  for (const id of await page.evaluate(() => window.__areas.isle().areas.map((a) => a.id))) { await page.evaluate((id) => window.__areas.enter(id), id); await page.evaluate(() => window.__handClock.run(60, 60)); at.push(await page.evaluate(() => window.__areas.view())) }
  const xs = at.map((v) => v.x), zs = at.map((v) => v.z), mid = (l) => (Math.min(...l) + Math.max(...l)) / 2, wide = (l) => Math.max(...l) - Math.min(...l);
  await page.evaluate((v) => window.__areas.look(v), { x: mid(xs), z: mid(zs), half: Math.min(310, 170 + 0.45 * Math.max(wide(xs), wide(zs))) });
  await e.run(20);
}
return JSON.stringify(await page.evaluate(() => window.__run?.photo?.()?.whole ?? '') || 'data:image/jpeg;base64,' + (await e.picture()).toString('base64'))`)
    writeFileSync(shot, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
    cells.push('-label', `${l.truth.date}: ${l.truth.cash.replace(/[+-].*/, '')}, ${l.truth.guests.replace(/goal.*/, '')} guests`, shot)
  }
  await fetch(`http://127.0.0.1:${port}`, { method: 'POST', body: '/*close*/' }).catch(() => undefined)
  const made = spawnSync('montage', ['-background', '#111', '-fill', '#ddd', '-pointsize', '15', ...cells, '-tile', '2x', '-geometry', '560x315+6+6', '-quality', '84', out])
  if (made.status !== 0) throw new Error(String(made.stderr))
  console.log(`${out}: ${cells.length / 3} quarters`)
}

// ---------------------------------------------------------------- the player

/** What each is told, word for word (the task's of 2027-01-01). */
const TOLD = `You are playing a game you have never seen. You have bought it because you like building parks. You have the mouse and the keyboard; time stands still between your moves, and runs as long as you say in each. Play as you would at home, and do what you feel like doing with your park. Write down as you go: what you want to do next and why; each time something was not as you expected, what you saw, what you took it for, what you tried and what came of it; each time you waited for something, what for. When you have looked at seventy pictures, stop and write what somebody needs to know who goes on from here: what the park is like, what you were about to do.`
const place = (what: string): object => ({ type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2, description: what })
const TOOLS: readonly Tool[] = [
  {
    name: 'move',
    description: `One move of your hand, and then some seconds of the game, up to ${LONGEST}. Back come the picture at the end of it (1280 wide, 720 high; a place in it is [across, down] from its upper left corner, and your pointer is the white arrow), ${BARE ? 'while an animal is out also' : 'under it'} three small ones from on the way if it was two seconds or longer, and in words what you heard. The pointer stays where it is till you take it elsewhere; to read what the game says of a thing under the pointer, rest on it for a second. If something new comes up on the page the move ends by itself, so a long one costs you nothing. Only when you let seconds go by does time pass: give a click a second or two to see what came of it, and where you want to wait, wait.`,
    inputSchema: { type: 'object', properties: {
      do: { type: 'string', enum: [...DOES], description: 'What the mouse does at `at`: "rest" there, "click", "doubleclick", "rightclick", "drag" (button down at `at`, let go at `to`), "wheel" (turned there).' },
      at: place('The place in the picture your pointer goes to first, [across, down].'),
      to: place('For a drag: where you let go.'),
      wheel: { type: 'number', description: 'For the wheel: so many notches, away from you, or with a minus toward you. 1 to 12.' },
      key: { type: 'string', description: 'A key pressed once and let go, such as "space", "escape", "1", "r".' },
      hold: { type: 'array', items: { type: 'string' }, description: 'Keys held down while the seconds go by, such as ["w"] or ["left"].' },
      type: { type: 'string', description: 'Letters typed, where there is a box to write in.' },
      seconds: { type: 'number', description: `How long the game goes on after that, 0.3 to ${LONGEST}.` },
      for: { type: 'string', description: 'In a few words, what this press is to do.' },
    } },
  },
  NOTE,
]

const overNow = (): string | null => {
  const all = rows(), l = all.at(-1)
  if (!l) return null
  if (SCREEN > 0) return l.truth.where === 'night' ? 'the night has come' : l.escapes >= SCREEN ? `${SCREEN} escapes dealt with` : l.second > MINUTES * 60 ? `${MINUTES} minutes` : null
  if (ISLE > 0) {
    const landed = all.find((x) => x.truth.where === 'island' && x.truth.month >= 0)
    return landed && l.truth.month - landed.truth.month >= ISLE ? `${ISLE} months of the island are over` : l.truth.where === 'night' ? 'the night has come' : l.second > MINUTES * 60 ? `${MINUTES} minutes` : null
  }
  return l.truth.month >= MONTHS ? 'a year is over' : l.truth.where === 'night' ? 'the night has come' : l.escapes >= ESCAPES ? `${ESCAPES} escapes dealt with` : l.second > MINUTES * 60 ? `${MINUTES} minutes` : null
}
const STOPPED = 'The game has stopped by a fault of its own. Play no further, and write down what you know.'
const stopped = (): boolean => existsSync(join(dir, 'stopped.txt'))

/** What `play` gives the helper: his hands and his notebook. */
function hands(): void {
  const helper = Number(flag('helper', '1'))
  let seen = rows().filter((l) => l.helper === helper).length
  serve(TOOLS, async (name, args): Promise<Content[]> => {
    if (name === 'note') return wrote(dir, helper, String(args.text ?? ''))
    if (stopped()) return words(STOPPED)
    if (overNow() !== null) return words('Your time with the game is over. Play no further: write what the park is like, and what you were about to do.')
    if (seen >= PICTURES) return words(`You have looked at ${PICTURES} pictures. Play no further: write what somebody needs to know who goes on from here.`)
    const out = rows().at(-1)?.truth.control === true, asked = args as Move
    const all = rows(), last = all.findLastIndex((l) => l.truth.control || l.passed !== undefined), idle = all.length - 1 - last
    const m = await moved(out ? { ...asked, seconds: Math.min(OUT, Number(asked.seconds ?? 1)) } : asked, helper, !out && SKIPS > 0 && idle >= SKIPS), left = PICTURES - ++seen
    return [...m.pictures.map(jpeg), ...words(`${m.says}\n${m.row.truth.control ? `While this lasts no move of yours is longer than ${OUT} seconds.\n` : ''}(Your picture ${seen} of ${PICTURES}.${left === 0 ? ' It was the last: stop here, and write what somebody needs to know who goes on from here.' : ''})`)]
  })
}

const play = (): Promise<void> => playOn({
  dir, told: flag('told', '') === '' ? TOLD : readFileSync(resolve(flag('told', '')), 'utf8').trim(), stopped, over: overNow,
  hands: (helper) => [resolve(import.meta.filename), 'hands', dir, String(portArg), `--helper=${helper}`, `--pictures=${PICTURES}`, `--minutes=${MINUTES}`, `--isle=${ISLE}`, `--escapes=${SCREEN}`, `--out=${OUT}`, ...(BARE ? ['--bare'] : []), `--skips=${SKIPS}`],
  where: () => { const l = rows().at(-1); return `picture ${l?.n}, second ${l?.second}, ${l?.truth.date}, ${l?.truth.cash}, ${l?.truth.guests} guests` },
})

if (mode === 'open') await open(rest ?? '')
else if (mode === 'move') { const m = await moved(JSON.parse(rest ?? '{}') as Move, 0, process.argv.includes('--skip')); console.log(`${m.says}\npicture ${m.row.n}, second ${m.row.second}, ${m.row.truth.date} ${m.row.truth.cash} ${m.row.truth.guests}${m.row.broke ? `\nended by: ${m.row.broke}` : ''}${m.row.errors.length ? `\n${m.row.errors.join('\n')}` : ''}`) }
else if (mode === 'from') console.log(`frame ${await page('', Number(rest), kept(Number(portArg)))}: picture ${portArg} of ${dir} on port ${rest}`)
else if (mode === 'read') read(Number(portArg ?? 1), Number(rest ?? 1e9))
else if (mode === 'spent') spent()
else if (mode === 'escapes') escapes()
else if (mode === 'account') account(resolve(portArg!), rest ?? 'The player')
else if (mode === 'sheet') sheet(resolve(dirArg), process.argv.slice(4))
else if (mode === 'quarters') await quarters(resolve(portArg!))
else if (mode === 'hands') hands()
else if (mode === 'play') await play()
else throw new Error('node tools/play/newcomerDay.ts open|play|move|read|spent|escapes|account|from|sheet|quarters DIR ...')
