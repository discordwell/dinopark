import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { filename, studies, models } from './views.ts'

const [pass, ...filter] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final' && pass !== 'test') throw Error('Use first, final or test, then optional filters')
const dir = pass === 'test' ? '/tmp/answers' : 'docs/art/looks/brochure/answers/' + pass
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5469, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  await page.goto(server.resolvedUrls!.local[0] + 'look-answers.html?shoot')
  await page.waitForFunction(() => 'answersStrip' in window, null, { timeout: 90000 })
  async function save(name: string, data: string) {
    await writeFile(dir + '/' + name + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
    console.log(name)
  }
  for (const [i, study] of studies.entries()) {
    for (const d of [10, 30]) {
      const name = filename(study, d)
      if (filter.length && !filter.some(test => name.includes(test))) continue
      await save(name, await page.evaluate(([i, d]) => window.answersStrip(i, d), [i, d] as const))
      if (study.beast === 'diplodocus' && !study.rear && d === 10)
        await save(name + '-wide', await page.evaluate(i => window.answersStrip(i, 10, true), i))
    }
  }
  if (!filter.length || filter.includes('coats')) {
    for (const model of models) await save('coats-' + model, await page.evaluate(b => window.answersCoats(b), model))
  }
  if (!filter.length || filter.includes('letters'))
    await save('letters', await page.evaluate(() => window.answersLetters()))
} finally {
  await browser.close()
  await server.close()
}
