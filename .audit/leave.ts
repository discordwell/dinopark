// one of his is let go and fetched, on the page: node .audit/leave.ts URL DIR [PORT]   (served already; through tools/film/film.ts, drawn only where a picture is asked for)
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const [, , base = '', dir = 'shots/leave', port = '47993'] = process.argv
mkdirSync(dir, { recursive: true })
const film = spawn('node', ['tools/film/film.ts', 'play', `${base}?day=run&${process.env.ZOO ?? 'seed=5&played=careful&days=12&coasters=good&lines=good&cash=100'}&escape=none`, dir, port], { stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise<void>((ok, no) => { film.stdout.on('data', (d: Buffer) => { process.stdout.write(d); if (String(d).includes('film on')) ok() }); film.on('close', () => no(new Error('the film tool ended'))) })
type Cmd = Record<string, unknown>
const post = async (...list: Cmd[]): Promise<string> => { const said = await (await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify(list) })).text(); if (said.includes('ERROR')) { console.log(said); process.exit(1) } return said }
const ask = async <T,>(js: string): Promise<T> => JSON.parse(/^state: (.*)$/m.exec(await post({ do: 'state', js }))?.[1] ?? 'null') as T
const wait = (ticks: number): Cmd => ({ do: 'wait', ticks }), shot = (name: string): Cmd => ({ do: 'shot', name })
await post({ do: 'js', js: `async () => {
  await new Promise((r) => { const f = () => (window.__run ? r() : setTimeout(f, 100)); f() })
  const run = window.__run, now = () => run.run()
  run.skip(420 - (now().tick % 1080) + (now().tick % 1080 > 420 ? 1080 : 0))
  const p = now().park.pens.find((x) => x.name === 'Juniper') ?? now().park.pens[0]
  run.act({ type: 'rename', id: p.id, name: 'Juniper' })
  run.act({ type: 'paint', id: p.id, coat: 'moss' })
  run.act({ type: 'dress', id: p.id, look: { fence: 2, ground: 1, plants: 1, sign: 1 } })
  window.__pen = p.id
  document.querySelectorAll('.run-post button').forEach((b) => b.click())
}` }, wait(60))
const view = (step: number): Cmd => ({ do: 'js', js: `() => {
  const run = window.__run, park = run.run().park, cells = [...park.kind.keys()].filter((c) => park.kind[c] === 4), mean = (f) => cells.reduce((s, c) => s + f(c), 0) / cells.length * 24
  const own = [...park.owner.keys()].filter((c) => park.owner[c] === window.__pen), at = (f) => own.reduce((s, c) => s + f(c), 0) / own.length * 24
  run.look(at((c) => c % 30) - mean((c) => c % 30), at((c) => Math.floor(c / 30)) - mean((c) => Math.floor(c / 30)), ${step})
}` })
await post(view(3), wait(40), shot('stands'))
await post({ do: 'js', js: `() => { const run = window.__run; run.act({ type: 'sell', id: window.__pen, back: true, to: { kind: 'company', nth: 0 } }) }` }, wait(4))
for (const s of [1, 8, 14, 17, 20, 23, 26, 29, 32, 38]) { await post(wait(s === 1 ? 26 : 90), shot(`t${String(s).padStart(2, '0')}`)) }
console.log(await ask(`(() => { const r = window.__run.run(); return { gone: r.gone, grounds: r.park.grounds.map((g) => [g.id, g.name, g.empty?.to]) } })()`))
// Its place, and the card of it.
await post(view(3), wait(200))
await post({ do: 'click', x: 640, y: 330, ticks: 12 }, wait(20), shot('place'))
// Two mornings on: the word.
await post(wait(400), { do: 'js', js: `() => { document.querySelectorAll('.run-post button').forEach((b) => b.click()); const run = window.__run; run.skip(1080 * 2 - (run.run().tick % 1080) + 60) }` }, wait(60), { do: 'js', js: `() => { document.querySelectorAll('.run-post button').forEach((b) => b.click()) }` }, wait(260))
console.log(await ask(`({ said: document.querySelector('.dp-advisor')?.textContent, told: window.__run.run().gone })`))
await post(shot('word'))
await post({ do: 'close' }).catch(() => {})
process.exit(0)
