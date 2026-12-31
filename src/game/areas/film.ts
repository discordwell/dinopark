/**
 * What the television people pay with (R419): the film they made of one of his that night. It is his island as it stands, looked at the way they look: a slow way in through the dark to the
 * animal in the lamps he set round it, in the frame of a set in somebody's front room. It lasts a quarter of a minute, any key or click ends it, and he is where he was.
 */
import { esc } from '../builder/panels.ts'
import type { IslandView } from './areasScene.ts'

export interface Film {
  on(): boolean
  /** `at`: the middle of its pen, metres of the island; `span`: metres the pen is wide; `from`: the view he has, and is given back. */
  show(at: { readonly x: number; readonly z: number }, span: number, name: string, from: IslandView): void
  /** The view while it runs; null with none. As it ends it is his own again, once. */
  view(seconds: number): IslandView | null
  end(): void
  dispose(): void
}

const LASTS = 15, FADES = 0.6
/** Half the view's height at its first picture and its last, in widths of the pen; and how far it goes by sideways, in the same. */
const WAY = { from: 1.55, to: 0.62, by: 0.34 } as const
const eased = (x: number): number => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
const CSS = `
.overlay.films>*:not(.run-film){visibility:hidden!important;pointer-events:none!important}
.run-film{position:absolute;inset:0;z-index:30;pointer-events:none;color:#fffbea}.run-film[hidden]{display:none}
.run-film .set{position:absolute;left:50%;top:50%;translate:-50% -50%;width:min(86vw,calc((100vh - 90px)*1.5));aspect-ratio:1.5;box-sizing:border-box;border:16px solid #2b1a12;border-radius:34px;box-shadow:0 0 0 200vmax #0b0f14,inset 0 0 0 4px #000,inset 0 0 90px 24px #000a}
.run-film .set::after{content:'';position:absolute;inset:0;border-radius:20px;background:repeating-linear-gradient(0deg,#0002 0 1px,#0000 1px 3px)}
.run-film b{position:absolute;left:30px;top:24px;display:flex;align-items:center;gap:8px;font:700 17px/1 var(--b-type,Barlow,system-ui,sans-serif);letter-spacing:.08em;text-shadow:0 1px 3px #000}
.run-film b i{width:11px;height:11px;border-radius:50%;background:#ff3b30}
.run-film span{position:absolute;left:30px;bottom:24px;font:700 26px/1.1 var(--b-type,Barlow,system-ui,sans-serif);text-shadow:0 1px 4px #000,0 0 14px #000}
.run-film .dark{position:absolute;inset:0;background:#05070a}
`
/** Words on the picture; the rest of it is the island's. */
export const FILM_SAYS = { live: 'LIVE', name: (a: string): string => `${a}` } as const

export function createFilm(overlay: HTMLElement): Film {
  const style = Object.assign(document.createElement('style'), { textContent: CSS }), el = Object.assign(document.createElement('div'), { className: 'run-film', hidden: true })
  overlay.append(style, el)
  let now: { readonly at: { readonly x: number; readonly z: number }; readonly span: number; readonly from: IslandView; t: number } | null = null
  const stop = (): IslandView | null => { const was = now; now = null; el.hidden = true; overlay.classList.remove('films'); return was && was.from }
  return {
    on: () => now !== null,
    show(at, span, name, from) {
      now = { at, span, from, t: 0 }
      el.innerHTML = `<div class="set"><b><i></i>${esc(FILM_SAYS.live)}</b><span>${esc(FILM_SAYS.name(name))}</span></div><div class="dark"></div>`
      el.hidden = false
      overlay.classList.add('films')
    },
    view(seconds) {
      if (!now) return null
      now.t += seconds
      if (now.t >= LASTS) return stop()
      const { at, span, t } = now, k = eased(t / (LASTS - 2)), aside = (0.5 - t / LASTS) * 2 * WAY.by * span
      el.querySelector<HTMLElement>('.dark')!.style.opacity = String(Math.max(0, 1 - t / FADES, (t - LASTS + FADES) / FADES))
      return { x: at.x + aside * Math.SQRT1_2, z: at.z - aside * Math.SQRT1_2, half: span * (WAY.from + (WAY.to - WAY.from) * k) }
    },
    end() { if (now) now.t = LASTS },
    dispose() { stop(); style.remove(); el.remove() },
  }
}
