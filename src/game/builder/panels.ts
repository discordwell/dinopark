/**
 * Unit `park-screens`. The builder's and the console's panels in plain DOM: one stylesheet, a panel
 * that sets its HTML only when it changes (so buttons survive redraws), and the overlay's pointer
 * rule. The panels hold the edges of the window; the park is the picture.
 */

/** Escapes text for innerHTML. */
export const esc = (text: string): string =>
  text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch)

/** Money in millions as the panels print it. */
export const money = (m: number): string => `$${m.toFixed(1)}M`

/** A signed change in millions: +$4.2M, -$1.0M. */
export const moneyDelta = (m: number): string => `${m < 0 ? '-' : '+'}$${Math.abs(m).toFixed(1)}M`

/**
 * One stylesheet for both screens. Wide windows dock the panels at the edges; a short or narrow
 * window (a phone, 960 by 540) turns them into drawers over the park, closed until asked for.
 */
export const PANEL_CSS = `
.dp-panel[hidden]{display:none!important}
.dp-panel{position:absolute;pointer-events:auto;background:rgba(17,28,26,.9);color:#eef3ec;font:13px/1.35 system-ui,sans-serif;border-radius:8px;box-sizing:border-box;box-shadow:0 4px 18px rgba(0,0,0,.28)}
.dp-panel h3{margin:10px 0 4px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#ffd23f}
.dp-panel button,.dp-panel select{font:inherit;color:#eef3ec;background:#2b3a36;border:1px solid #4d605a;border-radius:5px;cursor:pointer}
.dp-panel button{padding:4px 8px}
.dp-panel button:hover:not(:disabled){border-color:#ffd23f}
.dp-panel button:disabled{opacity:.45;cursor:default}
.dp-panel button.on{background:#ffd23f;color:#14201c;border-color:#ffd23f}
.dp-panel button.go{background:#3f8f5a;border-color:#6cc28a;font-weight:600}
.dp-panel button.go:disabled{background:#2b3a36;border-color:#4d605a}
.dp-panel .warn{color:#ffb070}
.dp-panel .bad{color:#ff9a8a}
.dp-panel .ok{color:#9be29b}
.dp-panel .dim{color:#9fb0a9}
.dp-panel table{border-collapse:collapse;width:100%}
.dp-panel td{padding:1px 4px;vertical-align:top}
.dp-panel td.n{text-align:right;white-space:nowrap}
.dp-panel details>summary{cursor:pointer;color:#ffd23f;font-size:11px;letter-spacing:.06em;text-transform:uppercase;margin:10px 0 4px;list-style-position:inside}
.dp-head{display:flex;align-items:center;gap:6px;padding:8px 10px 0}
.dp-head b{flex:1;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#ffd23f}
.dp-head button.fold{padding:0 8px;line-height:22px;background:none;border-color:transparent;color:#9fb0a9}
.dp-body{padding:2px 10px 10px;overflow:auto}
.dp-panel.folded .dp-body{display:none}
.dp-panel.folded{width:auto!important}
.dp-panel.folded .dp-head b{flex:none}
.dp-panel.folded .dp-head{padding-bottom:8px}

.dp-top{top:8px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 560px);padding:8px 12px;display:flex;flex-direction:column;gap:6px;align-items:center}
.dp-top .row{display:flex;gap:6px 14px;align-items:center;justify-content:center;flex-wrap:wrap}
.dp-top .round{font-weight:700;font-size:14px}
.dp-top .purpose{color:#c8d4ce}
.dp-top .money b{font-size:14px}
.dp-top .fig{white-space:nowrap}
.dp-top .fig b{font-size:15px}
.dp-top .fig small{font-size:12px;margin-left:4px}
.dp-top .fig small.up{color:#9be29b}
.dp-top .fig small.down{color:#ffb39f}
.dp-panel button.ghost{background:none;border-color:transparent;color:#9fb0a9}
.dp-tool button{display:block;width:100%;margin-top:4px;text-align:left}
.dp-top .todo{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-width:640px}
.dp-top .todo span{background:#3b2e1d;color:#ffcf8a;border-radius:10px;padding:1px 8px;font-size:12px}
.dp-top .todo span.ready{background:#21402c;color:#9be29b}
.dp-top button.go{font-size:14px;padding:6px 14px}

.dp-left{top:8px;left:8px;width:228px;max-height:calc(100% - 64px);display:flex;flex-direction:column}
.dp-right{top:8px;right:8px;width:272px;max-height:calc(100% - 64px);display:flex;flex-direction:column}
.dp-group{margin-top:6px}
.dp-group>button.gh{display:flex;width:100%;align-items:center;gap:6px;background:none;border:0;border-top:1px solid #33443f;border-radius:0;padding:6px 2px;color:#ffd23f;font-size:11px;letter-spacing:.06em;text-transform:uppercase;text-align:left}
.dp-group>button.gh span{flex:1}
.dp-group>button.gh i{font-style:normal;color:#9fb0a9;text-transform:none;letter-spacing:0}
.dp-group.hint>button.gh{background:rgba(255,210,63,.16);border-radius:6px;animation:dp-hint 1.6s ease-in-out infinite}
.dp-group.hint>button.gh span::after{content:" \\25CF";color:#ffd23f}
@keyframes dp-hint{50%{background:rgba(255,210,63,.34)}}
.dp-console{padding:10px;width:250px}
.dp-console button{margin-top:6px;padding:6px 10px}
.dp-console .pair{display:flex;gap:4px}
.dp-console .pair button{flex:1;text-align:center}
.dp-tiles{display:flex;flex-direction:column;gap:3px}
.dp-tile{display:flex;width:100%;gap:8px;align-items:center;text-align:left;padding:3px 8px 3px 5px;min-height:32px}
.dp-tile .ic{width:24px;height:24px;flex:none;display:block}
.dp-tile .nm{flex:1;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dp-tile .pr{font-size:12px;color:#c8d4ce;white-space:nowrap}
.dp-tile.on .pr{color:#14201c}
.dp-tile.poor .pr{color:#ff9a8a}
.dp-tile:disabled .pr{color:#9fb0a9}
.dp-tool{margin-top:8px;border-top:1px solid #33443f;padding-top:8px}
.dp-tool .t{font-weight:700}
.dp-tool p{margin:4px 0;color:#c8d4ce}
.dp-tool select{width:100%;margin:4px 0;padding:3px}
.dp-gauge{height:8px;background:#2b3a36;border-radius:4px;overflow:hidden;margin:4px 0}
.dp-gauge>div{height:100%;background:#ff8a5b}
.dp-gauge.ok>div{background:#5fc27f}
.dp-big{font-size:20px;font-weight:700}
.dp-chips{display:flex;gap:4px;margin:6px 0}
.dp-chips>div{flex:1;background:#22302d;border-radius:6px;padding:4px 6px}
.dp-chips small{display:block;color:#9fb0a9;font-size:10px;text-transform:uppercase;letter-spacing:.05em}
.dp-chips b{font-size:15px}
.dp-cause{display:flex;gap:8px;margin:4px 0}
.dp-cause span{flex:1}
.dp-cause b{white-space:nowrap;color:#9be29b}
.dp-stops td button{padding:0 6px;line-height:18px}
.dp-stops td.tags{font-size:11px;color:#c8d4ce;max-width:96px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dp-bar{height:6px;background:#2d3b37;border-radius:3px;overflow:hidden;width:160px}
.dp-bar>div{height:100%;background:#ffd23f}
.dp-tip{position:absolute;left:0;top:0;pointer-events:none;background:rgba(17,28,26,.92);color:#eef3ec;font:12px/1.35 system-ui,sans-serif;padding:5px 8px;border-radius:6px;max-width:260px;border-left:4px solid #5fc27f;box-shadow:0 2px 10px rgba(0,0,0,.3)}
.dp-tip.bad{border-left-color:#ff6a55}
.dp-tip .bad{color:#ff9a8a}
.dp-tip .up{color:#9be29b}
.dp-tip .down{color:#ff9a8a}
.dp-labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.dp-label{position:absolute;left:0;top:0;white-space:nowrap;font:600 11px system-ui,sans-serif;border-radius:9px;padding:1px 6px}
.dp-label.stop{background:#ffd23f;color:#14201c;font-weight:700;font-size:12px;box-shadow:0 1px 4px rgba(0,0,0,.35)}
.dp-label.stop small{font-weight:600;opacity:.8}
.dp-label.pen{background:rgba(17,28,26,.78);color:#fff;border:2px solid #fff}
.dp-label.alarm{background:#d9302c;color:#fff;font-weight:700}

@media (max-width:1100px),(max-height:620px){
  .dp-panel{font-size:12px}
  .dp-left,.dp-right{width:248px;max-height:calc(100% - 16px);z-index:3}
  .dp-top{max-width:calc(100% - 200px);padding:5px 8px;gap:3px}
  .dp-top .purpose,.dp-top .fig{white-space:nowrap}
.dp-top .fig b{font-size:15px}
.dp-top .fig small{font-size:12px;margin-left:4px}
.dp-top .fig small.up{color:#9be29b}
.dp-top .fig small.down{color:#ffb39f}
.dp-panel button.ghost{background:none;border-color:transparent;color:#9fb0a9}
.dp-tool button{display:block;width:100%;margin-top:4px;text-align:left}
.dp-top .todo{display:none}
  .dp-top.open .todo{display:flex}
}
.dp-turn{display:none}
@media (orientation:portrait) and (max-width:600px){
  .dp-turn{display:flex;position:fixed;inset:0;z-index:20;align-items:center;justify-content:center;text-align:center;background:#1b2a26;color:#eef3ec;font:18px/1.4 system-ui,sans-serif;pointer-events:auto}
}
@media (pointer:coarse){
  .dp-panel button,.dp-panel select{min-height:40px}
  .dp-tile{min-height:48px}
  .dp-stops td button{min-width:40px}
  .dp-head button.fold{min-height:36px;min-width:44px}
}
`

/** Adds a panel to the overlay; `html` is set only when it changes, so buttons survive redraws. */
export function createPanel(overlay: HTMLElement, className: string, onAction: (action: string, data: DOMStringMap, el: HTMLElement) => void) {
  const el = document.createElement('div')
  el.className = `dp-panel ${className}`
  overlay.append(el)
  el.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
    if (target && el.contains(target) && !(target instanceof HTMLSelectElement)) onAction(target.dataset.action ?? '', target.dataset, target)
  })
  el.addEventListener('change', (e) => {
    const target = e.target as HTMLElement
    if (target instanceof HTMLSelectElement && target.dataset.action) onAction(target.dataset.action, { ...target.dataset, value: target.value }, target)
  })
  let html = ''
  return {
    el,
    set(next: string) {
      if (next === html) return
      html = next
      el.innerHTML = next
    },
    dispose: () => el.remove(),
  }
}

/** Takes the overlay's pointer events off the canvas while a screen is up; panels take them back. */
export function mountOverlay(overlay: HTMLElement) {
  const style = document.createElement('style')
  style.textContent = PANEL_CSS
  overlay.append(style)
  // A phone held upright is too narrow for the park: it asks to be turned (the screen works sideways).
  const turn = document.createElement('div')
  turn.className = 'dp-turn'
  turn.innerHTML = '<div><svg viewBox="0 0 64 48" width="96" height="72" aria-hidden="true"><rect x="6" y="8" width="18" height="32" rx="3" fill="none" stroke="#9fb0a9" stroke-width="2.5"/><rect x="30" y="18" width="30" height="18" rx="3" fill="none" stroke="#ffd23f" stroke-width="3"/><path d="M16 4c10-2 20 2 26 10" fill="none" stroke="#eef3ec" stroke-width="2.5"/><path d="M44 8l-1 7-6-2" fill="none" stroke="#eef3ec" stroke-width="2.5"/></svg><p>Turn your phone sideways.</p></div>'
  overlay.append(turn)
  const before = overlay.style.pointerEvents
  overlay.style.pointerEvents = 'none'
  return () => {
    style.remove()
    turn.remove()
    overlay.style.pointerEvents = before
  }
}
