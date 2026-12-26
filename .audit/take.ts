// plays the evening once through tools/film/film.ts and keeps it as a take: node .audit/take.ts URL TAKE_DIR [PORT]   (the page is served already)
// The marks it prints (a name and a tick) are written to TAKE_DIR/marks.json: from them the pieces of the film are chosen.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , base = '', dir = 'shots/take', port = '47991'] = process.argv
const QUERY = process.env.ZOO ?? 'seed=5&played=careful&days=12&coasters=good&lines=good&cash=200'
mkdirSync(dir, { recursive: true })
const film = spawn('node', ['tools/film/film.ts', 'play', `${base}?day=run&${QUERY}&escape=none`, dir, port], { stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise<void>((ok, no) => {
  film.stdout.on('data', (d: Buffer) => { process.stdout.write(d); if (String(d).includes('film on')) ok() })
  film.on('close', () => no(new Error('the film tool ended')))
})
type Cmd = Record<string, unknown>
let tick = 0
const post = async (...list: Cmd[]): Promise<string> => {
  const said = await (await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify(list) })).text()
  if (said.includes('ERROR')) { console.log(said); if (!process.env.GO_ON) { await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: '[{"do":"close"}]' }).catch(() => {}); process.exit(1) } }
  tick = Number(/-> (\d+)/.exec(said)?.[1] ?? tick)
  return said
}
const ask = async <T,>(js: string): Promise<T> => JSON.parse(/^state: (.*)$/m.exec(await post({ do: 'state', js }))?.[1] ?? 'null') as T
const marks: Record<string, number> = {}
const mark = (name: string): void => { marks[name] = tick; console.log(`MARK ${name} ${tick}`); writeFileSync(join(dir, 'marks.json'), JSON.stringify(marks)) }
const wait = (ticks: number): Cmd => ({ do: 'wait', ticks: Math.round(ticks) })
const click = (on: string, ticks = 16): Cmd => ({ do: 'click', on, ticks })
const shot = (name: string): Cmd => ({ do: 'shot', name })
const until = async (js: string, step: number, most: number): Promise<boolean> => { for (let k = 0; k < most; k += step) { if (await ask<boolean>(js)) return true; await post(wait(step)) } console.log(`never: ${js}`); return false }
const TICK = '(window.__run.run().tick % 1080)'

// The zoo: into the fourth month of its last year, each with a paint of its own.
await post({ do: 'js', js: `async () => {
  await new Promise((r) => { const f = () => (window.__run ? r() : setTimeout(f, 100)); f() })
  const run = window.__run, now = () => run.run()
  let days = 0
  while ((now().stage !== 'closing' || (now().move?.month ?? 0) < 3) && days++ < 20) { run.skip(1080 - (now().tick % 1080) + 80); if (now().sealed) run.enter({ kind: 'open' }) }
  const coats = ['rust', 'moss', 'sand', 'slate', 'ochre', 'ash', 'rust', 'slate', 'moss', 'ochre']
  now().park.pens.forEach((p, i) => { if (!p.coat) run.act({ type: 'paint', id: p.id, coat: coats[i % coats.length] }) })
}` })
// What the page's own frame showed, on the tape beside what was heard: the view, and where they are.
await post({ do: 'js', js: `() => {
  const seen = () => {
    const last = window.__tape.at(-1), run = window.__run
    if (last && run && !last.see) {
      let c = 0; while (c < 600 && (c % 30 === 29 || !run.screenAt(c) || !run.screenAt(c + 1))) c++; const a = run.screenAt(c), b = run.screenAt(c + 1), t = run.run().tick
      last.see = { tick: t % 1080, c, a: a && [a.x, a.y], b: b && [b.x, b.y], walkers: run.walkers().map((w) => [w.pen, w.is, +w.x.toFixed(2), +w.z.toFixed(2)]), aside: !!document.querySelector('.overlay.walks'), kept: run.keepsake() !== null }
    }
    requestAnimationFrame(seen)
  }
  requestAnimationFrame(seen)
}` })
console.log(await ask(`(() => { const r = window.__run.run(); return { day: r.park.day, month: r.move?.month, tick: r.tick % 1080, cash: Math.round(r.park.cashM), pens: r.park.pens.map((p) => p.name + ' ' + p.species + ' ' + (p.coat ?? '-')).join(', ') } })()`))
await post(wait(60))
for (let i = 0; i < 8; i++) await post({ do: 'js', js: `() => { document.querySelector('.run-post button')?.click() }` }, wait(20))
await post(wait(120), shot('zoo'))

// The card.
mark('card')
await post(wait(24), click('[data-do=lastDay]', 26), wait(36), shot('card'))
for (let i = 0; i < 5; i++) await post(click('.run-last button[data-action=who]:not(.on)', 13), wait(5))
await post(click('.run-last .row:nth-child(3) button[data-action=how]', 20), wait(8), click('.run-last .row:nth-child(6) button[data-action=how]', 12), wait(14))
await post(click('.run-last button[data-action=sky]:not(.on)', 20), wait(6), click('.run-last button[data-action=sky]:not(.on)', 10), wait(14))
const coaster = await ask<string>(`String(window.__run.run().park.coasters.find((c) => c.open !== undefined).id)`)
await post(click(`.run-last button[data-action=ride][data-id="${coaster}"]`, 18), wait(20), click('.run-last button[data-action=month][data-id="0"]', 22), wait(24), shot('card-full'))
await post(click('.run-last .go', 22), wait(75))
mark('card-ends')
// SMALL=1: another day than the card's: three on foot, no rocket, and a gondola goes last; SPEED: which speed it is looked at.
if (process.env.SMALL) await post({ do: 'js', js: `() => { const run = window.__run, p = run.run().park; return run.enter({ kind: 'lastDay', walk: p.pens.slice(0, 3).map((x) => ({ pen: x.id, float: false })), sky: [], ride: p.lines[0].id, face: p.pens[0].id, ahead: 0 }) }` })
console.log(await ask(`window.__run.run().lastDay`))

// The afternoon goes by; from twenty to five on every frame is the page's own.
await post({ do: 'js', js: `() => { const run = window.__run; run.skip(680 - (run.run().tick % 1080)) }` }, { do: 'move', x: 1180, y: 640 })
await until(`${TICK} >= 755`, 10, 900)
await post(shot('town-waits'))
mark('town-waits')
await until(`${TICK} >= 791`, 3, 600)
mark('sets-out')
// FOLLOW=1: he goes along with the last of them, by its name on the bar.
if (process.env.FOLLOW) await post(wait(30), click('.run-walk button.last', 20), { do: 'move', x: 1180, y: 640 })
if (process.env.SPEED) await post({ do: 'js', js: `() => { window.__run.speed(${process.env.SPEED}) }` })
// SHOTS=1: pictures along the way, for a sheet; a film needs none.
const looks = async (from: number, seconds: readonly number[], name: string): Promise<void> => { if (process.env.SHOTS) for (const s of seconds) { const n = from + s * 30 - tick; if (n > 0) await post(wait(n), shot(`${name}${String(s).padStart(3, '0')}`)) } }
await looks(tick, [2, 5, 10, 18, 26, 36, 46, 56, 66, 76, 86, 96], 'walk')
await until(`window.__run.walkers().some((w) => w.last && w.is === 'stands')`, 10, 4200)
mark('stands')
await looks(tick, [1, 4, 7, 9, 13, 16, 19, 25, 30, 35, 40, 45, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68], 'stands')
await until(`window.__run.keepsake() !== null`, 5, 3000)
mark('photograph')
await until(`!document.querySelector('.overlay.walks')`, 5, 900)
mark('panels')
await post(shot('panels'), wait(process.env.SHOTS ? 10 : 240))
if (process.env.SHOTS === 'evening') { await post({ do: 'close' }).catch(() => {}); process.exit(0) }
mark('night')

// The next morning he leaves, by the button.
await post({ do: 'js', js: `() => { const run = window.__run; run.skip(1080 - (run.run().tick % 1080) + 40) }` }, wait(90))
for (let i = 0; i < 3; i++) await post({ do: 'js', js: `() => { document.querySelector('.run-post button')?.click() }` }, wait(20))
mark('leaves')
await post(shot('morning'), click('[data-do=move]', 20), wait(40), shot('leave'), click('.run-leave .go', 22), wait(20))
await until(`!!document.querySelector('.mv .card')`, 10, 1500)
for (let i = 0; i < 6 && !(await ask<boolean>(`!!document.querySelector('.mv .photo')`)); i++) await post(click('.mv .go', 16), wait(30))
mark('last-card')
await post(wait(120), shot('last-card'), click('.mv .go', 22), wait(10))
await post({ do: 'js', js: `async () => { await new Promise((r) => { const f = () => (window.__areas ? r() : setTimeout(f, 100)); f() }) }` }, wait(20))
mark('island')
await post(wait(230), shot('island'))
// In to the hotel, and its photograph held up. Where it is on the page is found by asking with events of our own, which are not in the take.
// The view is brought there a little each tick and not by the wheel, which counts otherwise on another machine and at another scale.
await post({ do: 'js', js: `() => { document.querySelectorAll('.run-post button').forEach((b) => b.click()) }` }, { do: 'move', x: 760, y: 560, ticks: 20 })
mark('hotel')
const v0 = await ask<{ x: number; z: number; half: number }>(`(() => { const v = window.__areas.view(); return { x: v.x, z: v.z, half: v.half } })()`), v1 = { x: 156, z: 752, half: 40 }, STEPS = 75
for (let i = 1; i <= STEPS; i++) { const u = i / STEPS, e = u * u * (3 - 2 * u), at = (a: number, b: number): number => a + (b - a) * e; await post({ do: 'js', js: `() => { const a = window.__areas; a.look({ ...a.view(), x: ${at(v0.x, v1.x).toFixed(2)}, z: ${at(v0.z, v1.z).toFixed(2)}, half: ${(v0.half * (v1.half / v0.half) ** e).toFixed(2)} }) }` }, wait(1)) }
await post(wait(20), shot('island-near'))
const found = await ask<[number, number] | null>(`(() => {
  const c = document.querySelector('canvas'), up = () => document.querySelector('.isle-keepsake')?.hidden === false, fire = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, bubbles: true, button: 0, buttons: t === 'pointerdown' ? 1 : 0, pointerId: 1, isPrimary: true }))
  const hits = []
  for (let y = 60; y < 680; y += 26) for (let x = 60; x < 1220; x += 26) { fire('pointermove', x, y); fire('pointerdown', x, y); fire('pointerup', x, y); c.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true })); if (up()) { hits.push([x, y]); document.querySelector('.isle-keepsake').hidden = true } }
  return hits.length ? [hits.reduce((n, h) => n + h[0], 0) / hits.length, hits.reduce((n, h) => n + h[1], 0) / hits.length] : null
})()`)
console.log('the photograph is at', found)
if (found) await post({ do: 'click', x: Math.round(found[0]), y: Math.round(found[1]), ticks: 22 }, wait(150), shot('held-up'))
mark('island-seen')
await post({ do: 'close' }).catch(() => {})
process.exit(0)
