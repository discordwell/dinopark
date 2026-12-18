// Checks hand.ts's `hold` op against a page that starts one sound, as the game does, 1.5 s in:
// a hold that should stop on that sound lets go within a second of it, keys up; one that listens for
// another sound holds its full time. Opens one headless Chromium; run by hand after changing hand.ts.
//
//   node tools/proof/hand.check.ts
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PORT = 47899
// The page writes the keys held down as its text, so the check can see they were let go.
const page = `<script>
  const down = new Set(), show = () => { document.body.textContent = [...down].join(',') }
  addEventListener('keydown', (e) => { down.add(e.key); show() }); addEventListener('keyup', (e) => { down.delete(e.key); show() })
  setTimeout(() => window.__heard.push({ t: performance.now(), key: 'animal.hiss', pan: 0.6, gain: 0.5 }), 1500)
</script>`
const hand = spawn(process.execPath, [join(import.meta.dirname, 'hand.ts'), `data:text/html,${encodeURIComponent(page)}`, mkdtempSync(join(tmpdir(), 'hand-check-')), String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise<void>((ready) => hand.stdout.on('data', (chunk: Buffer) => String(chunk).includes('hand on') && ready()))
const op = async (query: string): Promise<string> => (await (await fetch(`http://127.0.0.1:${PORT}/?${query}`)).text()).trim()

const failures: string[] = []
const check = (ok: boolean, what: string): void => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures.push(what)
}
try {
  const stopped = await op('op=hold&k=Shift,w&ms=8000&stop=hiss|chitter')
  const seconds = Number(/after ([\d.]+)s/.exec(stopped)?.[1] ?? NaN)
  check(/^stopped after [\d.]+s: animal\.hiss$/.test(stopped), `a hold listening for a hiss stops on it: "${stopped}"`)
  check(seconds >= 1.4 && seconds < 2.5, `and lets go within a second of the hiss at 1.5 s (${seconds} s)`)
  const stillDown = await op('op=text')
  check(stillDown === '', `no key is still down after the stop (the page shows "${stillDown}")`)
  const keysDown = await op('op=hold&k=w&ms=1200&stop=roar')
  check(/^held 1\.[2-9]s$/.test(keysDown), `a hold listening for another sound holds its full time: "${keysDown}"`)
  check((await op('op=heard')).includes('animal.hiss'), 'op=heard still lists the hiss the hold stopped on')
} finally {
  await op('op=close').catch(() => '')
}
process.exit(failures.length ? 1 : 0)
