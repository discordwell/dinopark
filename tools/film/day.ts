// Runs the day by its button and watches it, answering a siren by its card's button: node tools/film/day.ts [stun|lethal]
// Then puts away what is on screen (a verdict, a letter) until the build is back; prints what each card said.
import { read, send, press } from './builder.ts'
const how = process.argv[2] ?? 'stun'
const words = () => read(`document.body.innerText.replace(/\\s+/g,' ').slice(0,700)`)
await press('button[data-action="run"]')
for (let i = 0; i < 60; i++) {
  const phase = await read('window.__fb?window.__fb.phase():"gone"')
  const waiting = phase === 'day' ? await read('window.__fb.waiting()') : null
  if (waiting !== null) {
    await send([{ do: 'wait', ticks: 40 }, { do: 'shot', name: 'siren' }])
    const b = await read(`[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return {t:b.innerText.replace(/\\s+/g,' ').trim(),a:b.dataset.action,x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})`)
    console.log('SIREN', JSON.stringify(b))
    const pick = b.find((x: any) => new RegExp(how, 'i').test(`${x.a} ${x.t}`)) ?? b.find((x: any) => /answer|response/.test(x.a ?? ''))
    if (!pick) break
    await send([{ do: 'click', x: pick.x, y: pick.y }, { do: 'wait', ticks: 30 }])
    continue
  }
  if (phase === 'build') break
  if (phase === 'verdict' || phase === 'letter' || phase === 'last' || phase === 'landed') {
    await send([{ do: 'wait', ticks: phase === 'verdict' ? 60 : 50 }, { do: 'shot', name: phase }])
    console.log(phase, '|', await words())
    if (process.argv.includes('--stop-at-verdict') && phase === 'verdict') break
    await press('button[data-action="verdict"], button[data-action="close"], button[data-action="last"], button[data-action="landed"]')
    await send([{ do: 'wait', ticks: 14 }])
    continue
  }
  if (phase === 'gone' || phase === 'end') { console.log('PHASE', phase); break }
  await send([{ do: 'wait', ticks: 15 }])
}
console.log(await send([{ do: 'shot', name: 'after' }]), await read('window.__fb?window.__fb.phase():"gone"'))
