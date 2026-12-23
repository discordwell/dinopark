/**
 * The pages of breeding (R290 to R293), HTML only: the eggs on the lamp, what an animal was born with on its card, two side
 * by side, the animal he wants, and its strip at the window's edge. What is chosen comes back by data-b and its fields
 * (breedGame.ts); no rule is here.
 */
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { COPIES, DRAWN, OWN_CROWN, TRAITS, along, chances, copiesOf, lacks, ofItsKind, shown, withCopies, type Copy, type Genes, type Pair, type Trait } from '../../core/data/genes.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import type { Owned } from '../../core/areas/bred.ts'
import { towards, type Step } from '../../core/areas/goal.ts'
import { eggPriceM, isHunter, type BroodReading } from '../../core/areas/hatchery.ts'
import type { Clutch, Want } from '../../core/areas/state.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { esc, money } from '../builder/panels.ts'
import { cap } from './broodWords.ts'
import { COPY_NAME, SAY_BREED, TRAIT_FOR, TRAIT_NAME, copySays, figuresOf, rowsOf, stepSays, type Figure } from './breedWords.ts'

export type Picture = (species: SpeciesId, genes: Genes, coat?: string | null) => string | null

export const BREED_CSS = `
.breed{position:absolute;pointer-events:auto;background:#fff5d5;border:2px solid #123849;border-radius:12px;box-shadow:3px 5px 0 #0326334d;color:#123849;font:14px/1.35 system-ui,sans-serif;z-index:6;user-select:none;-webkit-user-select:none}
.breed[hidden]{display:none}
.breed button{font:inherit;color:#123849;background:#fffaea;border:1.5px solid #12384933;border-radius:8px;cursor:pointer;padding:3px 9px;font-weight:700}
.breed button:hover:not(:disabled){border-color:#ffb928;background:#fff}.breed button:disabled{opacity:.42;cursor:default}
.breed button.on{background:#ffb928;border-color:#123849}
.breed .x{border:0;background:none;font-size:16px;padding:0 5px;margin-left:auto}
.breed .good{color:#007b4f}.breed .bad{color:#b3261e}.breed .dim{color:#123849a6}
.breed h3{margin:0;font:700 19px Georgia,serif}
.breed .hd{display:flex;align-items:center;gap:10px;padding:10px 14px 4px}
.dots{display:inline-flex;gap:2px;flex:none}.dots i{width:9px;height:9px;border-radius:50%;border:1.5px solid #123849;background:#fffaea}.dots i.f{background:#123849}
.near{display:inline-flex;gap:2px;align-items:center;flex:none}.near i{width:8px;height:8px;transform:rotate(45deg);border:1.5px solid #123849;background:#fffaea}.near i.f{background:#ffb928}.near.it i{background:#1fae5d}
/* the lamp */
.lampcard{left:50%;bottom:112px;transform:translateX(-50%);width:640px}
.lampcard .eggs{display:flex;gap:10px;padding:4px 14px 6px;justify-content:center}
.lampcard .e{flex:1 1 0;max-width:200px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;padding:8px 6px 9px;border-radius:10px;background:#2a1f45;color:#fff3d0;border:2px solid #123849;cursor:pointer}
.lampcard .e:hover{outline:3px solid #ffb928}
.lampcard .e.kept{outline:4px solid #1fae5d}
.lampcard .e ul{list-style:none;margin:0;padding:0;font-size:13px;font-weight:600;line-height:1.3;min-height:36px}
.lampcard .e button{margin-top:auto}
.lampcard .ft{padding:0 14px 10px;font-size:13px}
.shell{position:relative;width:118px;height:140px;animation:rock 2.6s infinite}
.shell b{position:absolute;inset:0;border-radius:50% 50% 50% 50%/62% 62% 40% 40%;background:radial-gradient(circle at 50% 62%,#fff8c9 0 18%,#ffd98a 46%,#f3a457 78%,#c96f3a);box-shadow:0 0 34px 8px #ffcf6a88,inset 0 0 0 2px #7a3d22;overflow:hidden}
.shell img{position:absolute;left:50%;top:56%;width:150%;transform:translate(-50%,-50%) scale(var(--k,1)) rotate(-8deg);filter:brightness(.42) sepia(.9) saturate(2.2) hue-rotate(-18deg) blur(.6px);opacity:.82;mix-blend-mode:multiply}
@keyframes rock{0%,58%,100%{transform:rotate(0)}64%{transform:rotate(calc(var(--r)*1deg))}72%{transform:rotate(calc(var(--r)*-1deg))}80%{transform:rotate(calc(var(--r)*.6deg))}88%{transform:rotate(calc(var(--r)*-.3deg))}}
/* what it was born with */
.born{display:flex;flex-direction:column;gap:3px}
.born .t{display:flex;align-items:center;gap:6px;font-weight:600;font-size:13px}.born .t span:first-child{flex:1}
.figs{display:flex;gap:3px}
.figs .f{flex:1;text-align:center;font-size:11px;font-weight:700;border:1.5px solid #12384926;border-radius:6px;padding:2px 0 1px;cursor:help;white-space:nowrap;background:#fffaea}
.figs .f em{display:block;font-style:normal;font-size:12px;line-height:1.05;height:13px;color:#12384966}.figs .f em.good{color:#007b4f}.figs .f em.bad{color:#b3261e}
.why{font-size:12.5px;color:#45616a;font-weight:600}
/* the animal he wants */
.wantpage{left:50%;top:50%;transform:translate(-50%,-50%);width:760px;max-height:calc(100% - 40px);overflow:auto}
.wantpage .in{display:grid;grid-template-columns:320px 1fr;gap:6px 16px;padding:4px 14px 14px}
.wantpage .pic{height:236px;border-radius:10px;border:2px solid #123849;background:radial-gradient(circle at 50% 66%,#fff 0,#dff3c8 55%,#bfe3a0);display:flex;align-items:center;justify-content:center;overflow:hidden}
.wantpage .pic img{width:100%}
.wantpage input{font:700 17px system-ui;width:120px;padding:3px 7px;border:1.5px solid #123849;border-radius:7px;background:#fffaea;color:#123849;text-transform:uppercase}
.wantpage .kinds{display:flex;gap:4px;flex-wrap:wrap}.wantpage .kinds button{padding:1px 4px;width:40px;height:36px}.wantpage .kinds svg{width:30px;height:30px;display:block}
.wantpage .row{display:grid;grid-template-columns:74px 1fr;gap:2px 8px;align-items:center;padding:5px 0;border-bottom:1.5px solid #1238491c}
.wantpage .row b{font:700 15px Georgia,serif}.wantpage .row small{grid-column:2;color:#123849a6;font-weight:600;font-size:12px}
.wantpage .opts{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
.wantpage .opts button{padding:2px 8px;font-size:13px;display:inline-flex;align-items:center;gap:5px}
.wantpage .tin{width:24px;height:24px;padding:0!important;border-radius:50%!important;border:2px solid #123849!important}.wantpage .tin.on{outline:3px solid #ffb928;outline-offset:1px}.wantpage .tin.no{background:repeating-linear-gradient(45deg,#fffaea 0 4px,#d9cfae 4px 6px)}
.wantpage .next{grid-column:1/3;border-top:2px solid #123849;padding-top:9px;display:flex;gap:12px;align-items:center;font-weight:600;font-size:15px}
.wantpage .next span{flex:1}
/* its strip */
.wantstrip{width:206px;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column}
.wantstrip:hover{border-color:#ffb928}
.wantstrip .pic{height:96px;border-radius:9px 9px 0 0;background:radial-gradient(circle at 50% 70%,#fff,#dff3c8 60%,#bfe3a0);display:flex;justify-content:center;overflow:hidden}.wantstrip .pic img{height:112px;margin-top:-6px}
.wantstrip .tx{padding:5px 9px 8px;font-size:13px;line-height:1.3}.wantstrip .tx b{font:700 15px Georgia,serif;display:block}
/* two side by side */
.match{left:50%;top:50%;transform:translate(-50%,-50%);width:720px}
.match .two{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:2px 14px 6px}.match .one{border:2px solid #12384933;border-radius:10px;padding:6px 9px;background:#fffaea}
.match .one img{height:104px;display:block;margin:0 auto}
.match table{border-collapse:collapse;margin:0 14px 8px;width:calc(100% - 28px)}.match td{padding:3px 6px;border-top:1.5px solid #1238491c;font-weight:600;font-size:13px}
.match .four{display:inline-grid;grid-template-columns:repeat(4,1fr);gap:3px;width:100%}.match .four span{border:1.5px solid #12384933;border-radius:6px;padding:2px 5px;font-size:12px;text-align:center;background:#fffaea}.match .four .w{background:#ffe5a3;border-color:#123849}
.match .mates{display:flex;gap:5px;padding:0 14px 8px;flex-wrap:wrap}
.match .go{padding:0 14px 12px;display:flex;gap:10px;align-items:center;font-weight:600}
`

export const dots = (n: number): string => `<span class="dots" title="${n > 1 ? 'From both its parents' : 'From one of its parents'}"><i class="f"></i><i${n > 1 ? ' class="f"' : ''}></i></span>`
/** How much of the animal he wants somebody carries; nothing for one that carries none of it. */
export const nearHtml = (t: ReturnType<typeof towards>): string => (!t || (!t.it && t.has === 0) ? '' : `<span class="near${t.it ? ' it' : ''}" title="${t.it ? 'This is the one you drew' : 'What it has of the one you drew'}">${Array.from({ length: Math.max(1, t.of) }, (_, i) => `<i${t.it || i < t.has ? ' class="f"' : ''}></i>`).join('')}</span>`)

const img = (src: string | null, style = ''): string => (src ? `<img src="${src}" alt=""${style ? ` style="${style}"` : ''}>` : '')

/** One egg before the lamp: its shell, and who is in there as a shadow; temper is how hard it rocks. */
export function shellHtml(species: SpeciesId, genes: Genes, picture: Picture): string {
  const temper = shown(genes, 'temper').reduce((n, s) => n + (s.copy === 'fierce' ? s.n : -s.n), 0)
  return `<div class="shell" style="--r:${3 + 3 * temper + (temper < 0 ? 1.5 : 0)};animation-delay:-${(Object.keys(genes).length * 0.7) % 2.6}s"><b>${img(picture(species, genes), `--k:${1 + 0.14 * along(genes, 'size')}`)}</b></div>`
}

const listOf = (species: SpeciesId, genes: Genes, met: readonly Trait[]): string => rowsOf(species, genes, met).map((r) => `<li>${esc(r.text)}</li>`).join('') || '<li class="dim" style="color:#fff3d099">Like any other</li>'

/** The eggs of one clutch, to choose from. */
export function lampHtml(c: Clutch, met: readonly Trait[], want: Want | null, picture: Picture): string {
  const { lamp } = SAY_BREED, left = c.keep - c.kept.length, gone = c.eggs.length - c.keep
  return `<div class="hd"><h3>${esc(lamp.title(c.parents[0], c.parents[1]))}</h3><button class="x" data-b="shut" aria-label="Close">&#10005;</button></div>` +
    `<div class="eggs">${c.eggs.map((e, i) => { const kept = c.settled || c.kept.includes(i); return `<div class="e${kept ? ' kept' : ''}" ${c.settled ? '' : `data-b="keepEgg" data-clutch="${c.key}" data-egg="${i}"`}>${shellHtml(c.species, e.genes, picture)}<ul>${listOf(c.species, e.genes, met)}</ul>${nearHtml(towards(want, c.species, e.genes))}${c.settled ? '' : `<button>${kept ? 'Kept' : lamp.keep}</button>`}</div>` }).join('')}</div>` +
    `<div class="ft dim">${c.settled ? 'It hatches when it is ready.' : `${c.keep > 1 && left > 0 ? `${lamp.twice} ` : ''}${esc(lamp.others(money(eggPriceM(c.species)), gone))} ${lamp.waits}`}</div>`
}

const ARROW = { 1: '&#9650;', 0: '&#8211;', '-1': '&#9660;' } as const
export const figuresHtml = (rows: readonly Figure[], open: string | null): string =>
  `<div class="figs">${rows.map((f) => `<div class="f" data-b="why" data-v="${f.key}" title="${esc(f.why)}"><em class="${f.way === 0 ? '' : f.good ? 'good' : 'bad'}">${ARROW[f.way]}</em>${f.name}</div>`).join('')}</div>${open ? `<div class="why">${esc(rows.find((f) => f.key === open)?.why ?? '')}</div>` : ''}`

/** What an animal was born with, for its card: its traits in words with how many copies, and the five figures. */
export function bornHtml(species: SpeciesId, genes: Genes, met: readonly Trait[], want: Want | null, open: string | null): string {
  if (!met.length) return ''
  const rows = rowsOf(species, genes, met), t = nearHtml(towards(want, species, genes))
  return `<div class="born">${rows.map((r) => `<div class="t"><span>${esc(r.text)}</span>${dots(r.n)}</div>`).join('') || `<div class="t dim"><span>Like any other ${esc(animalName(species))}</span></div>`}${t ? `<div class="t"><span class="dim">Of the one you drew</span>${t}</div>` : ''}${figuresHtml(figuresOf(species, genes, isHunter(species), met), open)}</div>`
}

/** What one copy of each parent makes of a trait, in two or three words. */
const pairSays = (species: SpeciesId, t: Trait, p: Pair): string => {
  if (t === 'coat') return p[0] === null && p[1] === null ? 'plain' : p[0] === p[1] ? COPY_NAME[p[0]!] : `${p[0] ? COPY_NAME[p[0]] : 'plain'}, ${p[1] ? COPY_NAME[p[1]] : 'plain'} back`
  return shown({ [t]: p } as Genes, t).map((s) => copySays(species, s.copy, s.n)).join(', ') || 'as usual'
}
/** Two animals side by side: who they are, and of each trait the four equal chances of an egg. */
export function matchHtml(a: Owned, b: Owned, mates: readonly { readonly o: Owned; readonly now: boolean }[], met: readonly Trait[], want: Want | null, picture: Picture, paired: boolean): string {
  const one = (o: Owned): string => `<div class="one">${img(picture(o.species, o.genes, o.coat ?? null))}<b>${esc(o.name)}</b>${bornHtml(o.species, o.genes, met, want, null)}</div>`
  const rows = TRAITS.filter((t) => met.includes(t) && [...copiesOf(a.genes, t), ...copiesOf(b.genes, t)].some((c) => c !== null))
  const wanted = (t: Trait, p: Pair): boolean => !!want && want.species === a.species && want.genes[t] !== undefined && lacks(copiesOf(want.genes, t), p, t) === 0
  return `<div class="hd"><h3>${esc(a.name)} and ${esc(b.name)}</h3><button class="x" data-b="shut" aria-label="Close">&#10005;</button></div>` +
    (mates.length > 1 ? `<div class="mates"><span class="dim" style="align-self:center;font-weight:600">In sight of ${esc(a.name)}:</span>${mates.map((m) => `<button data-b="mate" data-id="${m.o.at.kind === 'pen' ? m.o.at.pen : ''}" class="${m.o === b ? 'on' : ''}">${esc(m.o.name)}${m.now ? ' &#9829;' : ''} ${nearHtml(towards(want, m.o.species, m.o.genes))}</button>`).join('')}</div>` : '') +
    `<div class="two">${one(a)}${one(b)}</div>` +
    `<table><tr><td class="dim" style="border:0">An egg</td><td class="dim" style="border:0">four chances, each as likely</td></tr>${rows.map((t) => `<tr><td>${TRAIT_NAME[t]}</td><td><div class="four">${chances(a.genes, b.genes, t).map((p) => `<span class="${wanted(t, p) ? 'w' : ''}">${esc(pairSays(a.species, t, p))}</span>`).join('')}</div></td></tr>`).join('') || '<tr><td></td><td class="dim">Two usual ones. Their eggs differ by luck alone.</td></tr>'}</table>` +
    `<div class="go">${paired ? '<span class="good">These two are a pair.</span>' : `<button class="on" data-b="pairUp">Put them together</button><span class="dim">Each leaves the mate it has.</span>`}</div>`
}

/** The page of the animal he wants: click its traits and it is drawn as it would be. */
export function wantHtml(d: Want, met: readonly Trait[], picture: Picture, pinned: boolean, step: Step | null, kinds: readonly SpeciesId[], open: string | null, lab: boolean): string {
  const { species, genes } = d
  const button = (t: Trait, copy: Copy, n: 0 | 1 | 2): string => {
    const own = ofItsKind(species, t).includes(copy) || t === 'coat'
    return `<button class="${n ? 'on' : ''}" data-b="copy" data-t="${t}" data-v="${copy}" title="${esc(cap(copySays(species, copy, 2)))}${own ? '' : '. Not of its kind: the laboratory writes it'}">${esc(COPY_NAME[copy])}${n ? dots(n) : ''}${own ? '' : ' <span title="The laboratory writes it">&#9879;</span>'}</button>`
  }
  const row = (t: Trait): string => {
    if (t === 'coat') {
      const p = genes.coat
      const tins = (side: 0 | 1): string => `<span class="dim" style="font-weight:600;font-size:12px;width:34px">${side ? 'back' : 'body'}</span><button class="tin no${p && p[side] === null ? ' on' : ''}" data-b="tin" data-side="${side}" data-v="" title="As nature made it"></button>${COPIES.coat.map((c) => `<button class="tin${p?.[side] === c ? ' on' : ''}" data-b="tin" data-side="${side}" data-v="${c}" style="background:${coatInk[c as Coat]}" title="${COPY_NAME[c]}"></button>`).join('')}`
      return `<div class="row"><b>${TRAIT_NAME[t]}</b><div><div class="opts">${tins(0)}</div><div class="opts" style="margin-top:5px">${tins(1)}${p ? '<button data-b="any" data-t="coat">any</button>' : ''}</div></div><small>${TRAIT_FOR[t]}</small></div>`
    }
    const all = (COPIES[t] as readonly Copy[]).filter((c) => lab || ofItsKind(species, t).includes(c))
    if (!all.length) return ''
    return `<div class="row"><b>${t === 'crown' ? cap(COPY_NAME[OWN_CROWN[species]]) : TRAIT_NAME[t]}</b><div class="opts"><button class="${genes[t] ? '' : 'on'}" data-b="any" data-t="${t}">any</button>${all.map((c) => { const s = shown(genes, t).find((x) => x.copy === c); return button(t, c, s?.n ?? 0) }).join('')}</div><small>${TRAIT_FOR[t]}</small></div>`
  }
  const rows = TRAITS.filter((t) => met.includes(t) || DRAWN.includes(t)).map(row).join('')
  const said = Object.keys(genes).length ? rowsOf(species, genes, TRAITS).map((r) => r.text).join('. ') : ''
  return `<div class="hd"><h3>The animal I want</h3><button class="x" data-b="shut" aria-label="Close">&#10005;</button></div><div class="in"><div><div class="pic">${img(picture(species, genes))}</div>` +
    `<div style="display:flex;gap:8px;align-items:center;margin:8px 0 6px"><input data-b="wantName" maxlength="8" value="${esc(d.name)}" aria-label="Its name" spellcheck="false"><span class="dim" style="font-weight:600;flex:1">${esc(cap(animalName(species)))}</span><button data-b="idea" title="Something nobody thought of">Another idea</button></div>` +
    `<div class="kinds">${kinds.map((s) => `<button data-b="kind" data-v="${s}" class="${s === species ? 'on' : ''}" title="${esc(cap(animalName(s)))}">${animalHead(s)}</button>`).join('')}</div><div style="margin-top:8px">${figuresHtml(figuresOf(species, genes, FB_SPECIES[species].tags.includes('hunter'), TRAITS), open)}</div></div>` +
    `<div>${rows}</div><div class="next"><span>${said ? `<div class="dim" style="font-size:13px">${esc(said)}.</div>` : ''}${step ? esc(stepSays(step, species, met)) : said ? '' : 'Click what it should be. A second click: only a little of it.'}</span>${said ? `<button class="on" data-b="pin">${pinned ? 'Pinned' : 'Pin it'}</button>` : ''}${pinned ? '<button data-b="unpin">Let it go</button>' : ''}</div></div>`
}

/** The strip at the window's edge: the animal he wants, and the next step to it. */
export const stripHtml = (w: Want, step: Step, met: readonly Trait[], picture: Picture): string =>
  `<div class="pic">${img(picture(w.species, w.genes))}</div><div class="tx"><b>${esc(w.name)}</b>${esc(stepSays(step, w.species, met, true))}</div>`

/** One click on a copy: all of it, then a little, then none. */
export function clicked(g: Genes, t: Trait, copy: Copy): Genes {
  const n = shown(g, t).find((s) => s.copy === copy)?.n ?? 0
  return withCopies(g, t, n === 0 ? [copy, copy] : n === 2 ? [copy, null] : [null, null])
}
export const tinned = (g: Genes, side: 0 | 1, tin: string): Genes => {
  const was = copiesOf(g, 'coat'), to = (tin || null) as Copy | null, pair: Pair = side ? [was[0], to] : [to, g.coat ? was[1] : to]
  return pair[0] === null && pair[1] === null ? withCopies(g, 'coat', [null, null]) : ({ ...g, coat: pair } as Genes)
}
export const pairsNow = (b: BroodReading, pen: number): number | null => b.parents.find((p) => p.pen === pen)?.mate ?? null
