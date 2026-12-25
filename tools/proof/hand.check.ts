// Checks hand.ts against small pages, and with --game against the real game. Opens one headless Chromium at a time;
// run by hand after changing hand.ts. On macOS run it with HAND_CHANNEL=chromium: the checks that fire need the view
// to hold the pointer.
//
// 1. `hold`, on a page that starts one sound, as the game does, 1.5 s in: a hold that should stop on that
//    sound lets go within a second of it, keys up; one that listens for another sound holds its full time.
// 2. `click` and `clock`, on a page that looks, fires and keeps a night's clock as the game does: a click
//    with the pointer held fires where a turn left the view and moves nothing (night-local-5 to -7: a
//    click at the centre after a turn swung the view back); a click on a page with a free pointer still
//    lands at x,y; and op=clock's night time stands still while paused, the page's time running on.
// 3. `rclick` and `wheel`, on a page that writes each right click and wheel it is given, with where: a right click
//    lands at x,y as the right button; a wheel at x,y scrolls there, sideways by dx and up or down by dy.
// 4. Step mode (--step), on a page with the game's fixed-step loop that writes the tick each input first reached it
//    and starts sounds at known ticks on every side: op=step runs exactly the ticks asked (ms rounds to ticks) and
//    returns a screenshot, the night's clock and each sound with its time into the step, side and nearness; keys,
//    a turn and a click given in a step are first read by the tick 0.25 s in (tick 8), the step before's keys held until
//    then, and a step shorter than that leaves its inputs to the next; --reaction-ms=0 makes it tick 1; the clock
//    stands still for 30 s of wall time with no step; twenty steps played twice, the second time with every core busy,
//    end on the same clock, place and facing; and op=pause, op=hold and op=turn say step mode has no use for them. A held
//    sound and its end are heard by side and nearness like any other; one on a day screen by its stereo side alone. A
//    step's Escape lets the view's pointer go, as a person's browser does. And on a page that is still being made after its
//    load event (its part imported late, as the game's night is), a click sent the moment hand.ts is up lands on it. A click
//    keeps the button down for four ticks of the game, the page drawing them, and says so.
// 5. With --game: the game built (vite build; --no-build serves dist/ as it is) and served by vite preview, at
//    ?park=exposed&attack=door in step mode: each of twenty steps moves the night's clock by its ticks, returns a
//    screenshot that exists and lists what was heard, each sound by side and near or far or at you; the clock stands still
//    for 30 s of wall time; and the twenty steps played again with every core busy end on the same clock, place and facing.
//
//   HAND_CHANNEL=chromium node tools/proof/hand.check.ts [--game [--no-build]]
// HAND_CHECK_PORT (47899) is hand.ts's port, HAND_CHECK_PREVIEW_PORT (47898) the game's with --game, HAND_CHECK_PAGE_PORT
// (47897) the late page's.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync } from 'node:fs'
import { createServer } from 'node:http'
import { availableParallelism, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const PORT = Number(process.env.HAND_CHECK_PORT ?? 47899)
// 2026-12-20, the tool's choice: the port beside hand.ts's.
const PREVIEW_PORT = Number(process.env.HAND_CHECK_PREVIEW_PORT ?? 47898)
// 2026-12-20, the tool's choice: the next port down, and the late page's part answered 2 s late.
const PAGE_PORT = Number(process.env.HAND_CHECK_PAGE_PORT ?? 47897)
const LATE_MS = 2000
const page = (html: string): string => `data:text/html,${encodeURIComponent(html)}`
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

// The game's loop (src/game/tech/loop.ts) and input (src/game/tech/input.ts) in small: frames advance a fixed 30 Hz tick,
// a key, the look and the button are read by ticks. Its text logs the tick each first reached it: `KeyW@8` down,
// `-KeyW@38` let go, `turn200@8`, `fire@8`. Sounds start at known ticks, pushed as src/game/sound/sound.ts pushes them;
// W walks +z and D +x a tenth of a metre a tick, for op=player.
const stepPage = `<canvas id="view" width="1280" height="800" style="position:fixed;left:0;top:0;background:#123"></canvas>
<div id="out" style="position:fixed;top:10px;left:10px;color:#fff"></div>
<script>
  const view = document.getElementById('view'), out = document.getElementById('out'), STEP = 1 / 30
  let last, due = 0, time = 0, tick = 0, x = 0, z = 0, yaw = 0, look = 0, fire = false, dragging = false
  const keys = new Set(), seen = new Set(), log = []
  const locked = () => document.pointerLockElement === view
  addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code))
  view.addEventListener('mousedown', () => { if (locked()) fire = true; else { dragging = true; Promise.resolve(view.requestPointerLock()).catch(() => {}) } })
  addEventListener('mouseup', () => { dragging = false })
  addEventListener('mousemove', (e) => { if (locked() || dragging) look += e.movementX })
  const SOUNDS = {
    3: { key: 's.ahead', pan: 0, ahead: 1, metres: 4, placed: true, gain: 0.9 },
    4: { key: 's.right', pan: 0.9, ahead: 0.1, metres: 30, placed: true, gain: 0.3 },
    5: { key: 's.behind', pan: -0.1, ahead: -0.95, metres: 6, placed: true, gain: 0.8 },
    6: { key: 's.left', pan: -0.8, ahead: 0.3, metres: 40, placed: true, gain: 0.2 },
    7: { key: 's.mine', pan: 0, ahead: 1, metres: 0, placed: false, gain: 0.3 },
    9: { key: 's.held', pan: 0.6, ahead: -0.8, metres: 12, placed: true, gain: 0.2 },
    10: { key: 's.held:stop', pan: 0.6, ahead: -0.8, metres: 12, placed: true, gain: 0.2 },
    11: { key: 's.day', pan: 0.1, gain: 0.5 },
  }
  const doTick = () => {
    tick++
    for (const k of keys) if (!seen.has(k)) { seen.add(k); log.push(k + '@' + tick) }
    for (const k of [...seen]) if (!keys.has(k)) { seen.delete(k); log.push('-' + k + '@' + tick) }
    if (look) { log.push('turn' + look + '@' + tick); yaw += look; look = 0 }
    if (fire) { log.push('fire@' + tick); fire = false }
    if (keys.has('KeyW')) z += 0.1
    if (keys.has('KeyD')) x += 0.1
    if (SOUNDS[tick]) window.__heard.push({ t: performance.now(), ...SOUNDS[tick] })
  }
  const frame = (now) => {
    const dt = last === undefined ? 0 : Math.min((now - last) / 1000, 0.25)
    last = now; time += dt; due += dt
    const steps = Math.floor(due / STEP + 1e-9)
    due = Math.max(0, due - steps * STEP)
    for (let i = 0; i < steps; i++) doTick()
    out.textContent = log.join(' ')
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  window.__dino = { ready: true, state: () => ({ time, game: { act: 'breach', breach: { tick, player: { at: { x, z }, yaw } } } }) }
</script>`

// Twenty steps, played twice to show the machine's load changes nothing: walks, runs, turns longer than one drag,
// clicks, and steps shorter than the reaction.
const TWENTY = [
  'ticks=10&k=w', 'ticks=5&k=w&dx=150', 'ticks=12&k=w,Shift', 'ticks=3&k=d', 'ticks=7&dx=-260', 'ticks=20&k=w', 'ticks=4&k=a&dy=40',
  'ticks=9&k=w,d', 'ticks=15&click=1', 'ticks=6&k=s', 'ticks=11&k=w&dx=400', 'ticks=2', 'ticks=8&k=w,Shift', 'ticks=13&dx=-90',
  'ticks=5&k=d', 'ticks=10&k=w', 'ticks=3&click=1', 'ticks=14&k=w&dx=200', 'ticks=6&k=a', 'ticks=9',
]

const failures: string[] = []
const check = (ok: boolean, what: string): void => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}

type Op = (query: string) => Promise<string>

/** Runs `body` against hand.ts holding `url` open with `flags`, and closes it after. */
async function withHand(url: string, flags: readonly string[], body: (op: Op) => Promise<void>): Promise<void> {
  const hand = spawn(process.execPath, [join(import.meta.dirname, 'hand.ts'), url, mkdtempSync(join(tmpdir(), 'hand-check-')), String(PORT), ...flags], {
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, HAND_CHECK: '1' },
  })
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

/** Runs `body` with every core kept busy by a spinning process. */
async function busy<T>(body: () => Promise<T>): Promise<T> {
  const spinners = Array.from({ length: availableParallelism() }, () => spawn(process.execPath, ['-e', 'for (;;) {}'], { stdio: 'ignore' }))
  try {
    return await body()
  } finally {
    for (const spinner of spinners) spinner.kill('SIGKILL')
  }
}

interface Twenty {
  /** The clock, place and facing after the last step. */
  readonly end: string
  readonly replies: readonly string[]
  /** The ticks the night moved in each step. */
  readonly moved: readonly number[]
  /** Wall time the twenty steps took, to show what the load did to it. */
  readonly seconds: number
}

/** The twenty steps from where the page stands. */
async function playTwenty(op: Op): Promise<Twenty> {
  const tick = async (): Promise<number> => Number(/ tick (\d+)$/.exec(await op('op=player'))?.[1] ?? NaN)
  const replies: string[] = []
  const moved: number[] = []
  const began = performance.now()
  for (const step of TWENTY) {
    const before = await tick()
    replies.push(await op(`op=step&${step}`))
    moved.push((await tick()) - before)
  }
  const seconds = (performance.now() - began) / 1000
  return { end: `${await op('op=clock')} | ${await op('op=player')}`, replies, moved, seconds }
}
const twice = (calm: Twenty, loaded: Twenty): string => `"${calm.end}" in ${calm.seconds.toFixed(1)} s and "${loaded.end}" in ${loaded.seconds.toFixed(1)} s`
const TWENTY_TICKS = TWENTY.map((step) => Number(/ticks=(\d+)/.exec(step)?.[1]))

/** Reads op=clock twice, 30 s of wall time apart, with no step between. */
async function stillClock(op: Op, where: string): Promise<void> {
  const before = await op('op=clock')
  await new Promise((done) => setTimeout(done, 30_000))
  const after = await op('op=clock')
  check(before === after && /night/.test(before), `${where}: the clock stands still for 30 s of wall time with no step: "${before}" then "${after}"`)
}

await withHand(page(soundPage), [], async (op) => {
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

await withHand(page(nightPage), [], async (op) => {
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
await withHand(page(pointerPage), [], async (op) => {
  await op('op=rclick&x=300&y=200')
  check((await op('op=text')) === 'right@300,200:2', `a right click lands at x,y with the right button: "${await op('op=text')}"`)
  await op('op=wheel&dx=120&x=500&y=300')
  await op('op=wait&ms=200')
  await op('op=wheel&dy=-100')
  await op('op=wait&ms=200')
  const wheels = await op('op=text')
  check(wheels === 'right@300,200:2 wheel@500,300:120,0 wheel@500,300:0,-100', `a wheel at x,y scrolls sideways by dx there, and one without x,y where the pointer stands: "${wheels}"`)
})

await withHand(page(stepPage), ['--step'], async (op) => {
  const [unit = '', shot = '', clock = '', ...heard] = (await op('op=step&ticks=30&k=w&dx=200&click=1')).split('\n')
  check(/^30 ticks = 1\.000 s \(a tick is 1\/30 s\); its inputs land 0\.250 s in, read from tick 8$/.test(unit), `op=step runs the ticks asked and says the unit: "${unit}"`)
  check(shot.endsWith('.jpg') && existsSync(shot), `and returns a screenshot that exists: "${shot}"`)
  check(clock === '1.0 breach night 1.0', `and the night's clock, a second on: "${clock}"`)
  const sides = ['+0.10s s.ahead loud 0.900 ahead near', '+0.13s s.right loud 0.300 right far', '+0.17s s.behind loud 0.800 behind near', '+0.20s s.left loud 0.200 left far', '+0.23s s.mine loud 0.300 at you', '+0.30s s.held loud 0.200 behind far', '+0.33s s.held:stop loud 0.200 behind far', '+0.37s s.day loud 0.500 middle']
  check(heard.join(' | ') === sides.join(' | '), `and each sound with its time into the step, side and nearness: "${heard.join(' | ')}"`)
  check((await op('op=text')) === 'KeyW@8 turn200@8 fire@8', `a step's key, turn and click are first read by tick 8, 0.25 s in: "${await op('op=text')}"`)
  await op('op=step&ticks=30&k=d')
  check((await op('op=text')).endsWith(' KeyD@38 -KeyW@38'), `the next step's key replaces W at its tick 8, W held until then: "${await op('op=text')}"`)
  await op('op=step&ticks=3&k=a')
  await op('op=step&ticks=10')
  check((await op('op=text')).endsWith(' KeyA@68 -KeyD@68 -KeyA@71'), `a 3-tick step's key lands in the step after it, 8 ticks from its own start, and that step's empty keys at its own tick 8: "${await op('op=text')}"`)
  check((await op('op=step&ms=500')).startsWith('15 ticks = 0.500 s'), 'ms=500 runs 15 ticks')
  check(/^step mode has no use for op=pause/.test(await op('op=pause')), `op=pause says step mode has no use for it: "${await op('op=pause')}"`)
  check(/^step mode has no use for op=hold/.test(await op('op=hold&k=w&ms=500')), 'op=hold says step mode has no use for it')
  check(/goes with op=step/.test(await op('op=turn&dx=100')), 'op=turn says a turn goes with op=step')
  check(/a night is being played/.test(await op('op=key&k=w')), 'op=key while the view holds the pointer says the night takes its keys in op=step')
  check(/k=Escape/.test(await op('op=pause')), `op=pause names a step's Escape for the pause a person gets: "${await op('op=pause')}"`)
  await op('op=step&ticks=10&k=Escape')
  const freed = await op('op=key&k=x')
  check(freed === 'ok' && (await op('op=text')).includes(' Escape@'), `a step's Escape reaches the page and lets the view's pointer go, so op=key works again: "${freed}"`)
  await stillClock(op, 'the step page')
})
await withHand(page(stepPage), ['--step', '--reaction-ms=0'], async (op) => {
  await op('op=step&ticks=5&k=w')
  check((await op('op=text')) === 'KeyW@1', `--reaction-ms=0 lands a step's key on its first tick: "${await op('op=text')}"`)
})
const twentyOnTheStepPage = async (): Promise<Twenty> => {
  let played: Twenty | null = null
  await withHand(page(stepPage), ['--step'], async (op) => {
    played = await playTwenty(op)
  })
  return played!
}
const calm = await twentyOnTheStepPage()
check(calm.moved.join() === TWENTY_TICKS.join(), `the step page: each of twenty steps moves the night by its ticks: ${calm.moved.join(' ')}`)
const loaded = await busy(twentyOnTheStepPage)
check(calm.end === loaded.end && !calm.end.includes('no player'), `the step page: twenty steps end the same with every core busy: ${twice(calm, loaded)}`)

// A panel written anew at every frame, as the money card was: a click that goes down and up between two frames is heard by it, and a person's is not.
const anewPage = `<style>body{margin:0}button{width:300px;height:200px}</style><div id="panel"></div><div id="out">nothing</div><script>
let n = 0, clicks = 0, held = 0, down = 0
const panel = document.getElementById('panel'), out = document.getElementById('out')
panel.addEventListener('click', () => clicks++)
addEventListener('mousedown', () => { down = n }); addEventListener('mouseup', () => { held = n - down })
const frame = () => { n++; panel.innerHTML = '<button>' + n + '</button>'; out.textContent = 'clicks ' + clicks + ' held ' + held; requestAnimationFrame(frame) }
requestAnimationFrame(frame)
</script>`
await withHand(page(anewPage), ['--step'], async (op) => {
  await op('op=step&ticks=3')
  const said = await op('op=click&x=100&y=100')
  check(/^ok, the button was down for 4 ticks: the game went on by 4 \(0\.133 s\)$/.test(said), `step mode: a click lasts as long as a person's, and says what the game's time went on by: "${said}"`)
  const text = await op('op=text')
  check(/clicks 0 held 4/.test(text), `and the page draws its frames meanwhile, so a panel written anew at each of them loses it, as it would a person's: "${text.replace(/\s+/g, ' ')}"`)
})

// A page still being made after its load event, as the game's night is (src/game/main.ts imports it after the page has
// loaded): its part comes LATE_MS late and only then takes clicks. A click sent the moment hand.ts is up lands on it.
const latePage = createServer((request, response) => {
  if (request.url === '/late.js') {
    setTimeout(() => {
      response.writeHead(200, { 'content-type': 'text/javascript' })
      response.end("const out = document.getElementById('out'); out.textContent = 'ready'; addEventListener('mousedown', () => { out.textContent = 'clicked' })")
    }, LATE_MS)
    return
  }
  response.writeHead(200, { 'content-type': 'text/html' })
  response.end(`<div id="out">loading</div><script type="module">await import('./late.js')</script>`)
})
await new Promise<void>((done) => latePage.listen(PAGE_PORT, '127.0.0.1', done))
try {
  await withHand(`http://127.0.0.1:${PAGE_PORT}/`, ['--step'], async (op) => {
    await op('op=click&x=640&y=400')
    const text = await op('op=text')
    check(text === 'clicked', `step mode: a click sent the moment hand.ts is up lands on a page whose part came ${LATE_MS} ms after its load: "${text}"`)
  })
} finally {
  latePage.close()
}

if (process.argv.includes('--game')) {
  const { build, preview } = await import('vite')
  const root = resolve(import.meta.dirname, '../..')
  if (!process.argv.includes('--no-build')) await build({ root, logLevel: 'warn' })
  const server = await preview({ root, logLevel: 'warn', preview: { port: PREVIEW_PORT, strictPort: true, host: '127.0.0.1' } })
  const game = `http://127.0.0.1:${PREVIEW_PORT}/?park=exposed&attack=door`
  /** The night at the door, its view clicked so the night goes on, then the twenty steps. */
  const playDoor = async (op: Op, still: boolean): Promise<Twenty> => {
    for (let tries = 0; !/breach night/.test(await op('op=clock')); tries++) {
      if (tries > 240) throw new Error(`the game never opened its night: "${await op('op=clock')}"`)
      await new Promise((done) => setTimeout(done, 500))
    }
    await op('op=click&x=640&y=400')
    if (still) await stillClock(op, 'the game')
    return playTwenty(op)
  }
  const twentyAtTheDoor = async (still: boolean): Promise<Twenty> => {
    let played: Twenty | null = null
    await withHand(game, ['--step'], async (op) => {
      played = await playDoor(op, still)
    })
    return played!
  }
  try {
    const first = await twentyAtTheDoor(true)
    check(first.moved.join() === TWENTY_TICKS.join(), `the game: each of twenty steps moves the night by its ticks: ${first.moved.join(' ')}`)
    const shots = first.replies.map((reply) => reply.split('\n')[1] ?? '')
    check(shots.every((shot) => shot.endsWith('.jpg') && existsSync(shot)), `the game: each step returns a screenshot that exists (the last "${shots.at(-1)}")`)
    const heard = first.replies.flatMap((reply) => reply.split('\n').slice(3)).filter((line) => line !== 'heard nothing')
    // In the night every sound has a side and is near or far, or is at you; a held one's end too.
    const sided = /^\+\d+\.\d\ds \S+ loud \d+\.\d{3} (at you|(ahead|left|right|behind) (near|far))$/
    const unsided = heard.filter((line) => !sided.test(line))
    check(heard.length > 0 && unsided.length === 0, `the game: what was heard, each by side and near or far, or at you (${heard.length} sounds; "${heard.slice(0, 3).join('", "')}"${unsided.length > 0 ? `; not: "${unsided.slice(0, 3).join('", "')}"` : ''})`)
    const again = await busy(() => twentyAtTheDoor(false))
    check(first.end === again.end && !first.end.includes('no player'), `the game: twenty steps end the same with every core busy: ${twice(first, again)}`)
  } finally {
    await server.close()
  }
}
process.exit(failures.length ? 1 : 0)
