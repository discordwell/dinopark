// Pictures of the gondola's pieces (look-gondola.html), several from one build: node tools/look/gondola-sheet.ts <outDir> 'hand=b&view=line' 'hand=b&view=station' ...
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const [out = 'shots', ...views] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const port = 5900 + Math.floor(process.pid % 90)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(180_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') console.log(`console ${m.text()}`) })
  for (const v of views) {
    await page.goto(`http://127.0.0.1:${port}/look-gondola.html?${v}`)
    await page.waitForSelector('body[data-ready]')
    const file = `${out}/${v.replace(/[^a-z0-9.-]+/gi, '-')}.jpg`
    await page.screenshot({ path: file, type: 'jpeg', quality: 90 })
    console.log(`${file} ${await page.title()}`)
  }
} finally {
  await browser.close()
  server.kill()
}
