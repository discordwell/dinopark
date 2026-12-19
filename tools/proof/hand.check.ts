// Checks hand.ts against two small pages. Opens one headless Chromium at a time; run by hand after
// changing hand.ts.
//
// 1. `hold`, on a page that starts one sound, as the game does, 1.5 s in: a hold that should stop on that
//    sound lets go within a second of it, keys up; one that listens for another sound holds its full time.
// 2. `click` and `clock`, on a page that looks, fires and keeps a night's clock as the game does: a click
//    with the pointer held fires where a turn left the view and moves nothing (night-local-5 to -7: a
//    click at the centre after a turn swung the view back); a click on a page with a free pointer still
//    lands at x,y; and op=clock's night time stands still while paused, the page's time running on.
// 3. `rclick` and `wheel`, on a page that writes each right click and wheel it is given, with where: a right click
//    lands at x,y as the right button; a wheel at x,y scrolls there, sideways by dx and up or down by dy.
//
//   node tools/proof/hand.check.ts
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PORT = 47899
// The page writes the keys held down as its text, so the check can see they were let go.
const soundPage = `<script>
  const down = new Set(), show = () => { document.body.textContent = [...down].join(',') }
  addEventListener('keydown', (e) => { down.add(e.key); show() }); addEventListener('keyup', (e) => { down.delete(e.key); show() })
  setTimeout(() => window.__heard.push({ t: performance.now(), key: 'animal.hiss', pan: 0.6, gain: 0.5 }), 1500)
</script>`
// The night's look, fire and clock, as src/game/tech/input.ts (bindInput) and src/game/app/hooks.ts have them:
// a press on the view asks for the pointer; a held pointer looks by every move and fires on the button; a
// free one looks while dragged. Letting the pointer go pauses the night's ticks, a press anywhere goes on;
// the page's time runs regardless. Its text is the look and the shots, as `yaw Y shots a,b button pressed`.
const nightPage = `<canvas id="view" width="1280" height="800" style="position:fixed;left:0;top:0"></canvas>
<button id="button" style="position:fixed;left:20px;top:20px;width:80px;height:30px">B</button><div id="out" style="position:fixed;top:60px"></div>
<script>
  const view = document.getElementById('view'), out = document.getElementById('out')
  let yaw = 0, dragging = false, shots = [], button = '', time = 0, tick = 0, away = true, last = performance.now()
  const locked = () => document.pointerLockElement === view
  const show = () => { out.textContent = 'yaw ' + yaw + ' shots ' + shots.join(',') + ' button ' + button }
  view.addEventListener('mousedown', (e) => {
    if (locked()) { shots.push(yaw); show(); return }
    dragging = true
    Promise.resolve(view.requestPointerLock()).catch(() => {})
  })
  addEventListener('mouseup', () => { dragging = false })
  addEventListener('mousemove', (e) => { if (locked() || dragging) { yaw += e.movementX; show() } })
  document.addEventListener('pointerlockchange', () => { away = !locked() })
  addEventListener('pointerdown', () => { away = false })
  document.getElementById('button').addEventListener('click', () => { button = 'pressed'; show() })
  const frame = (now) => { time += (now - last) / 1000; if (!away) tick += ((now - last) / 1000) * 30; last = now; requestAnimationFrame(frame) }
  requestAnimationFrame(frame)
  window.__dino = { state: () => ({ time, game: { act: 'breach', breach: { tick } } }) }
  show()
</script>`

// Each right click and wheel the page is given, with where, as its text.
const pointerPage = `<div id="out"></div><script>
  const out = document.getElementById('out'), seen = []
  const show = () => { out.textContent = seen.join(' ') }
  addEventListener('contextmenu', (e) => { e.preventDefault(); seen.push('right@' + e.clientX + ',' + e.clientY + ':' + e.button); show() })
  addEventListener('wheel', (e) => { seen.push('wheel@' + e.clientX + ',' + e.clientY + ':' + e.deltaX + ',' + e.deltaY); show() }, { passive: true })
</script>`

const failures: string[] = []
const check = (ok: boolean, what: string): void => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}

/** Runs `body` against hand.ts holding `html` open, and closes it after. */
async function withHand(html: string, body: (op: (query: string) => Promise<string>) => Promise<void>): Promise<void> {
  const hand = spawn(process.execPath, [join(import.meta.dirname, 'hand.ts'), `data:text/html,${encodeURIComponent(html)}`, mkdtempSync(join(tmpdir(), 'hand-check-')), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] })
  const closed = new Promise<void>((done) => hand.on('exit', () => done()))
  await new Promise<void>((ready) => hand.stdout.on('data', (chunk: Buffer) => String(chunk).includes('hand on') && ready()))
  const op = async (query: string): Promise<string> => (await (await fetch(`http://127.0.0.1:${PORT}/?${query}`)).text()).trim()
  try {
    await body(op)
  } finally {
    await op('op=close').catch(() => '')
    await closed
  }
}

await withHand(soundPage, async (op) => {
  const stopped = await op('op=hold&k=Shift,w&ms=8000&stop=hiss|chitter')
  const seconds = Number(/after ([\d.]+)s/.exec(stopped)?.[1] ?? NaN)
  check(/^stopped after [\d.]+s: animal\.hiss$/.test(stopped), `a hold listening for a hiss stops on it: "${stopped}"`)
  check(seconds >= 1.4 && seconds < 2.5, `and lets go within a second of the hiss at 1.5 s (${seconds} s)`)
  const stillDown = await op('op=text')
  check(stillDown === '', `no key is still down after the stop (the page shows "${stillDown}")`)
  const keysDown = await op('op=hold&k=w&ms=1200&stop=roar')
  check(/^held 1\.[2-9]s$/.test(keysDown), `a hold listening for another sound holds its full time: "${keysDown}"`)
  check((await op('op=heard')).includes('animal.hiss'), 'op=heard still lists the hiss the hold stopped on')
})

await withHand(nightPage, async (op) => {
  const look = async (): Promise<string> => /yaw -?\d+ shots [\d,-]*/.exec(await op('op=text'))?.[0] ?? '(no text)'
  await op('op=click&x=640&y=400')
  await op('op=turn&dx=200&dy=0')
  check((await look()) === 'yaw 200 shots ', `a turn of 200 px turns the view by 200: "${await look()}"`)
  await op('op=click&x=640&y=400')
  check((await look()) === 'yaw 200 shots 200', `a click at the centre after it fires where the turn left the view and moves nothing: "${await look()}"`)

  await op('op=pause')
  const clock = async (): Promise<{ page: number; night: number; text: string }> => {
    const text = await op('op=clock')
    const [, page, night] = /^([\d.]+) breach night ([\d.]+)$/.exec(text) ?? []
    return { page: Number(page ?? NaN), night: Number(night ?? NaN), text }
  }
  const before = await clock()
  await op('op=wait&ms=1500')
  const paused = await clock()
  check(paused.page - before.page >= 1.4, `the page's time runs on while paused: "${before.text}" then "${paused.text}"`)
  check(paused.night === before.night, `the night's time stands still while paused: "${before.text}" then "${paused.text}"`)

  await op('op=click&x=60&y=35')
  check((await op('op=text')).includes('button pressed'), 'a click on a page with a free pointer lands at x,y (the button there is pressed)')
  await op('op=wait&ms=1000')
  const going = await clock()
  check(going.night - paused.night >= 0.8, `the night's time runs again once a press ends the pause: "${paused.text}" then "${going.text}"`)
})
await withHand(pointerPage, async (op) => {
  await op('op=rclick&x=300&y=200')
  check((await op('op=text')) === 'right@300,200:2', `a right click lands at x,y with the right button: "${await op('op=text')}"`)
  await op('op=wheel&dx=120&x=500&y=300')
  await op('op=wait&ms=200')
  await op('op=wheel&dy=-100')
  await op('op=wait&ms=200')
  const wheels = await op('op=text')
  check(wheels === 'right@300,200:2 wheel@500,300:120,0 wheel@500,300:0,-100', `a wheel at x,y scrolls sideways by dx there, and one without x,y where the pointer stands: "${wheels}"`)
})
process.exit(failures.length ? 1 : 0)
