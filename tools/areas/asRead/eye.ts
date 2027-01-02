/** What a player sees on the page and could press, as tools/areas/asRead.ts asks it: read in the page itself, by what is drawn there and not by what the code means. */
import type { Page } from 'playwright'
import type { Hooked } from '../twoRules/harness.ts'

/** Where on the page a thing lies, which decides how often it is gone for. `hand`: it belongs to what is in the hand, and may change with the ground that is crossed. */
export type Where = 'hand' | 'sign' | 'tile' | 'bar' | 'board' | 'window' | 'painted'
export interface Seen {
  /** The same thing in the next picture, whatever stands on it then. */
  readonly key: string
  readonly where: Where
  /** All that is written on it. */
  readonly words: string
  readonly box: readonly [left: number, top: number, right: number, bottom: number]
  /** It can be pressed: it is not grey. */
  readonly live: boolean
  /** It is lit: what it stands for is so already. */
  readonly lit: boolean
  /** What lies over the place in its middle, in its upper and its lower part: '' where it is that thing itself. */
  readonly over: readonly [string, string, string]
}
/** How it stands, for what a press has changed. */
export interface Stands {
  readonly cashM: number
  /** What he has done on the island so far, each as the game writes it down; in the zoo, whose log a kept game has not, what stands there, each thing and where. */
  readonly acts: readonly string[]
  readonly zone: string | null
  /** Where the view is, and how far down each window is scrolled. */
  readonly view: string
  /** What lies in the hand: the tiles that are lit, and whether it is full. */
  readonly held: string
  /** The windows that are open, by their first words. */
  readonly open: string
  /** All that stands on the page. */
  readonly text: string
  /** The rows of the tray that is open: what sort of thing each is. */
  readonly rows: string
}

export interface Eye {
  seen(): Seen[]
  one(key: string): Seen | null
  under(x: number, y: number): string
  stands(): Stands
  /** The pointer over these places, a picture of the page at each, or so many seconds there. */
  walks(way: readonly (readonly [x: number, y: number, seconds?: number])[]): void
}
export type Eyed = Hooked & { __eye?: Eye }

/** Put into the page once; it has to stand by itself there. */
export const installEye = (page: Page): Promise<void> => page.evaluate(() => {
  const w = window as Eyed
  // A window slides in for some tenths of a second of the browser's own time, and here a whole way is gone in less.
  document.head.append(Object.assign(document.createElement('style'), { textContent: '*,*::before,*::after{animation:none!important;transition:none!important}' }))
  const plain = (s: string): string => s.replace(/\s+/g, ' ').trim()
  const shown = (e: Element): DOMRect | null => {
    const r = e.getBoundingClientRect()
    if (r.width < 4 || r.height < 4 || r.right < 2 || r.bottom < 2 || r.left > innerWidth - 2 || r.top > innerHeight - 2) return null
    return (e as HTMLElement).checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false ? null : r
  }
  /** Names that change with what a thing says and do not make it another. */
  const LOOSE = new Set(['hov', 'deed', 'much', 'asks', 'sure', 'tip', 'label', 'dear', 'needs', 'key', 'lack', 'room', 'more', 'm'])
  const keyOf = (e: HTMLElement): string => {
    if (e.matches('.dp-edge')) return 'star'
    if (e.matches('[data-yes]')) return 'sale:yes'
    const d = Object.entries(e.dataset).filter(([k]) => !LOOSE.has(k)).map(([k, v]) => `${k}=${v}`).join(',')
    const box = e.closest('.just,.ways,.run-hand,.fb-pal,.tools,.b-tray,.b-bar,.b-win,.run-animal,.card,.run-ride,.chips,.dp-panel,.ways-at,.breed')
    return `${box ? [...box.classList].find((c) => !/^(held|on|with|p|dp-panel)$/.test(c)) ?? 'panel' : 'page'}|${d || e.className || e.tagName}`
  }
  const whereOf = (e: HTMLElement): Where => e.matches('.dp-edge,.chips .does,.chips [data-a],.chips [data-lost]') ? 'sign' : e.closest('.just,.ways,.ways-at,.run-hand') ? 'hand' : e.matches('.fb-name,.fb-sale,.fb-lost,[data-yes]') ? 'board' : e.closest('.b-bar') ? 'bar' : e.closest('.fb-pal,.tools,.b-tray') ? 'tile' : 'window'
  const wordsOf = (e: HTMLElement): string => {
    const copy = e.querySelector('s') ? (e.cloneNode(true) as HTMLElement) : e
    if (copy !== e) for (const old of copy.querySelectorAll('s')) old.remove()
    const after = getComputedStyle(e, '::after').content, own = copy === e ? e.innerText : copy.textContent ?? '', say = plain(own) || plain(e.getAttribute('aria-label') ?? '')
    return plain(`${say} ${/^".+"$/.test(after) ? after.slice(1, -1) : ''}`)
  }
  const CAN = 'button,[role=button],[data-yes],.chips [data-a],.chips [data-lost]'
  const paints = (e: Element): boolean => { const s = getComputedStyle(e); return !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) > 0 || plain((e as HTMLElement).innerText ?? '') !== '' || e.querySelector('svg,img,canvas') !== null }
  /** What lies over a place, seen from the thing meant: '' for itself. */
  const over = (e: Element, x: number, y: number): string => {
    const on = document.elementFromPoint(Math.max(0, Math.min(innerWidth - 1, x)), Math.max(0, Math.min(innerHeight - 1, y)))
    if (!on || on === e || e.contains(on)) return ''
    const can = on.closest(CAN)
    if (can === e || (can !== null && can.contains(e))) return ''
    return can ? `${paints(can) ? '' : 'unseen '}${keyOf(can as HTMLElement)}` : on instanceof HTMLCanvasElement ? 'the ground' : `panel ${plain(String((on.closest('[class]') as HTMLElement | null)?.className ?? on.tagName)).slice(0, 40)}`
  }
  const seenOf = (e: HTMLElement, r: DOMRect, key = keyOf(e), where = whereOf(e)): Seen => ({ key, where, words: wordsOf(e), box: [r.left, r.top, r.right, r.bottom], live: !(e as HTMLButtonElement).disabled && e.getAttribute('aria-disabled') !== 'true', lit: e.classList.contains('on') || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-selected') === 'true' || e.hasAttribute('aria-current'), over: [0.5, 0.25, 0.8].map((k) => over(e, r.left + r.width * (k === 0.5 ? 0.5 : 1 - k), r.top + r.height * k)) as unknown as Seen['over'] })
  /** What is painted like an arrow or a key and is none: a triangle made of borders, behind or before an element. */
  const painted = (): Seen[] => [...document.querySelectorAll<HTMLElement>('body *')].flatMap((e) => {
    // In a window: what hangs under a speech bubble points at somebody, and is no key.
    if (e.closest(CAN) || !e.closest('.b-win,[data-win],.ar .card,.land-card,.town-card,.fb-card,.run-card,.run-ride,.run-animal,.breed')) return []
    return (['::before', '::after'] as const).flatMap((p) => {
      const s = getComputedStyle(e, p)
      if (s.content === 'none' || s.content === 'normal' || s.display === 'none' || parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) < 5 || (!/rgba\(0, 0, 0, 0\)/.test(s.borderLeftColor) && !/rgba\(0, 0, 0, 0\)/.test(s.borderTopColor))) return []
      const r = e.getBoundingClientRect()
      if (r.width < 4 || r.height < 4 || r.top > innerHeight || parseFloat(s.width) > 2) return []
      const x = s.left !== 'auto' && /%|px/.test(s.left) ? r.left + parseFloat(s.left) : r.left + r.width / 2, y = s.bottom !== 'auto' ? r.bottom - parseFloat(s.bottom) - parseFloat(s.borderTopWidth) / 2 : r.top + r.height / 2, box = [x - 5, y - 3, x + 5, y + 3] as const, what = over(e, x, y)
      return [{ key: `painted|${e.className}`, where: 'painted' as const, words: `an arrow on ${e.className}`, box, live: true, lit: false, over: [what, what, what] as const }]
    })
  })
  /** What lets the pointer through is no key, whatever it looks like: a star over the place itself. */
  const seen = (): Seen[] => {
    const all = new Map<string, Seen>()
    for (const e of document.querySelectorAll<HTMLElement>(CAN)) { const r = shown(e); if (!r || e.closest('.front,.title') || getComputedStyle(e).pointerEvents === 'none') continue; const s = seenOf(e, r); if (!all.has(s.key)) all.set(s.key, s); else { let n = 2; while (all.has(`${s.key}#${n}`)) n++; all.set(`${s.key}#${n}`, { ...s, key: `${s.key}#${n}` }) } }
    for (const s of painted()) if (!all.has(s.key)) all.set(s.key, s)
    // The island's boards are drawn with its ground, and take the press by where they are drawn.
    const isle = w.__areas
    if (isle) { const zone = isle.zones().tray, site = isle.isle().areas.find((a) => a.id === zone)?.site; for (const b of isle.signs()) { const r = [b.left, b.top, b.left + b.width, b.top + b.height] as const, on = (k: number): string => { const e = document.elementFromPoint(r[0] + b.width * k, r[1] + b.height * 0.5), can = e?.closest<HTMLElement>(CAN); return e instanceof HTMLCanvasElement ? '' : can ? keyOf(can) : 'panel' }; if (r[0] > 2 && r[1] > 2 && r[2] < innerWidth - 2 && r[3] < innerHeight - 2) all.set(`drawn|${b.pen}`, { key: `drawn|${b.pen}`, where: 'board', words: site?.pens.find((p) => p.id === b.pen)?.name ?? '', box: r, live: true, lit: false, over: [on(0.5), on(0.25), on(0.75)] }) } }
    return [...all.values()]
  }
  /** `:hover` is the browser's own and follows its mouse alone: on the way it is asked of a mark that goes along. */
  const HOVER = /:hover\b/g, marked = (q: string): string => (q.includes(':hover') ? q.replace(HOVER, '[data-hov]') : q)
  for (const name of ['matches', 'closest', 'querySelector', 'querySelectorAll'] as const) for (const of of [Element.prototype, ...(name.startsWith('query') ? [Document.prototype] : [])]) {
    const does = (of as unknown as Record<string, (q: string) => unknown>)[name]!
    ;(of as unknown as Record<string, (q: string) => unknown>)[name] = function (this: Element, q: string) { return does.call(this, marked(q)) }
  }
  let on: Element | null = null, chain: HTMLElement[] = []
  const goes = (x: number, y: number): void => {
    const to = document.elementFromPoint(x, y), at = { clientX: x, clientY: y, bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window }
    if (to !== on) {
      const was = on, had = chain
      chain = []
      for (let e = to; e instanceof HTMLElement || e instanceof SVGElement; e = e.parentElement) if (e instanceof HTMLElement) chain.push(e)
      for (const e of had) if (!chain.includes(e)) { delete e.dataset.hov; e.dispatchEvent(new PointerEvent('pointerleave', { ...at, bubbles: false })) }
      was?.dispatchEvent(new PointerEvent('pointerout', { ...at, relatedTarget: to }))
      for (const e of chain) if (!had.includes(e)) { e.dataset.hov = ''; e.dispatchEvent(new PointerEvent('pointerenter', { ...at, bubbles: false })) }
      to?.dispatchEvent(new PointerEvent('pointerover', { ...at, relatedTarget: was }))
      on = to
    }
    to?.dispatchEvent(new PointerEvent('pointermove', at))
  }
  // And where the mouse itself goes the mark follows it.
  addEventListener('pointermove', (e) => { if (!e.isTrusted) return; const to = e.target instanceof Element ? e.target : null; for (const x of chain) delete x.dataset.hov; chain = []; for (let x = to; x; x = x.parentElement) if (x instanceof HTMLElement) { x.dataset.hov = ''; chain.push(x) } on = to }, { capture: true })
  const draws = (s = 1 / 60): void => { for (let left = s; left > 0.001; left -= 0.05) (w.__areas ?? w.__run)!.step(Math.min(0.05, left)) }
  w.__eye = {
    walks(way) { for (const [x, y, s] of way) { goes(x, y); draws(s) } },
    seen,
    one: (key) => seen().find((s) => s.key === key) ?? null,
    under(x, y) { const on = document.elementFromPoint(x, y), can = on?.closest<HTMLElement>(CAN); return can ? `${keyOf(can)}: ${wordsOf(can).slice(0, 80)}` : on instanceof HTMLCanvasElement ? 'the ground' : on ? `panel ${String((on.closest('[class]') as HTMLElement | null)?.className ?? on.tagName).slice(0, 40)}` : 'nothing' },
    stands() {
      const a = w.__areas, z = w.__run, run = z?.run(), vis = (q: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(q)].filter((e) => shown(e) !== null)
      const v = a ? a.view() : z!.viewNow(), lit = vis('.tools .on,.fb-pal .on,.b-tray .b-tile.on,.ways .on,.just .on').map((e) => plain(e.innerText).slice(0, 24)).join('; ')
      return {
        cashM: a ? a.isle().cashM : run!.park.cashM + run!.flowM,
        acts: a ? a.acts().map((x) => JSON.stringify(x)) : [
          ...run!.park.pens.map((p) => JSON.stringify({ type: 'pen', species: p.species, id: p.id, corner: p.corner, turn: p.turn, fence: p.fence, tower: p.tower })), ...run!.park.buildings.map((b) => JSON.stringify({ type: 'building', kind: b.kind, id: b.id, corner: b.corner, turn: b.turn })),
          ...[...(run!.park.coasters ?? []), ...(run!.park.lines ?? [])].map((c) => JSON.stringify({ type: 'ride', id: c.id })), ...(run!.park.decor ?? []).map((d) => JSON.stringify({ type: 'decor', kind: d.kind, id: d.id, spot: d.spot })), JSON.stringify({ type: 'land', bought: run!.park.bought }),
        ],
        zone: a ? a.zones().hand : null, view: [v.x, v.z, v.half, ...[...document.querySelectorAll('.b-win,.run-animal .paper,.run-animal *,.card,.run-ride *,.b-win *')].flatMap((e) => (e.scrollTop ? [e.scrollTop] : []))].map((n) => n.toFixed(0)).join(), held: `${a ? a.zones().full : ''} ${lit}${vis('.just.held,.ways-at,.run-hand').length ? ' +' : ''}`,
        open: vis('.b-win,.run-animal,.ar .card,.run-ride,.fb-card,.land-card,.breed .p,.run-card').map((e) => plain((e.querySelector('input')?.value ?? '') + ' ' + e.innerText).slice(0, 60)).join(' || '),
        text: plain(vis('.overlay,.ar,.b,.b-bar').map((e) => e.innerText).join(' ')), rows: vis('.fb-pal .dp-tiles > *,.ar .tools .tile,.ar .tools .dp-tile').map((e) => `${e.dataset.sort ?? ''}:${plain(e.innerText).slice(0, 14)}`).join('; '),
      }
    },
  }
})
