/**
 * The three games (R337): each by its photograph and where it stands. One is opened, begun, thrown away, or taken out as a file and put back, in this
 * browser or in another. Opening one is the page loaded again on it, so nothing of the game before is left over.
 */
import type { Games, Slot } from '../app/gameSave.ts'
import { SLOTS } from '../app/gameSave.ts'
import { esc } from '../builder/panels.ts'
import { ago } from './ago.ts'
import { frontLayer } from './layer.ts'
import { goTo } from './next.ts'
import { stop } from './stopped.ts'
import { GAMES_WORDS as W } from './titleWords.ts'

const CSS = `
.gm-back{position:absolute;inset:0;background:rgb(6 40 48 / .5);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;pointer-events:auto}
.gm{--ink:#123849;display:flex;flex-direction:column;width:min(860px,100%);max-height:100%;box-sizing:border-box;background:var(--b-paper,#fdfcf7);color:var(--ink);border:2.5px solid var(--ink);border-radius:var(--b-round-key,0);box-shadow:3px 6px 0 rgb(3 38 51 / .4);font:15px/1.35 var(--b-type,Barlow,system-ui,sans-serif);overflow:hidden}
.gm header{display:flex;align-items:center;gap:12px;padding:12px 18px;background:#136372;color:#fff5d5;border-bottom:2.5px solid var(--ink)}
.gm h1{flex:1;margin:0;font:700 24px var(--b-type,Barlow,system-ui,sans-serif)}
.gm .in{overflow:auto;padding:16px 18px 18px}
.gm ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.gm li{display:flex;flex-direction:column;gap:7px;background:var(--b-paper,#fdfcf7);border:2px solid rgb(18 56 73 / .3);border-radius:var(--b-round-key,0);padding:9px}
.gm li.on{border-color:var(--ink);box-shadow:0 0 0 3px #ffb928}
.gm .pic{aspect-ratio:1.6;border-radius:var(--b-round-key,0);background:#8fbf78 center/cover;border:2px solid var(--ink);display:flex;align-items:center;justify-content:center;color:#f7ffe9;font-weight:700;text-align:center}
.gm .pic.none{background:repeating-linear-gradient(45deg,#e9dfbd 0 10px,#efe6c6 10px 20px);color:#6b6150;border-style:dashed}
.gm b{font:700 16px/1.25 var(--b-type,Barlow,system-ui,sans-serif);min-height:2.5em}
.gm small{color:#45616a}
.gm button,.gm label.file{font:700 14px/1.25 var(--b-type,Barlow,system-ui,sans-serif);color:var(--ink);background:var(--b-paper,#fdfcf7);border:2px solid rgb(18 56 73 / .35);border-radius:var(--b-round-key,0);padding:6px 8px;cursor:pointer;text-align:center}
.gm button:hover,.gm label.file:hover{border-color:var(--ink)}
.gm button.go,.gm header button{background:#ffb928;border-color:var(--ink)}
.gm button.bad{color:#a4370f}
.gm :is(button,label):focus-visible,.gm label:focus-within{outline:3px solid #0a7b8c;outline-offset:2px}
.gm label.file input{position:absolute;opacity:0;width:1px;height:1px}
.gm .said{min-height:22px;margin:0 0 10px;font-weight:700;color:#a4370f}
.gm .said:empty{display:none}
@container page (max-width:640px){.gm ul{grid-template-columns:1fr}.gm .pic{aspect-ratio:2.4}}
`
/** `playing`: the game behind the page, which is only gone back to. `full`: opened for a new zoo that found no place. */
export function openGamesPage(games: Games, playing: Slot | null, full = false): void {
  // The one behind it is written down as it stands now, as it is when the page is left: it may be taken out as a file.
  window.dispatchEvent(new Event('pagehide'))
  const goOn = stop(), layer = frontLayer(55), back = Object.assign(document.createElement('div'), { className: 'gm-back' }), page = Object.assign(document.createElement('section'), { className: 'gm' })
  page.setAttribute('role', 'dialog')
  page.setAttribute('aria-label', W.title)
  back.append(page)
  layer.append(Object.assign(document.createElement('style'), { textContent: CSS }), back)
  document.body.append(layer)
  let said: string = full ? W.full : ''
  let sure: Slot | null = null
  const draw = (): void => {
    const all = games.all()
    page.innerHTML = `<header><h1>${W.title}</h1><button data-a="close">${W.close}</button></header><div class="in"><p class="said" role="status">${esc(said)}</p><ul>${SLOTS.map((n, i) => {
      const g = all[i]
      if (!g) return `<li><div class="pic none">${W.empty}</div><b></b><button class="go" data-a="begin" data-n="${n}">${W.begin}</button><label class="file" tabindex="0">${W.put}<input type="file" accept=".json,application/json" data-n="${n}"></label></li>`
      const mine = n === playing
      return `<li${mine ? ' class="on"' : ''}><div class="pic"${g.photo ? ` style="background-image:url(${g.photo.whole})"` : ''}></div><b>${esc(g.says?.where ?? W.unsaid[g.stands.at])}</b><small>${esc([g.says?.guests, ago(Date.now() - g.savedAt)].filter(Boolean).join(' · '))}</small>${
        sure === n ? `<small>${W.sure}</small><button class="bad" data-a="gone" data-n="${n}">${W.yes}</button><button data-a="keep">${W.no}</button>`
          : `<button class="go" data-a="${mine ? 'close' : 'open'}" data-n="${n}">${mine ? W.playing : W.open}</button><button data-a="file" data-n="${n}">${W.out}</button><button class="bad" data-a="away" data-n="${n}">${W.away}</button>`}</li>`
    }).join('')}</ul></div>`
  }
  const close = (): void => {
    window.removeEventListener('keydown', onKey, { capture: true })
    layer.remove()
    goOn()
  }
  const onKey = (e: KeyboardEvent): void => { e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); close() } }
  window.addEventListener('keydown', onKey, { capture: true })
  page.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-a]')
    if (!b) return
    const n = Number(b.dataset.n) as Slot
    said = ''
    switch (b.dataset.a) {
      case 'close': return close()
      case 'open': return goTo(games, n, 'open')
      case 'begin': return goTo(games, n, 'begin')
      case 'away': sure = n; break
      case 'keep': sure = null; break
      case 'gone':
        sure = null
        games.clear(n)
        // The one that stands behind the page is gone: the page begins again, or it would only write it down once more.
        if (n === playing) return location.reload()
        break
      case 'file': {
        const text = games.file(n)
        if (!text) break
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = Object.assign(document.createElement('a'), { href: url, download: `dinopark-${n}-${new Date().toISOString().slice(0, 10)}.json` })
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
      }
    }
    draw()
  })
  page.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement, file = input.files?.[0], n = Number(input.dataset.n) as Slot
    if (!file) return
    void file.text().then((text) => { said = games.putIn(n, text) ? '' : W.notOne; draw() }, () => { said = W.notOne; draw() })
  })
  draw()
}
