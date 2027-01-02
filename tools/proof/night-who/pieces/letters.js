// Fault 2: the morning after lies in the browser (put there by pages.sh); on by the title, the inbox pressed half a second after the morning opens, pressed again two seconds later, and looked at ten seconds on.
const is = () => page.evaluate(() => ({ number: document.querySelector('.b-key.post')?.innerText.trim(), dark: document.querySelector('.b-key.post')?.classList.contains('on'), window: document.querySelector('.b-win')?.hidden === false }))
await e.open('tunnels=1')
const go = () => page.evaluate(() => { const r = document.querySelector('.plate button.go')?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null })
let to = null
for (let i = 0; i < 200 && to === null; i++) { await e.run(2); await new Promise((r) => setTimeout(r, 100)); to = await go() }
await e.click(to[0], to[1])
for (let i = 0; i < 200 && !(await page.evaluate(() => window.__areas !== undefined && document.querySelector('.b-key.post') !== null)); i++) { await e.run(1); await new Promise((r) => setTimeout(r, 150)) }
const at = await page.evaluate(() => { const r = document.querySelector('.b-key.post').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
const out = [['as it opens', await is()]]
await e.click(at[0], at[1]); await e.run(15); await e.shot('letters-pressed'); await e.run(30); out.push(['pressed once', await is()])
await e.click(at[0], at[1]); await e.run(15); out.push(['pressed again', await is()])
await e.run(300); out.push(['ten seconds on', await is()])
return JSON.stringify(out)
