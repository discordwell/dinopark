/**
 * The first morning over the meadow while the name stands on it (R336): low light from the river's side, the shadows of a few clouds going over, and birds
 * with theirs. It goes with the name. Of the page's own cloth and not of the park's, so it costs the first load next to nothing.
 */
const BIRD = (shadow: boolean): string => {
  const wing = shadow ? '#0b3b36' : '#fff8e2', tip = shadow ? '#0b3b36' : '#123849'
  return `<g class="wing"><path d="M0 0C-5-7-12-9-19-6C-13-5-7-2-2 3Z" fill="${wing}"/><path d="M-19-6C-15-8-12-8-10-7L-13-5Z" fill="${tip}"/><path d="M0 0C5-7 12-9 19-6C13-5 7-2 2 3Z" fill="${wing}"/><path d="M19-6C15-8 12-8 10-7L13-5Z" fill="${tip}"/></g><path d="M0-4C2-3 2 4 0 9C-2 4-2-3 0-4Z" fill="${wing}"/>`
}
/** Where each of a flock flies, from the first of it. */
const FLOCK = [[0, 0, 1], [-34, 26, 0.9], [-30, -30, 0.95], [-70, 48, 0.85], [-66, -8, 0.8], [-104, 30, 0.9], [-98, -44, 0.8]] as const
const flock = (n: number, shadow: boolean): string =>
  FLOCK.slice(0, n).map(([x, y, s], i) => `<g transform="translate(${x + 130} ${y + 60}) rotate(62) scale(${(s * (shadow ? 0.85 : 1)).toFixed(2)})" style="--d:${(i * 0.13).toFixed(2)}s">${BIRD(shadow)}</g>`).join('')
const birds = (cls: string, n: number): string => `<div class="fly ${cls}"><svg class="under" viewBox="0 0 180 130">${flock(n, true)}</svg><svg viewBox="0 0 180 130">${flock(n, false)}</svg></div>`

const MORNING_CSS = `
.morn{position:absolute;inset:0;overflow:hidden;pointer-events:none!important;transition:opacity .6s}
.morn.gone{opacity:0}
.morn .sun{position:absolute;inset:0;background:linear-gradient(118deg,rgb(255 238 150 / .36),rgb(255 232 150 / .1) 34%,rgb(255 232 160 / 0) 60%);animation:morn-sun 9s ease-in-out infinite alternate}
.morn .cloud{position:absolute;width:62cqw;height:26cqw;background:radial-gradient(ellipse closest-side,rgb(6 58 52 / .26),rgb(6 58 52 / .16) 55%,rgb(6 58 52 / 0));animation:morn-cloud 46s linear infinite}
.morn .cloud:nth-child(2){top:8%;left:0;animation-delay:-14s}.morn .cloud:nth-child(3){top:52%;left:0;width:44cqw;height:19cqw;animation-delay:-37s;animation-duration:58s}
.morn .fly{position:absolute;left:0;top:0;width:min(230px,26cqw);animation:morn-fly 17s linear infinite}
.morn .fly svg{display:block;width:100%;overflow:visible}
.morn .fly .under{position:absolute;left:18%;top:92%;opacity:.2}
.morn .fly.b{width:min(150px,18cqw);animation:morn-fly-b 23s linear infinite;animation-delay:-6s}
.morn .wing{animation:morn-wing .34s ease-in-out infinite alternate;animation-delay:var(--d)}
@keyframes morn-sun{to{opacity:.62}}
@keyframes morn-cloud{from{transform:translate(-64cqw,0)}to{transform:translate(104cqw,-9cqw)}}
@keyframes morn-fly{from{transform:translate(-28cqw,88cqh)}to{transform:translate(108cqw,4cqh)}}
@keyframes morn-fly-b{from{transform:translate(-20cqw,52cqh)}to{transform:translate(106cqw,-22cqh)}}
@keyframes morn-wing{from{transform:scaleX(1)}to{transform:scaleX(.62)}}
@media (prefers-reduced-motion:reduce){.morn .fly{display:none}.morn .cloud,.morn .sun{animation:none}}
`
/** Laid on the park and under its panels: straight above the picture. What it gives back takes it off again. */
export function morning(): () => void {
  const over = Object.assign(document.createElement('div'), { className: 'morn', innerHTML: `<div class="sun"></div><div class="cloud"></div><div class="cloud"></div>${birds('a', 7)}${birds('b', 4)}` })
  const layer = Object.assign(document.createElement('div'), { className: 'sized' }), style = Object.assign(document.createElement('style'), { textContent: MORNING_CSS })
  layer.style.pointerEvents = 'none'
  layer.append(style, over)
  document.querySelector('canvas')?.after(layer)
  return () => { over.classList.add('gone'); setTimeout(() => layer.remove(), 700) }
}
