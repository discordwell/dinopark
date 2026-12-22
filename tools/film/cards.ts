// Puts away the letters and verdicts on screen until the build is back.
import { read, send, press } from './builder.ts'
for (let i = 0; i < 6; i++) {
  const phase = await read('window.__fb?window.__fb.phase():"gone"')
  if (phase === 'build' || phase === 'day' || phase === 'gone' || phase === 'end') { console.log('phase', phase); break }
  await send([{ do: 'wait', ticks: 50 }, { do: 'shot', name: phase }])
  console.log(phase, '|', await read(`document.body.innerText.replace(/\\s+/g,' ').slice(0,500)`))
  await press('button[data-action="verdict"], button[data-action="close"], button[data-action="last"], button[data-action="landed"]')
  await send([{ do: 'wait', ticks: 14 }])
}
