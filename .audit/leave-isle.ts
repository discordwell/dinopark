// one that came over with him is sold on the island, and the word that comes later; and the zoo's word: node .audit/leave-isle.ts URL DIR isle|word [PORT]
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const [, , base = '', dir = 'shots/leave', what = 'isle', port = '47994'] = process.argv
mkdirSync(dir, { recursive: true })
const url = what === 'isle' ? `${base}?areas=1&seed=5&days=3&cash=300` : `${base}?day=run&seed=5&played=careful&days=9&coasters=good&lines=good&cash=100&escape=none`
const film = spawn('node', ['tools/film/film.ts', 'play', url, dir, port], { stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise<void>((ok, no) => { film.stdout.on('data', (d: Buffer) => { process.stdout.write(d); if (String(d).includes('film on')) ok() }); film.on('close', () => no(new Error('the film tool ended'))) })
type Cmd = Record<string, unknown>
const post = async (...list: Cmd[]): Promise<string> => { const said = await (await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify(list) })).text(); if (said.includes('ERROR')) { console.log(said); process.exit(1) } return said }
const ask = async <T,>(js: string): Promise<T> => JSON.parse(/^state: (.*)$/m.exec(await post({ do: 'state', js }))?.[1] ?? 'null') as T
const wait = (ticks: number): Cmd => ({ do: 'wait', ticks }), shot = (name: string): Cmd => ({ do: 'shot', name }), js = (text: string): Cmd => ({ do: 'js', js: text })
const letters = js(`() => { document.querySelectorAll('.run-post button').forEach((b) => b.click()) }`)
if (what === 'isle') {
  await post(js(`async () => { await new Promise((r) => { const f = () => (window.__areas ? r() : setTimeout(f, 100)); f() }) }`), wait(60), letters, wait(30))
  console.log(await ask(`window.__areas.isle().areas.map((a) => [a.id, a.site.pens.map((p) => [p.id, p.name, p.species, p.zoo, p.named].join(' '))])`))
  await post(js(`() => {
    const a = window.__areas, land = a.isle().areas.find((x) => x.id === 'landing'), p = land.site.pens.find((x) => x.zoo) ?? land.site.pens[0]
    window.__pen = p.id; window.__name = p.name
    a.act({ do: 'site', area: 'landing', action: { type: 'paint', id: p.id, coat: 'moss' } })
    a.enter('landing')
    const x = (p.corner % 30) * 24 + 48 + 18, z = Math.floor(p.corner / 30) * 24 + 60 + 555
    a.look({ ...a.view(), x, z, half: 62 })
  }`), wait(40), shot('stands'), js(`() => window.__areas.act({ do: 'site', area: 'landing', action: { type: 'sell', id: window.__pen, back: true, to: { kind: 'park', nth: 0 } } })`), wait(4))
  for (const s of [3, 10, 16, 22, 28, 34]) await post(wait(s === 3 ? 90 : 190), shot(`t${s}`))
  console.log(await ask(`(() => { const i = window.__areas.isle(); return { day: i.day, given: i.given, empty: i.areas[0].site.grounds.filter((g) => g.empty).map((g) => [g.id, g.name, g.empty.to]) } })()`))
  for (let d = 0; d < 4 && !(await ask<boolean>(`(document.body.innerText.includes('writes') || document.body.innerText.includes('A picture of')) && document.body.innerText.includes(window.__name)`)); d++) await post(js(`() => { const a = window.__areas, t = a.run().tick; a.skip(1080 - (t % 1080) + 30) }`), wait(40), letters, wait(120), letters, wait(60))
  await post(shot('word'))
} else {
  await post(js(`async () => { await new Promise((r) => { const f = () => (window.__run ? r() : setTimeout(f, 100)); f() })
    const run = window.__run; run.skip(400); const p = run.run().park.pens.find((x) => x.name === 'Juniper') ?? run.run().park.pens[0]
    run.act({ type: 'rename', id: p.id, name: 'Juniper' }); run.act({ type: 'sell', id: p.id, back: true, to: { kind: 'company', nth: 0 } }) }`), wait(60))
  for (let d = 0; d < 5 && !(await ask<boolean>(`document.body.innerText.includes('never apart')`)); d++) { await post(js(`() => { const run = window.__run; if (run.run().sealed) run.enter({ kind: 'open' }); run.skip(1080 - (run.run().tick % 1080) + 40) }`)); for (let k = 0; k < 8 && !(await ask<boolean>(`document.body.innerText.includes('never apart')`)); k++) await post(letters, wait(70)) }
  console.log(await ask(`({ gone: window.__run.run().gone, day: window.__run.run().park.day })`))
  await post(shot('word'))
}
await post({ do: 'close' }).catch(() => {})
process.exit(0)
