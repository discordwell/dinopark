// Plays a page by hand from the shell: one headless Chromium held open, driven with real mouse
// and keyboard events sent one at a time over HTTP, a screenshot after each. For playing the game
// as a person would, from the picture alone.
//
//   node tools/proof/hand.ts <url> [outDir] [port]      (then, from another shell)
//   curl 'localhost:47811/?op=shot'                      saves outDir/NNN.jpg, prints its path
//   curl 'localhost:47811/?op=click&x=640&y=400'         ops: click dbl move down up wheel drag key
//                                                         keydown keyup type wait shot reload close
//   curl 'localhost:47811/?op=goto&u=?state=ops.json'    goto opens a URL relative to the first one
import { createServer } from 'node:http'
import { appendFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'

const [url, outArg = '.audit/hand', portArg = '47811'] = process.argv.slice(2)
if (!url) throw new Error('usage: node tools/proof/hand.ts <url> [outDir] [port]')
const out = resolve(outArg)
mkdirSync(out, { recursive: true })
const log = (line: string) => appendFileSync(join(out, 'log.txt'), `${new Date().toISOString()} ${line}\n`)

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(600_000)
page.on('pageerror', (error) => log(`PAGE ERROR ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error' || message.type() === 'warning') log(`console ${message.type()} ${message.text()}`)
})
await page.goto(url)
let shots = 0

async function run(op: string, q: URLSearchParams): Promise<string> {
  const n = (name: string) => Number(q.get(name) ?? 0)
  const m = page.mouse
  const k = page.keyboard
  switch (op) {
    case 'click': await m.click(n('x'), n('y'), { delay: 60 }); break
    case 'dbl': await m.dblclick(n('x'), n('y')); break
    case 'move': await m.move(n('x'), n('y'), { steps: Math.max(1, n('steps')) }); break
    case 'down': await m.down(); break
    case 'up': await m.up(); break
    case 'wheel': await m.wheel(n('dx'), n('dy')); break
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
    case 'close':
      setTimeout(async () => {
        await browser.close()
        process.exit(0)
      }, 50)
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
