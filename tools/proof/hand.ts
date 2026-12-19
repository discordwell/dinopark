// Plays a page by hand from the shell: one headless Chromium held open, driven with real mouse
// and keyboard events sent one at a time over HTTP, a screenshot after each. For playing the game
// as a person would, from the picture alone.
//
//   node tools/proof/hand.ts <url> [outDir] [port]      (then, from another shell)
//   curl 'localhost:47811/?op=shot'                      saves outDir/NNN.jpg, prints its path
//   curl 'localhost:47811/?op=click&x=640&y=400'         ops: click rclick dbl move down up wheel drag key
//                                                         keydown keyup type wait shot reload close
//   curl 'localhost:47811/?op=rclick&x=640&y=400'        a right click at x,y (what a page's right button does)
//   curl 'localhost:47811/?op=wheel&dy=-300&x=640&y=400' the wheel: dy up and down, dx sideways (a trackpad's or a
//                                                         tilting wheel's horizontal scroll), at x,y when given, else
//                                                         where the pointer stands
//                                                         while the page holds the pointer (a first-person view)
//                                                         a click fires where the view points and moves nothing:
//                                                         x and y count only on a page with a free pointer
//   curl 'localhost:47811/?op=goto&u=?state=ops.json'    goto opens a URL relative to the first one
//   curl 'localhost:47811/?op=heard'                     the sounds started since the last call, one a line: its side
//                                                        (ahead, left, right, behind, at you), near or far and metres
//   curl 'localhost:47811/?op=turn&dx=200&dy=0'          turns a first-person look by that much mouse travel,
//                                                         as drags that stay on the page however long the turn
//   curl 'localhost:47811/?op=clock'                     `412.3 breach night 301.0`: the page's time in seconds
//                                                         (it runs on while paused), the act, and in the night and
//                                                         on its ending card the night's own time, seconds played
//                                                         with pauses left out (the card's count)
//   curl 'localhost:47811/?op=text'                      the words on screen
//   curl 'localhost:47811/?op=fps'                       frames the page drew in the last two seconds, per second
//   curl 'localhost:47811/?op=pause'                     pauses the night as letting the pointer go does (a headless
//                                                         browser holds no pointer, so Escape does nothing there);
//                                                         a click on the view goes on. For reading a picture without
//                                                         the game running (op=clock's night time stands still).
//   curl 'localhost:47811/?op=until&re=HOLD%20E&ms=20000' waits, keys held as they are, until words on
//                                                         screen match: a person's reaction to a prompt on
//                                                         a machine too slow to watch frame by frame
//   curl 'localhost:47811/?op=hold&k=Shift,w&ms=8000&stop=hiss|call|chitter'
//                                                         holds keys together, letting go early when a sound
//                                                         matching `stop` starts: walking on until you hear one
//                                                         (checked by node tools/proof/hand.check.ts)
//   curl 'localhost:47811/?op=played&name=night1'         writes outDir/played-night1.json: the night as the page's own state
//                                                         showed it since the page loaded, a row a few ticks (lane/pack,
//                                                         2026-12-19); node tools/pack-played.ts <that file> reads it
import { createServer } from 'node:http'
import { appendFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import type {} from '../../src/contract/hooks.ts'
import { playedScript } from '../pack-played.ts'
import { heardLine } from '../../src/game/sound/ears.ts'

const [url, outArg = '.audit/hand', portArg = '47811'] = process.argv.slice(2)
if (!url) throw new Error('usage: node tools/proof/hand.ts <url> [outDir] [port]')
const out = resolve(outArg)
mkdirSync(out, { recursive: true })
const log = (line: string) => appendFileSync(join(out, 'log.txt'), `${new Date().toISOString()} ${line}\n`)

// What a listener hears: the game pushes each sound it starts, by name, loudness and side, to
// window.__heard when the page has set it to an array (src/game/sound/sound.ts).
const listen = (): void => {
  ;(window as unknown as { __heard: unknown[] }).__heard = []
}

// HAND_CHANNEL=chromium runs the full browser in its new headless mode. On macOS the default headless
// shell refuses pointer lock, so the view never holds the mouse and the rifle never fires (two
// strangers played forty minutes that way on 2026-12-18); the full browser holds it.
const channel = process.env.HAND_CHANNEL || undefined
const browser = await chromium.launch({ channel, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(600_000)
await page.addInitScript(listen)
await page.addInitScript({ content: playedScript() })
page.on('pageerror', (error) => log(`PAGE ERROR ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error' || message.type() === 'warning') log(`console ${message.type()} ${message.text()}`)
})
await page.goto(url)
// A driver restarted on the same folder numbers its frames on from the last one.
let shots = readdirSync(out).filter((name) => /^\d{3}/.test(name)).length

const CENTRE = { x: 640, y: 400 }
// The longest drag that stays on the 1280x800 page from its middle.
const TURN_DRAG_PX = 320

async function run(op: string, q: URLSearchParams): Promise<string> {
  const n = (name: string) => Number(q.get(name) ?? 0)
  const m = page.mouse
  const k = page.keyboard
  switch (op) {
    case 'click':
      // A held pointer turns the view by every move, so a click that went to x,y first turned it by that
      // travel: a click at the centre straight after a turn swung the view back (night-local-5 to -7).
      if (await page.evaluate(() => document.pointerLockElement !== null)) {
        await m.down()
        await page.waitForTimeout(60)
        await m.up()
      } else await m.click(n('x'), n('y'), { delay: 60 })
      break
    case 'rclick': await m.click(n('x'), n('y'), { button: 'right', delay: 60 }); break
    case 'dbl': await m.dblclick(n('x'), n('y')); break
    case 'move':
      await m.move(n('x'), n('y'), { steps: Math.max(1, n('steps')) })
      break
    case 'turn': {
      // A move that leaves the page is lost past its edge (+1100 px turned about 45 degrees on the
      // fourth night), so a turn goes as drags from the page's middle that each stay on the page.
      // A drag looks only while the pointer is free, so each starts by letting the pointer go.
      const [dx, dy] = [n('dx'), n('dy')]
      const drags = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / TURN_DRAG_PX))
      for (let i = 0; i < drags; i++) {
        await page.evaluate(() => document.exitPointerLock())
        await m.move(CENTRE.x, CENTRE.y)
        await m.down()
        await m.move(CENTRE.x + dx / drags, CENTRE.y + dy / drags, { steps: Math.max(4, Math.round(Math.hypot(dx, dy) / drags / 25)) })
        await m.up()
      }
      return `ok ${drags} drag${drags > 1 ? 's' : ''}`
    }
    case 'clock':
      // The game's own clocks and act, nothing else of its state: a stranger counts time, not positions.
      // The page's time came first and stays first, so earlier accounts still read; the night's (its ticks,
      // which stand still while paused) follows it.
      return page.evaluate((tickSeconds) => {
        const dino = window.__dino
        if (!dino) return 'no clock'
        const { time, game } = dino.state()
        const night = game.act === 'breach' ? game.breach.tick * tickSeconds : game.act === 'ending' ? game.card.breachSeconds : null
        return `${time.toFixed(1)} ${game.act}${night === null ? '' : ` night ${night.toFixed(1)}`}`
      }, TICK_SECONDS)
    case 'down': await m.down(); break
    case 'up': await m.up(); break
    case 'wheel':
      if (q.has('x') || q.has('y')) await m.move(n('x'), n('y'))
      await m.wheel(n('dx'), n('dy'))
      break
    case 'drag':
      await m.move(n('x'), n('y'))
      await m.down()
      await m.move(n('x2'), n('y2'), { steps: 12 })
      await m.up()
      break
    case 'key': await k.press(q.get('k') ?? '', { delay: n('hold') || 80 }); break
    case 'keydown': await k.down(q.get('k') ?? ''); break
    case 'keyup': await k.up(q.get('k') ?? ''); break
    case 'type': await k.type(q.get('t') ?? ''); break
    case 'wait': await page.waitForTimeout(n('ms')); break
    case 'reload': await page.reload(); break
    case 'goto': await page.goto(new URL(q.get('u') ?? '', url).href); break
    case 'shot': {
      // JPEG: a software-drawn frame on a busy machine is slow enough without a PNG encode after it.
      const file = join(out, `${String(++shots).padStart(3, '0')}${q.get('name') ? `-${q.get('name')}` : ''}.jpg`)
      await page.screenshot({ path: file, type: 'jpeg', quality: 80 })
      return file
    }
    case 'heard': {
      // Sound fifteen (R177 (4)): each sound's side (ahead, left, right, behind, or at you) and near or far, as
      // src/game/sound/ears.ts says it: an agent player's ears.
      const heard = await page.evaluate(() => (window as unknown as { __heard: { t: number; key: string; pan: number; gain: number; ahead?: number; metres?: number; placed?: boolean }[] }).__heard.splice(0))
      return heard.map((h) => `${(h.t / 1000).toFixed(1)}s ${heardLine(h)}`).join('\n')
    }
    case 'text': return page.evaluate(() => document.body.innerText)
    case 'played': {
      const file = join(out, `played${q.get('name') ? `-${q.get('name')}` : ''}.json`)
      writeFileSync(file, await page.evaluate(() => JSON.stringify((window as unknown as { __played: unknown }).__played)))
      return file
    }
    case 'pause':
      // The page pauses on pointerlockchange when the canvas does not hold the pointer (src/game/app/hooks.ts).
      await page.evaluate(() => { document.exitPointerLock(); document.dispatchEvent(new Event('pointerlockchange')) })
      return 'ok'
    case 'fps':
      return String(
        await page.evaluate(
          () =>
            new Promise<number>((done) => {
              let frames = 0
              const start = performance.now()
              const tick = (): void => {
                frames++
                if (performance.now() - start < 2000) requestAnimationFrame(tick)
                else done(frames / ((performance.now() - start) / 1000))
              }
              requestAnimationFrame(tick)
            }),
        ),
      )
    case 'hold': {
      // Keys held down together for up to ms, let go early the moment a sound whose cue name matches
      // `stop` starts: a person walking on until they hear something. Without it a walk is one request
      // that runs on through a pack's hiss (two deaths on the seventh night that a person would have
      // turned from). Leaves window.__heard alone, so op=heard still lists everything.
      const keys = (q.get('k') ?? '').split(',').filter(Boolean)
      const stop = q.get('stop') ? new RegExp(q.get('stop') ?? '', 'i') : null
      const limit = n('ms') || 3000
      const heardSoFar = (): Promise<string[]> =>
        page.evaluate(() => (window as unknown as { __heard: { key: string }[] }).__heard.map(({ key }) => key))
      const before = (await heardSoFar()).length
      const start = Date.now()
      let stoppedBy: string | undefined
      for (const key of keys) await k.down(key)
      try {
        while (Date.now() - start < limit && !stoppedBy) {
          await page.waitForTimeout(100)
          if (stop) stoppedBy = (await heardSoFar()).slice(before).find((key) => stop.test(key))
        }
      } finally {
        for (const key of [...keys].reverse()) await k.up(key)
      }
      const held = ((Date.now() - start) / 1000).toFixed(1)
      return stoppedBy ? `stopped after ${held}s: ${stoppedBy}` : `held ${held}s`
    }
    case 'until': {
      const re = new RegExp(q.get('re') ?? '', 'i')
      const end = Date.now() + (n('ms') || 30_000)
      while (Date.now() < end) {
        const text = await page.evaluate(() => document.body.innerText)
        if (re.test(text)) return `matched after ${((Date.now() - end + (n('ms') || 30_000)) / 1000).toFixed(1)}s: ${text}`
        await page.waitForTimeout(150)
      }
      return 'timed out'
    }
    case 'close':
      setTimeout(() => void browser.close().finally(() => process.exit(0)), 50)
      return 'closing'
    default: throw new Error(`unknown op ${op}`)
  }
  return 'ok'
}

createServer(async (request, response) => {
  const q = new URL(request.url ?? '/', 'http://localhost').searchParams
  const op = q.get('op') ?? ''
  try {
    const result = await run(op, q)
    log(`${op} ${q.toString()}`)
    response.end(result + '\n')
  } catch (error) {
    response.writeHead(500).end(String(error) + '\n')
  }
}).listen(Number(portArg), '127.0.0.1', () => console.log(`hand on ${portArg}, shots in ${out}`))
