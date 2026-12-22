// Stakes the next n parts of the mammoths' ground by the film's hand; says when the cut comes.
import { stakeClick } from '../../src/core/frontback/players.ts'
import { doAction, put, read, readPark, send } from './builder.ts'
for (let i = 0; i < Number(process.argv[2] ?? 1); i++) {
  const a = stakeClick(await readPark()) as any
  if (!a) { console.log('nothing to stake'); break }
  const pressed = await read(`(()=>{const b=document.querySelector('button[data-action="stake"]');return [b.getAttribute('aria-pressed'),b.className]})()`)
  console.log(JSON.stringify(a), JSON.stringify(pressed))
  if (/ on$/.test(pressed[1])) { const n = (await read('window.__fb.park().plots.length')); await put(a.corner, 3, await read('window.__fb.hand().turn')); void n } else await doAction(a)
  const there = await read('[!!window.__fb, window.__fb?window.__fb.park().plots.length:-1, !!window.__dino, !!document.pointerLockElement]')
  console.log(JSON.stringify(there))
  if (!there[0]) { console.log('THE CUT'); break }
}
console.log(await send([{ do: 'shot' }]))
