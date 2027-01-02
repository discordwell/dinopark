/**
 * The animal he drew himself comes into the world (R392). It is the one goal on the island that is all his own, a week or two of it, and it went by at the fast speed under "The
 * yard is full" (day-4, D218: "quiet, half a second too quiet"). So when it is out of its shell, when it is grown, and when an egg has all of it, the clock goes back to its own
 * pace, nobody says anything else till he has seen it or has put it aside, and there is one button that goes there. No other hatching has this.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { Genes } from '../../core/data/genes.ts'
import { towards } from '../../core/areas/goal.ts'
import { areaOf, type Happened, type Isle } from '../../core/areas/state.ts'
import { esc } from '../builder/panels.ts'
import { isPressed } from '../builder/press.ts'
import { SAY_OWN } from './breedWords.ts'

export type HisOwn =
  /** On a lamp lie eggs, and in one of them is all he drew. */
  | { readonly kind: 'egg'; readonly area: HeartId; readonly clutch: number; readonly of: readonly [string, string] }
  | { readonly kind: 'hatched' | 'grown'; readonly area: HeartId; readonly key: number; readonly name: string; /** What he called it on paper. */ readonly drawn: string; readonly species: SpeciesId; readonly genes: Genes; readonly coat: string | undefined }

/** Whether one of the island's events is that, and of whom; null for every other egg and young one, a second like it among them. */
export function hisOwnIn(h: Happened, isle: Isle): HisOwn | null {
  if (h.kind === 'laid') {
    const c = areaOf(isle, h.area)?.brood?.clutches.find((x) => x.key === h.key)
    return c && !c.settled && c.eggs.some((e) => towards(isle.bred.want, c.species, e.genes)?.it) ? { kind: 'egg', area: h.area, clutch: c.key, of: c.parents } : null
  }
  if (h.kind !== 'got' && h.kind !== 'grown') return null
  const y = areaOf(isle, h.area)?.brood?.young.find((q) => (h.kind === 'got' ? q.who === h.who : q.key === h.key)), g = y && isle.bred.got.find((x) => x.who === y.who)
  return y && g ? { kind: h.kind === 'got' ? 'hatched' : 'grown', area: h.area, key: y.key, name: y.name, drawn: g.want.name, species: y.species, genes: y.genes, coat: y.coat } : null
}
/** A name for it that a kept letter can have, and who that is on the island as it stands; null once there is nowhere to go for it. */
export const ownKey = (m: HisOwn): string => `own:${m.kind}:${m.kind === 'egg' ? m.clutch : m.key}`
export function ownBy(name: string, isle: Isle): HisOwn | null {
  const [, kind, id] = name.split(':'), key = Number(id)
  for (const { id: area, brood } of isle.areas) {
    const h = kind === 'egg' ? ({ kind: 'laid', area, key } as const) : ({ kind: 'grown', area, key } as const), is = kind === 'egg' ? brood?.clutches.some((c) => c.key === key) : brood?.young.some((y) => y.key === key)
    const m = is ? hisOwnIn(h as Happened, isle) : null
    if (m) return m
  }
  return null
}
/** Whether there is still somewhere to go for it: the egg is not chosen yet, the young one has not left the yard. */
export function stillThere(m: HisOwn, isle: Isle): boolean {
  const b = areaOf(isle, m.area)?.brood
  return m.kind === 'egg' ? b?.clutches.some((c) => c.key === m.clutch && !c.settled) === true : b?.young.some((y) => y.key === m.key) === true
}

/** Seconds nothing goes for a fence while he has not answered; and those after he has gone there in which nobody speaks. */
const HOLDS = 45, CALM = 7
/** Seconds at the most, after he has answered, that everybody stays quiet for as long as he is with it. */
const WITH = 40

export interface OwnMoment {
  /** It has come: true when there is something new to be shown. */
  comes(m: HisOwn, now: number): void
  /** He has seen it without being taken there, or has put it aside. */
  over(now: number, calm?: boolean): void
  up(): HisOwn | null
  /** The view goes along with it now: nobody speaks yet, for a good while. */
  with(now: number): void
  /** Nobody speaks till then. */
  quiet(to: number): void
  /** He has pressed for something himself: it is not quiet any longer. */
  asked(now: number): void
  /** Nobody speaks, and no letter is laid down. */
  hushes(now: number): boolean
  /** No animal goes for its fence, for a while. */
  keepsPeace(now: number): boolean
}
export function createOwnMoment(): OwnMoment {
  let m: HisOwn | null = null, since = 0, calmTo = 0, saw = -Infinity
  return {
    comes(next, now) { m = next; since = now },
    over(now, calm = true) { if (m) { calmTo = now + (calm ? CALM : 0); saw = now } m = null },
    with(now) { if (now < saw + WITH) calmTo = Math.max(calmTo, now + 1) },
    quiet(to) { calmTo = to },
    asked(now) { calmTo = Math.min(calmTo, now) },
    up: () => m,
    hushes: (now) => m !== null || now < calmTo,
    keepsPeace: (now) => (m !== null && now < since + HOLDS) || now < calmTo,
  }
}

const CSS = `
.own-moment{position:absolute;left:50%;bottom:64px;translate:-50% 0;z-index:7;pointer-events:auto;width:344px;background:var(--b-paper);color:var(--b-ink);border-radius:var(--b-round);box-shadow:var(--b-shade);font:600 var(--b-size)/1.35 var(--b-type);overflow:hidden;animation:own-comes .7s cubic-bezier(.2,.9,.3,1.15)}
.own-moment[hidden]{display:none}
@keyframes own-comes{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
.own-moment .pic{height:176px;border-bottom:1px solid var(--b-rule);background:radial-gradient(circle at 50% 62%,#fffbe2 0,#ffe89a 30%,#d6edb0 66%,#a9d488);display:flex;align-items:center;justify-content:center;overflow:hidden}
.own-moment .pic img{height:206px}.own-moment .pic svg{height:120px;width:120px}
.own-moment .tx{padding:10px 16px 13px;text-align:center;text-wrap:balance}.own-moment .tx small{display:block;font:700 13px var(--b-type);color:var(--b-dim)}.own-moment .tx b{display:block;font:700 23px var(--b-type);margin-bottom:2px}
.own-moment .two{display:flex;gap:8px;margin-top:10px}.own-moment button{flex:1;font:600 var(--b-size)/1.2 var(--b-type);color:var(--b-act-ink);background:var(--b-act);border:0;border-radius:var(--b-round-key);box-shadow:var(--b-act-edge);cursor:pointer;min-height:34px;padding:6px 8px}
.own-moment button.go{flex:2;background:var(--b-act-on);color:var(--b-act-on-ink);box-shadow:var(--b-act-on-edge)}.own-moment button:hover{background:var(--b-act-over)}.own-moment button.go:hover{background:var(--b-act-on);filter:brightness(1.12)}
@media (prefers-reduced-motion:reduce){.own-moment{animation:none}}
`

/** Its card: who has come, in a picture, what the head nurse says of it, and the way there. */
export interface OwnCard { frame(m: HisOwn | null, picture: string | null, egg: string): void; dispose(): void }
export function createOwnCard(overlay: HTMLElement, on: { go(): void; later(): void }): OwnCard {
  const style = Object.assign(document.createElement('style'), { textContent: CSS }), el = Object.assign(document.createElement('div'), { className: 'own-moment' })
  el.hidden = true
  overlay.append(style, el)
  el.addEventListener('click', (e) => { const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-own]')?.dataset.own : undefined; if (b === 'go') on.go(); else if (b === 'later') on.later() })
  for (const kind of ['pointerdown', 'wheel'] as const) el.addEventListener(kind, (e) => e.stopPropagation())
  let was = ''
  return {
    frame(m, picture, egg) {
      if (el.hidden !== (m === null)) el.hidden = m === null
      if (!m) return
      const html = `<div class="pic">${m.kind === 'egg' ? egg : picture ? `<img src="${picture}" alt="">` : ''}</div><div class="tx"><small>${esc(SAY_OWN.who)}</small><b>${esc(SAY_OWN.head(m))}</b>${esc(SAY_OWN.says(m))}<div class="two"><button data-own="later">${esc(SAY_OWN.later)}</button><button class="go" data-own="go">${SAY_OWN.go}</button></div></div>`
      if (html === was || isPressed(el)) return
      was = html
      el.innerHTML = html
    },
    dispose() { style.remove(); el.remove() },
  }
}
