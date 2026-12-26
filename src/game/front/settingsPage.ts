/**
 * The one page of settings (R338), printed as the park's own brochure is, and the same whether it is opened from the title, from the zoo, from the
 * island or from a night that is stopped. Every change holds at once and is kept (settings.ts); nothing has to be said yes to. What belongs to
 * a part of the game he has not come to is not on it (`hasBeen`), so that nobody learns from it that there is one.
 */
import { esc } from '../builder/panels.ts'
import { WORD_SIZES, STANDARD, change, hasBeen, hasLamp, settings, type Heard, type Settings } from './settings.ts'
import { KEY_IDS, bound, keyName, keyOf, keySpec, keysPlain, type KeyId } from './keys.ts'
import { SETTINGS_WORDS as W } from './settingsWords.ts'
import { KEPT } from './next.ts'
import { stop } from './stopped.ts'

const CSS = `
.set-back{position:absolute;inset:0;background:rgb(6 40 48 / .5);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;z-index:60;pointer-events:auto}
.set{--ink:#123849;--sea:#136372;--gold:#ffb928;--dim:#45616a;display:flex;flex-direction:column;width:min(780px,100%);max-height:100%;box-sizing:border-box;background:#fff5d5;color:var(--ink);border:2.5px solid var(--ink);border-radius:14px;box-shadow:3px 6px 0 rgb(3 38 51 / .4);font:15px/1.35 system-ui,sans-serif;overflow:hidden}
.set header{display:flex;align-items:center;gap:12px;padding:12px 18px;background:var(--sea);color:#fff5d5;border-bottom:2.5px solid var(--ink)}
.set h1{flex:1;margin:0;font:700 24px Georgia,serif}
.set .in{overflow:auto;padding:6px 18px 18px;overscroll-behavior:contain}
.set h2{margin:16px 0 6px;font:700 18px Georgia,serif;border-bottom:1.5px solid rgb(18 56 73 / .18);padding-bottom:4px}
.set h3{margin:12px 0 4px;font:700 14px system-ui,sans-serif;color:var(--sea)}
.set button{font:700 14px system-ui,sans-serif;color:var(--ink);background:#fffaea;border:2px solid rgb(18 56 73 / .3);border-radius:8px;padding:5px 12px;cursor:pointer}
.set button:hover{border-color:var(--ink)}
.set button.on{background:var(--gold);border-color:var(--ink)}
.set header button,.set button.go{background:var(--gold);border-color:var(--ink)}
.set :is(button,input):focus-visible{outline:3px solid #0a7b8c;outline-offset:2px}
.set .row{display:grid;grid-template-columns:minmax(120px,190px) 1fr 52px;align-items:center;gap:4px 14px;min-height:34px}
.set .row small{grid-column:2/4;color:var(--dim);font-size:13px;margin-top:-4px}
.set .row output{text-align:right;font-variant-numeric:tabular-nums;color:var(--dim)}
.set .row .pick{grid-column:2/4;display:flex;flex-wrap:wrap;gap:6px}
.set input[type=range]{width:100%;margin:0;accent-color:#e08a00;height:24px}
.set label.tick{display:flex;align-items:center;gap:10px;min-height:32px;cursor:pointer}
.set label.tick input{width:18px;height:18px;margin:0;accent-color:#e08a00;flex:none}
.set label.tick small{color:var(--dim);font-size:13px}
.set .aa{font-family:Georgia,serif;line-height:1;min-width:52px;min-height:40px}
.set .keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:2px 22px}
.set .key{display:flex;align-items:center;gap:10px;min-height:34px}
.set .key span{flex:1}
.set .key button{min-width:62px;text-align:center}
.set .key button.asks{background:var(--gold);border-color:var(--ink);border-style:dashed}
.set .said{min-height:22px;margin:6px 0 0;font-weight:700;color:#a4370f}
.set footer{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;margin-top:16px}
.set footer i{flex:1}
.set.dark{background:#1b2627;color:#e9e2cb;--dim:#a9b3ab;--sea:#22383b;border-color:#05090a}
.set.dark h3{color:#9fc4bf}.set.dark h2{border-color:rgb(233 226 203 / .2)}
.set.dark .said{color:#ffb07a}
@container page (max-width:560px){.set .row{grid-template-columns:1fr 46px}.set .row>span:first-child{grid-column:1/3}.set .row .pick,.set .row small{grid-column:1/3}}
`

/** What a page is opened over, so that it hears what is loud: a sound of that sort. */
export interface SettingsHost {
  /** Over a night that is stopped: the page is as dark as it. */
  readonly dark?: boolean
  /** Heard as its loudness is moved. */
  readonly sample?: (what: Heard | 'all') => void
  readonly closed?: () => void
}

let open: (() => void) | null = null
/** The page over everything, and what is behind it stopped until it is closed. */
export function openSettings(host: SettingsHost = {}): void {
  if (open) return
  const goOn = stop()
  const layer = Object.assign(document.createElement('div'), { className: 'overlay' })
  layer.style.zIndex = '60'
  const style = Object.assign(document.createElement('style'), { textContent: CSS }), back = Object.assign(document.createElement('div'), { className: 'set-back' })
  const page = Object.assign(document.createElement('section'), { className: host.dark ? 'set dark' : 'set' })
  page.setAttribute('role', 'dialog')
  page.setAttribute('aria-label', W.title)
  back.append(page)
  layer.append(style, back)
  document.body.append(layer)

  /** The thing that waits for its new key; and what was said of the last one. */
  let asks: KeyId | null = null
  let said = ''
  let sampled = 0

  const slider = (name: string, value: number, says: string, label: string, min = 0, max = 1, step = 0.05): string =>
    `<div class="row"><span id="set-${name}">${esc(label)}</span><input type="range" data-s="${name}" min="${min}" max="${max}" step="${step}" value="${value}" aria-labelledby="set-${name}"><output>${says}</output></div>`
  const tick = (name: string, on: boolean, label: string, under = ''): string => `<label class="tick"><input type="checkbox" data-t="${name}"${on ? ' checked' : ''}><span>${esc(label)}${under ? ` <small>${esc(under)}</small>` : ''}</span></label>`
  const picks = (name: string, label: string, of: readonly (readonly [value: string, says: string, on: boolean, style?: string])[], under = ''): string =>
    `<div class="row"><span>${esc(label)}</span><div class="pick" role="group" aria-label="${esc(label)}">${of.map(([v, says, on, css]) => `<button data-p="${name}" data-v="${v}" class="${on ? 'on' : ''}${css ? ' aa' : ''}" aria-pressed="${on}"${css ? ` style="${css}"` : ''}>${esc(says)}</button>`).join('')}</div>${under ? `<small>${esc(under)}</small>` : ''}</div>`
  const cent = (v: number): string => `${Math.round(v * 100)}%`

  const draw = (): void => {
    const s = settings(), night = hasBeen('night'), keys = (half: 'day' | 'night'): string => KEY_IDS.filter((id) => { const k = keySpec(id); return k.half === half && (!k.from || (k.from === 'lamp' ? hasLamp() : hasBeen(k.from))) })
      .map((id) => `<div class="key"><span>${esc(W.keys[id])}</span><button data-k="${id}"${asks === id ? ' class="asks"' : ''}>${esc(asks === id ? W.press : keyName(keyOf(id)))}</button></div>`).join('')
    const at = page.querySelector('.in')?.scrollTop ?? 0
    page.innerHTML = `<header><h1>${W.title}</h1><button data-a="close">${W.close}</button></header><div class="in">
      <h2>${W.sound}</h2>
      ${slider('all', s.all, cent(s.all), W.loud.all)}
      ${(['voices', 'animals', 'music', 'rest'] as const).map((k) => slider(`loud.${k}`, s.loud[k], cent(s.loud[k]), W.loud[k])).join('')}
      ${tick('muted', s.muted, W.muted)}
      ${tick('ears', s.ears === 'headphones', W.ears, W.earsDo)}
      ${night ? tick('soundMarks', s.soundMarks, W.soundMarks, W.soundMarksDo) + tick('written', s.written, W.written, W.writtenDo) : ''}
      <h2>${W.reading}</h2>
      ${picks('words', W.words, WORD_SIZES.map((w) => [String(w), 'Aa', s.words === w, `font-size:${Math.round(16 * w)}px`] as const))}
      <h2>${W.picture}</h2>
      ${picks('shake', W.shake, W.shakes.map(([v, says]) => [String(v), says, s.shake === v] as const))}
      ${picks('flash', W.flash, W.flashes.map(([v, says]) => [String(v), says, s.flash === v] as const))}
      ${tick('lean', s.lean, W.lean, W.leanDoes)}
      ${document.fullscreenEnabled ? tick('full', document.fullscreenElement !== null, W.full) : ''}
      ${night ? `<h2>${W.look}</h2>${slider('look', s.look, `${s.look.toFixed(2)}×`, W.lookSpeed, 0.25, 3, 0.05)}${tick('upTurned', s.upTurned, W.upTurned)}${tick('sideTurned', s.sideTurned, W.sideTurned)}` : ''}
      <h2>${W.keysAre}</h2>
      <p class="said" role="status">${esc(said)}</p>
      ${night ? `<h3>${W.byDay}</h3>` : ''}<div class="keys">${keys('day')}</div>
      ${night ? `<h3>${W.byNight}</h3><div class="keys">${keys('night')}</div>` : ''}
      <footer>${KEPT.games ? `<button data-a="games">${W.games}</button><i></i>` : ''}<button data-a="reset">${W.reset}</button><button class="go" data-a="close">${W.close}</button></footer>
    </div>`
    page.querySelector('.in')!.scrollTop = at
  }

  const put = (name: string, v: number): void => {
    if (name === 'look') return change({ look: v })
    if (name === 'all') change({ all: v })
    else change({ loud: { ...settings().loud, [name.slice(5)]: v } })
    // One at a time, however fast it is dragged.
    if (performance.now() - sampled < 260) return
    sampled = performance.now()
    host.sample?.(name === 'all' ? 'all' : (name.slice(5) as Heard))
  }
  page.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement
    if (el.dataset.s) {
      put(el.dataset.s, Number(el.value))
      const says = el.parentElement!.querySelector('output')!
      says.textContent = el.dataset.s === 'look' ? `${Number(el.value).toFixed(2)}×` : cent(Number(el.value))
    }
  })
  page.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement, on = el.checked
    switch (el.dataset.t) {
      case undefined: return
      case 'ears': change({ ears: on ? 'headphones' : 'speakers' }); break
      case 'full': void (on ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {}); return
      default: change({ [el.dataset.t]: on } as Partial<Settings>)
    }
  })
  page.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button')
    if (!b) return
    if (b.dataset.a === 'close') return close()
    if (b.dataset.a === 'games') return void import('./gamesPage.ts').then(({ openGamesPage }) => { openGamesPage(KEPT.games!, KEPT.games!.lastPlace); close() })
    if (b.dataset.a === 'reset') { asks = null; said = W.wasReset; change({ ...STANDARD, muted: settings().muted }) }
    if (b.dataset.p) change({ [b.dataset.p]: Number(b.dataset.v) } as Partial<Settings>)
    if (b.dataset.k) { asks = asks === b.dataset.k ? null : (b.dataset.k as KeyId); said = '' }
    draw()
  })

  /** A key or a button pressed while one is asked for is the new one. */
  const takes = (code: string): void => {
    const id = asks!, { keys, other, spare } = bound(id, code, settings().keys)
    asks = null
    change({ keys })
    said = other === null ? '' : spare ? W.tookSpare(keyName(code), W.keys[other], keyName(keyOf(other))) : W.changedPlaces(keyName(code), W.keys[other], keyName(keyOf(other)))
    draw()
  }
  const onKey = (e: KeyboardEvent): void => {
    if (asks) {
      e.preventDefault()
      e.stopImmediatePropagation()
      // The night's own way out is the browser's, and so is this page's: it is nobody's key there.
      if (e.code === 'Escape' && asks !== 'day.putDown') { asks = null; return draw() }
      return takes(e.code)
    }
    // Nothing behind the page hears a key meant for it.
    e.stopImmediatePropagation()
    if (e.code === 'Escape') { e.preventDefault(); close() }
  }
  const onButton = (e: MouseEvent): void => {
    if (!asks || !keySpec(asks).codes[0].startsWith('Mouse') && e.button === 0) return
    if ((e.target as Element).closest?.('[data-k]') && e.button === 0) return
    e.preventDefault()
    e.stopImmediatePropagation()
    takes(`Mouse${e.button}`)
  }
  const onMenu = (e: MouseEvent): void => e.preventDefault()
  const onFull = (): void => draw()
  keysPlain(true)
  window.addEventListener('keydown', onKey, { capture: true })
  window.addEventListener('mousedown', onButton, { capture: true })
  layer.addEventListener('contextmenu', onMenu)
  document.addEventListener('fullscreenchange', onFull)
  back.addEventListener('click', (e) => { if (e.target === back && !asks) close() })
  const close = (): void => {
    keysPlain(false)
    window.removeEventListener('keydown', onKey, { capture: true })
    window.removeEventListener('mousedown', onButton, { capture: true })
    document.removeEventListener('fullscreenchange', onFull)
    layer.remove()
    open = null
    goOn()
    host.closed?.()
  }
  open = close
  draw()
  page.querySelector<HTMLButtonElement>('header button')!.focus({ preventScroll: true })
}
