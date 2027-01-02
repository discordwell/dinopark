/**
 * The pages of breeding (R290 to R293), HTML only: the eggs on the lamp, what an animal was born with on its card, two side
 * by side, the animal he wants, and its strip at the window's edge. What is chosen comes back by data-b and its fields
 * (breedGame.ts); no rule is here.
 */
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { COPIES, DRAWN, OWN_CROWN, TRAITS, along, copiesOf, count, eggsMay, givesOf, lacks, ofItsKind, shown, withCopies, type Copy, type Genes, type Pair, type Trait } from '../../core/data/genes.ts'
import type { Owned } from '../../core/areas/bred.ts'
import { towards, type HadBy, type Step } from '../../core/areas/goal.ts'
import { eggPriceM, isHunter, type BroodReading } from '../../core/areas/hatchery.ts'
import { orderPaysM, showsOf } from '../../core/areas/orders.ts'
import type { Buyer } from '../../core/areas/buyers.ts'
import type { Breed, Clutch, Jar, Kin, Order, Want } from '../../core/areas/state.ts'
import { BREED, type Asked } from '../../core/data/breeding.ts'
import { animalName } from '../../core/view/fbWords.ts'
import type { ArticleId } from '../../core/view/handbookIds.ts'
import { askMark } from '../bar/ask.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import { ANIMAL_PLURAL } from './areasWords.ts'
import { HATCHES, cap } from './broodWords.ts'
import { EGG } from './broodUi.ts'
import { HOW_SAYS, dealer, howHtml, leading, recipe, type HowNow } from './howTo.ts'
import { SAY_NURSE } from './nurseUi.ts'
import { COPY_NAME, ONLY_SO, ORDER_FROM, THROAT, SAY_BREED, SALE_SAYS, SAY_LAB, SAY_ORDER, TRAIT_FOR, TRAIT_NAME, WAY_SAYS, WHOM_SAYS, WISH_SAYS, askedSays, copySays, FIGURE_IS, figuresOf, jarSays, lookSays, nextEggs, rowsOf, stepSays, type Figure } from './breedWords.ts'

export type Picture = (species: SpeciesId, genes: Genes, coat?: string | null) => string | null

export const BREED_CSS = `
.breed{position:absolute;pointer-events:auto;background:var(--stock);border:2px solid #123849;border-radius:var(--b-round-key);box-shadow:3px 5px 0 #0326334d;color:#123849;font:14px/1.35 var(--b-type);z-index:6;user-select:none;-webkit-user-select:none}
.breed[hidden]{display:none}
/* Every page of it stands between the window's top and the bar with its news (window.ts --b-foot), however large the words are: with them at 150 % in a small window the plan at the book's foot and its last buttons lay under the bar, and its sides out of the window (2026-12-29). What is longer than that scrolls. */
.breed:not(.wantstrip){top:8px;bottom:calc(var(--b-foot,44px) + 8px);height:fit-content;max-width:calc(100cqw - 16px);max-height:calc(100cqh - var(--b-foot,44px) - 16px);margin-block:auto;box-sizing:border-box;overflow:hidden auto;scrollbar-width:thin}
/* Where the news stands on the bar (style.ts NARROW). Its own rule for that has the weight of window.ts's, which comes after it. */
@container page (max-width:1180px){.breed:not(.wantstrip){--b-foot:86px}}
.breed:is(.lampcard,.nursecard){margin-block:auto clamp(0px,calc(100cqh - 560px),60px)}
.breed:is(.lampcard,.nursecard,.match)>.hd{position:sticky;top:0;z-index:2;background:var(--stock)}
.ar .area .wish{background:var(--stock);color:#123849;font:700 13px/1.2 var(--b-type);padding:2px 10px 2px 3px;display:flex;flex-flow:row nowrap;align-items:center;gap:7px;white-space:nowrap;width:max-content}.ar .area .wish:hover{background:#ffe7a8}.ar .area .wish img{width:58px;height:42px;object-fit:cover;border-radius:var(--b-round-key);flex:none}
.lampcard .step{display:inline-block;font:700 12px/1.3 var(--b-type);color:#7a4a00;background:#ffe7a8;border-radius:var(--b-round-key);padding:0 6px;margin:3px 0}
.breed button{font:inherit;color:#123849;background:var(--b-paper);border:1.5px solid #12384933;border-radius:var(--b-round-key);cursor:pointer;padding:3px 9px;font-weight:700}
.breed button:hover:not(:disabled){border-color:#ffb928;background:#fff}.breed button:disabled{opacity:.42;cursor:default}
/* What is on has its ground and its ink from the window's own rule (window.ts STANDS_OUT), under the pointer too: a ground of its own here lay under the other's white ink, and "Sell Archie?" was white on yellow (2026-12-29). */
.breed button.on{border-color:#123849}
/* The question before a sale is dark on yellow in either look. */
.breed.breed.breed.breed.breed .who.sure,.breed.breed.breed.breed.breed .who.sure :is(b,small){background:#ffcf33;color:#13272f;opacity:1}
.breed .x{border:0;background:none;font-size:16px;padding:0 5px;margin-left:auto}
/* The "?" before it (bar/ask.ts) keeps to the right edge with it. */
.breed .b-ask.b-ask.b-ask{margin-left:auto}.breed .b-ask+.x{margin-left:0}
.breed .good{color:var(--good)}.breed .bad{color:var(--bad)}.breed .dim{color:var(--b-dim)}
.breed h3{margin:0;font:700 19px var(--b-type)}
.breed .hd{display:flex;align-items:center;gap:10px;padding:10px 14px 4px}
.dots{display:inline-flex;gap:2px;flex:none}.dots i{width:9px;height:9px;border-radius:50%;border:1.5px solid #123849;background:var(--b-paper)}.dots i.f{background:#123849}
.toward{display:inline-flex;gap:2px;align-items:center;flex:none}.toward i{width:8px;height:8px;transform:rotate(45deg);border:1.5px solid #123849;background:var(--b-paper)}.toward i.f{background:#ffb928}.toward.it i{background:#1fae5d}
/* the lamp */
.lampcard{left:50%;transform:translateX(-50%);width:640px}
.lampcard .eggs{display:flex;gap:10px;padding:4px 14px 6px;justify-content:center}
.lampcard .e{flex:1 1 0;max-width:200px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;padding:8px 6px 9px;border-radius:var(--b-round-key);background:#2a1f45;color:#fff3d0;border:2px solid #123849;cursor:pointer}
.lampcard .e:hover{outline:3px solid #ffb928}
.lampcard .e.kept{outline:4px solid #1fae5d}
.lampcard .e ul{list-style:none;margin:0;padding:0;font-size:13px;font-weight:600;line-height:1.3;min-height:36px}
.lampcard .e button{margin-top:auto}
.lampcard .ft{padding:0 14px 10px;font-size:13px}
.shell{position:relative;width:118px;height:140px;animation:rock 2.6s infinite;transform-origin:50% 88%}
/* Stout ones lie in a round egg, lean ones in a narrow one; a red throat and a belly that shines let the light through. */
.shell b{left:calc(var(--b,0)*1px);right:calc(var(--b,0)*1px)}
.shell i{position:absolute;border-radius:50%;mix-blend-mode:screen}
.shell i.red{left:46%;top:72%;width:26%;height:18%;background:radial-gradient(#ff2430,#ff243000 70%);mix-blend-mode:normal}
.shell i.pale{left:24%;top:58%;width:50%;height:32%;background:radial-gradient(#a9fff0,#a9fff000 72%);animation:shine 2.4s ease-in-out infinite alternate}
@keyframes shine{from{opacity:.35}to{opacity:1}}
.shell b{position:absolute;top:0;bottom:0;border-radius:50% 50% 50% 50%/62% 62% 40% 40%;background:radial-gradient(circle at 50% 62%,#fff8c9 0 18%,#ffd98a 46%,#f3a457 78%,#c96f3a);box-shadow:0 0 34px 8px #ffcf6a88,inset 0 0 0 2px #7a3d22;overflow:hidden}
.shell img{position:absolute;left:50%;top:55%;width:186px;transform:translate(-50%,-50%) rotate(-8deg);filter:brightness(.42) sepia(.9) saturate(2.2) hue-rotate(-18deg) blur(.6px);opacity:.82;mix-blend-mode:multiply}
@keyframes rock{0%,58%,100%{transform:rotate(0)}64%{transform:rotate(calc(var(--r)*1deg))}72%{transform:rotate(calc(var(--r)*-1deg))}80%{transform:rotate(calc(var(--r)*.6deg))}88%{transform:rotate(calc(var(--r)*-.3deg))}}
/* what it was born with */
.born{display:flex;flex-direction:column;gap:3px}
.born .t{display:flex;align-items:center;gap:6px;font-weight:600;font-size:13px}.born .t span:first-child{flex:1}
.figs{display:flex;gap:3px}
.figs .f{flex:1;text-align:center;font-size:11px;font-weight:700;border:1.5px solid #12384926;border-radius:var(--b-round-key);padding:2px 0 1px;cursor:help;white-space:nowrap;background:var(--b-paper)}
.figs .f em{display:block;font-style:normal;font-size:12px;line-height:1.05;height:13px;color:#12384966}.figs .f em.good{color:var(--good)}.figs .f em.bad{color:var(--bad)}
.why{font-size:12.5px;color:var(--b-dim);font-weight:600}
/* the animal he wants */
.book .in{display:grid;grid-template-columns:320px 1fr;gap:6px 16px}
.book .pic{position:relative;height:236px;border-radius:var(--b-round-key);border:2px solid #123849;background:radial-gradient(circle at 50% 66%,#fff 0,#dff3c8 55%,#bfe3a0);display:flex;align-items:center;justify-content:center;overflow:hidden}
.book .pic img{width:100%}
.book input{font:700 17px var(--b-type);width:120px;padding:3px 7px;border:1.5px solid #123849;border-radius:var(--b-round-key);background:var(--b-paper);color:#123849;text-transform:uppercase}
.kinds button{padding:1px 4px;width:40px;height:36px}.kinds svg{width:30px;height:30px;display:block}
.book .kinds{display:flex;gap:4px;flex-wrap:wrap}.book .kinds button{padding:1px 4px;width:40px;height:36px}.book .kinds svg{width:30px;height:30px;display:block}
.book .row{display:grid;grid-template-columns:74px 1fr;gap:2px 8px;align-items:center;padding:5px 0;border-bottom:1.5px solid #1238491c}
.book .row b{font:700 15px var(--b-type)}.book .row small{grid-column:2;color:var(--b-dim);font-weight:600;font-size:12px}
.book .opts{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
.book .opts button{padding:2px 8px;font-size:13px;display:inline-flex;align-items:center;gap:5px}
.book .tin{width:24px;height:24px;padding:0!important;border-radius:50%!important;border:2px solid #123849!important}.book .tin.on{outline:3px solid #ffb928;outline-offset:1px}.book .tin.no{background:repeating-linear-gradient(45deg,var(--b-paper) 0 4px,#d9cfae 4px 6px)}
.book .next{position:sticky;bottom:-18px;margin-bottom:-14px;padding-bottom:18px;background:var(--stock);grid-column:1/3;min-height:min(92px,16cqh);box-sizing:border-box;border-top:2px solid #123849;padding-top:9px;display:flex;gap:12px;align-items:center;font-weight:600;font-size:15px}
.book .next span{flex:1}.book .next button{flex:none;white-space:nowrap}.book .idea{position:absolute;right:8px;bottom:8px}
/* the book: its four pages under one row of tabs */
.breed .tabs{display:flex;gap:5px;padding:10px 14px 2px;align-items:center}.breed .tabs button{padding:5px 12px;font-size:14px}.breed .tabs em{font-style:normal;background:#1fae5d;color:#fff;border-radius:var(--b-round-key);padding:0 6px;font-size:12px;margin-left:4px}
.breed.book{left:50%;transform:translateX(-50%);width:760px;height:648px;overflow:hidden;display:flex;flex-direction:column}
/* The buyers' cards are what is on them, and the window is no higher than they are: its lower half had been empty (the look from outside, 2026-12-31). */
.breed.book:has(.board){height:fit-content}
.book .bd{flex:1;overflow:auto;padding:6px 14px 14px;scrollbar-width:thin}
.board{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-items:stretch}.board.four{grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.board.four .note{padding:14px 9px 11px}.board.four .note .like img{width:146px}.board.four .note .who{gap:4px;padding:3px 5px;font-size:13px}.board.four .note .who svg{width:22px;height:22px}.board.four .note .who small{font-size:11px}
.note{background:var(--b-paper);border:1.5px solid #12384933;border-radius:var(--b-round-key);box-shadow:2px 4px 0 #0326332e;padding:14px 12px 11px;display:flex;flex-direction:column;gap:7px;position:relative}
.note:nth-child(1){transform:rotate(-.7deg)}.note:nth-child(2){transform:rotate(.5deg)}.note:nth-child(3){transform:rotate(-.3deg)}
.note:before{content:'';position:absolute;left:50%;top:-6px;width:13px;height:13px;border-radius:50%;background:#ed4034;border:2px solid #123849}
.note h4{margin:0;font:700 16px var(--b-type);color:var(--b-dim)}.note q{font:600 14px/1.35 var(--b-type);quotes:none}
.note .like{flex:1;min-height:84px;display:flex;align-items:center;justify-content:center;overflow:hidden}.note .like img{width:172px;margin:-22px 0}
.note .want{font-weight:700;font-size:15px}.note .pay{font-weight:700}.note .go{margin-top:auto;display:flex;flex-direction:column;gap:5px}
.note .nay{align-self:center;background:none!important;border-color:transparent!important;font-weight:600;font-size:13px;color:var(--b-dim);text-decoration:underline;text-underline-offset:2px}.note .who{display:flex;align-items:center;gap:7px;text-align:left;width:100%;padding:3px 7px}.note .who svg{width:28px;height:28px;flex:none}.note .who span{flex:1;line-height:1.15}.note .who b{text-align:right;line-height:1.15}.note .who small{display:block;font-weight:600;color:var(--b-dim)}
.jars{display:flex;flex-wrap:wrap;gap:8px;background:#6953ce;border:2px solid #123849;border-radius:var(--b-round-key);padding:12px 10px 4px;box-shadow:inset 0 -9px 0 #40347f}
.jar{position:relative;width:74px;border:0!important;background:none!important;padding:0!important;display:flex;flex-direction:column;align-items:center;color:#fff!important;font-size:12px!important;line-height:1.15;margin-bottom:12px}
.jar>i{display:block;width:44px;height:52px;border:2px solid #123849;border-radius:7px 7px 12px 12px;background:linear-gradient(#ffffffcc 0 34%,var(--c) 34%);position:relative;box-shadow:inset 6px 0 0 #ffffff55}
.jar>i:before{content:'';position:absolute;left:5px;right:5px;top:-7px;height:8px;background:#ffb928;border:2px solid #123849;border-radius:var(--b-round-key)}
.jar.on>i{outline:3px solid #ffb928;outline-offset:2px}.jar>span{background:var(--stock);color:#123849;border-radius:var(--b-round-key);padding:1px 5px;margin-top:4px;font-weight:700}.jar .toward{position:absolute;right:12px;top:18px}.jar .toward i{width:11px;height:11px}
.lab2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px}
.lab2 .eggs{display:flex;gap:7px;flex-wrap:wrap}.lab2 .of{flex:1 1 100%;display:flex;align-items:center;gap:6px;font-weight:700}.lab2 .of svg{width:26px;height:24px}.lab2 .e{width:84px;text-align:center;background:#2a1f45;border:2px solid #123849;border-radius:var(--b-round-key);padding:6px 2px;cursor:pointer;color:#fff3d0;font-size:11.5px;font-weight:700}.lab2 .e.on{outline:3px solid #ffb928}.lab2 .e.no{opacity:.5}
/* What is pressed stays at the foot of the page while the rest goes along under it: in the largest words it lay below the edge (2026-12-29). */
.lab2 .turn>button,.note .go{position:sticky;bottom:0;z-index:1}.note .go{background:var(--b-paper)}.lab2 .turn>button{bottom:-6px}.lab2 .turn>button:after{content:'';position:absolute;inset:100% 0 -8px;background:var(--b-paper)}
.lab2 .shell{width:58px;height:69px;margin:0 auto 4px;animation:none}.lab2 .shell img{width:92px}.lab2 .shell b{left:calc(var(--b,0)*.5px);right:calc(var(--b,0)*.5px)}
.lab2 .turn{border:2px solid #12384933;border-radius:var(--b-round-key);background:var(--b-paper);padding:8px 10px;display:flex;flex-direction:column;gap:6px;min-height:170px}.lab2 .turn .two{display:flex;align-items:center;gap:4px;font-weight:700;font-size:20px}.lab2 .turn img{width:46%}.lab2 .turn .for{display:flex;align-items:center;gap:8px;padding-bottom:6px;border-bottom:1px solid var(--b-rule)}.lab2 .turn .for img{width:64px}.lab2 .step{font:700 13px/1.3 var(--b-type);color:#7a4a00;background:#ffe7a8;border-radius:var(--b-round-key);padding:0 6px}.lab2 .turn .done{align-self:center;background:#2a1f45;border:2px solid #123849;border-radius:var(--b-round-key);padding:9px 22px}.lab2 .done .shell{width:118px;height:140px;margin:0;animation:rock 2.6s infinite}.lab2 .turn .done .shell img{width:186px}.lab2 .done .shell b{left:calc(var(--b,0)*1px);right:calc(var(--b,0)*1px)}
.tree{position:relative}.tree svg.lines{position:absolute;inset:0;pointer-events:none}
.kin{position:absolute;width:88px;height:84px;padding:2px!important;text-align:center;font-size:12px!important;line-height:1.1;display:flex;flex-direction:column;align-items:center}.kin img,.kin .ic{height:56px;max-width:84px;object-fit:contain}.kin .ic svg{height:52px;width:52px}.kin.gone{opacity:.5}
.name3{display:flex;gap:10px;align-items:center;background:#ffe5a3;border:2px solid #123849;border-radius:var(--b-round-key);padding:7px 11px;margin-bottom:9px;font-weight:600}.name3 input{font:700 16px var(--b-type);width:110px;padding:2px 7px;border:1.5px solid #123849;border-radius:var(--b-round-key);background:var(--b-paper);text-transform:uppercase}
/* what he shows of it on the main screen: over the bar, at the right, as small as a sign; what it says lies over it and grows upward */
.breed.wantstrip{z-index:auto;border:0;border-radius:var(--b-round);box-shadow:var(--b-shade)}.wantstrip{right:8px;bottom:calc(var(--b-foot,44px) + 8px);width:212px;box-sizing:border-box;overflow:hidden;cursor:pointer}
@container page (max-width:1180px){.wantstrip{--b-foot:86px}}
.wantstrip .it{display:flex;align-items:center;gap:8px;font:600 13px/1.25 var(--b-type)}.wantstrip .it b{display:block;font:700 15px/1.2 var(--b-type)}
.wantstrip .pic{flex:none;width:66px;height:46px;display:flex;justify-content:center;overflow:hidden;background:radial-gradient(circle at 50% 70%,#fff,#dff3c8 60%,#bfe3a0)}.wantstrip .pic img{height:58px;margin-top:-5px}
.wantstrip .nigh{display:flex;gap:6px;align-items:center;font-size:12.5px;color:var(--b-dim)}
.wantstrip .say{padding:7px 10px;font:500 13px/1.35 var(--b-type);border-bottom:1px solid var(--b-rule)}.wantstrip .say>div{margin-top:5px}.wantstrip:not(.new):not(:hover) .say{display:none}
/* a name that leads to whom it names, and how each thing he chose is had */
.breed.breed.breed.breed button.to{display:inline;min-height:0;padding:0 1px;border:0;background:none;box-shadow:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:2px}.breed.breed.breed.breed button.to:hover{color:var(--b-act-on)}
/* Room for them is kept, and for the dots on what he has chosen: they lie at the button's foot and make it no wider. */
.book .row .under{grid-column:2;min-height:19px}.book .row .under.two{min-height:38px}.book .row .under small{display:block}.book .row .under:not(.two) small.how{display:inline;margin-right:10px}
.breed.breed.breed.breed.book .row .opts button:not(.tin){position:relative;padding:3px 9px 7px;min-height:32px}.book .row .opts button .dots{position:absolute;left:50%;bottom:3px;transform:translateX(-50%)}.book .row .opts button .dots i{width:5px;height:5px;border-width:1px}
.book .row small.how{color:var(--b-ink,#123849);font-size:12.5px;line-height:19px}.book .row small.how b{font:700 12.5px var(--b-type);margin-right:3px}.breed.breed.breed.breed .how button:not(.to){min-height:0;padding:1px 8px;font-size:12px}
/* two side by side */
.match{left:50%;transform:translateX(-50%);width:720px}
.match .two{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:2px 14px 6px}.match .one{border:2px solid #12384933;border-radius:var(--b-round-key);padding:6px 9px;background:var(--b-paper)}
.match .one img{height:104px;display:block;margin:0 auto}
.match table{border-collapse:collapse;margin:0 14px 8px;width:calc(100% - 28px)}.match td{padding:3px 6px;border-top:1.5px solid #1238491c;font-weight:600;font-size:13px}
.match .four{display:inline-grid;grid-template-columns:repeat(4,1fr);gap:3px;width:100%}.match .four span{border:1.5px solid #12384933;border-radius:var(--b-round-key);padding:2px 5px;font-size:12px;text-align:center;background:var(--b-paper)}.match .four .w{background:#ffe5a3;border-color:#123849}
.match .mates{display:flex;gap:5px;padding:0 14px 8px;flex-wrap:wrap}
.match .go{padding:0 14px 12px;display:flex;gap:10px;align-items:center;font-weight:600}
`

export const dots = (n: number): string => `<span class="dots" title="${n > 1 ? 'Full: from both parents' : 'Weak: from one parent'}"><i class="f"></i><i${n > 1 ? ' class="f"' : ''}></i></span>`
/** How much of the animal he wants somebody carries; nothing for one that carries none of it. */
export const nearHtml = (t: ReturnType<typeof towards>): string => (!t || (!t.it && t.has === 0) ? '' : `<span class="toward${t.it ? ' it' : ''}" title="${t.it ? 'Matches your design' : 'How close to your design'}">${Array.from({ length: Math.max(1, t.of) }, (_, i) => `<i${t.it || i < t.has ? ' class="f"' : ''}></i>`).join('')}</span>`)

const img = (src: string | null, style = ''): string => (src ? `<img src="${src}" alt=""${style ? ` style="${style}"` : ''}>` : '')

/** One egg before the lamp: its shell, and who is in there as a shadow; temper is how hard it rocks. */
export function shellHtml(species: SpeciesId, genes: Genes, picture: Picture): string {
  const temper = shown(genes, 'temper').reduce((n, s) => n + (s.copy === 'fierce' ? s.n : -s.n), 0)
  const red = count(genes, 'brood', 'red'), pale = count(genes, 'glow', 'pale')
  return `<div class="shell" style="--r:${3 + 3 * temper + (temper < 0 ? 1.5 : 0)};--b:${-4.5 * along(genes, 'build') + 3};animation-delay:-${(Object.keys(genes).length * 0.7) % 2.6}s"><b>${img(picture(species, genes))}${red ? `<i class="red" style="opacity:${red * 0.45}"></i>` : ''}${pale ? `<i class="pale" style="scale:${0.6 + 0.2 * pale}"></i>` : ''}</b></div>`
}

/** `why`: with what a throat is good for, where he chooses. */
const listOf = (species: SpeciesId, genes: Genes, met: readonly Trait[], why = false): string => rowsOf(species, genes, met).map((r) => `<li>${esc(why && r.trait === 'brood' ? THROAT[r.n > 1 ? 1 : 0] : r.text)}</li>`).join('') || '<li class="dim" style="color:#fff3d099">Nothing special</li>'

/** The eggs of one clutch, to choose from. */
/** `told`: what he has told the nurse stands, and whether she called him for this clutch; null: she calls for every one. `button`: the way to tell her. */
/** `month`: that in which it hatches, by its name; or, while he has not chosen, in which the nurse does it for him. */
export function lampHtml(area: string, c: Clutch, met: readonly Trait[], want: Want | null, picture: Picture, month: string, told: { readonly called: boolean } | null = null, button = ''): string {
  const { lamp } = SAY_BREED, left = c.keep - c.kept.length, gone = c.eggs.length - c.keep
  // What shines through a shell has its word under it, met before or not: a red light with none was "the red eye in one egg", and never understood (day-5, D259).
  const named = [...met, ...(['brood', 'glow'] as const).filter((t) => !met.includes(t) && c.eggs.some((e) => shown(e.genes, t).length > 0))]
  // Of three, the one that is nearest to the animal he drew says so in words; the others have its marks beside them.
  const near = c.eggs.map((e) => { const t = towards(want, c.species, e.genes); return t?.it ? Infinity : t?.has ?? 0 }), most = Math.max(...near)
  return `<div class="hd"><h3>${esc(lamp.title(c.parents[0], c.parents[1]))}</h3><button class="x" data-b="shut" aria-label="Close">&#10005;</button></div>` +
    `<div class="eggs">${c.eggs.map((e, i) => { const kept = c.settled || c.kept.includes(i); return `<div class="e${kept ? ' kept' : ''}" data-hear="${area}:${c.key}:${i}" ${c.settled ? '' : `data-b="keepEgg" data-clutch="${c.key}" data-egg="${i}"`}>${shellHtml(c.species, e.genes, picture)}<ul>${listOf(c.species, e.genes, named, true)}</ul>${nearHtml(towards(want, c.species, e.genes))}${most > 0 && near.indexOf(most) === i ? `<div><span class="step">${esc(SALE_SAYS.step(most === Infinity))}</span></div>` : told && c.news?.some((n) => n.egg === i) ? `<div><span class="step">${esc(SAY_NURSE.unseen)}</span></div>` : ''}${c.settled ? '' : `<button>${kept ? 'Kept' : lamp.keep}</button>`}</div>` }).join('')}</div>` +
    `<div class="ft dim"><span>${c.settled ? `${HATCHES(month)}.` : told && !told.called ? esc(SAY_NURSE.others(money(eggPriceM(c.species)))) : `${c.keep > 1 && left > 0 ? `${lamp.twice} ` : ''}${esc(lamp.others(money(eggPriceM(c.species)), gone))} ${lamp.waits(month)}`}</span>${button}</div>`
}

const ARROW = { 1: '&#9650;', 0: '&#8211;', '-1': '&#9660;' } as const
export const figuresHtml = (rows: readonly Figure[], open: string | null): string =>
  `<div class="figs">${rows.map((f) => `<div class="f" data-b="why" data-v="${f.key}" title="${esc(FIGURE_IS(f))}"><em class="${f.way === 0 ? '' : f.good ? 'good' : 'bad'}">${ARROW[f.way]}</em>${f.name}</div>`).join('')}</div>${((f) => (f ? `<div class="why">${esc(f.why)}</div>` : ''))(rows.find((f) => f.key === open))}`

/** What an animal was born with, for its card: its traits in words with how many copies, and the five figures. */
export function bornHtml(species: SpeciesId, genes: Genes, met: readonly Trait[], want: Want | null, open: string | null, breed?: string): string {
  if (!met.length) return ''
  const rows = rowsOf(species, genes, met), t = nearHtml(towards(want, species, genes))
  return `<div class="born">${breed ? `<div class="t" style="font:700 15px var(--b-type)"><span>${esc(breed)}</span></div>` : ''}${rows.map((r) => `<div class="t"><span>${esc(r.text)}</span>${dots(r.n)}</div>`).join('') || `<div class="t dim"><span>Nothing special</span></div>`}${t ? `<div class="t"><span class="dim">Your design</span>${t}</div>` : ''}${figuresHtml(figuresOf(species, genes, isHunter(species)), open)}</div>`
}

/** What one copy of each parent makes of a trait, in two or three words. */
const pairSays = (species: SpeciesId, t: Trait, p: Pair): string => {
  if (t === 'coat') return p[0] === null && p[1] === null ? 'plain' : p[0] === p[1] ? COPY_NAME[p[0]!] : `${p[0] ? COPY_NAME[p[0]] : 'plain'}, ${p[1] ? COPY_NAME[p[1]] : 'plain'} back`
  return shown({ [t]: p } as Genes, t).map((s) => copySays(species, s.copy, s.n)).join(', ') || 'normal'
}
/** What a nudged clutch shows: fully where both parents have the copy to give, else a little. */
const nudgeSays = (a: Owned, b: Owned, [t, c]: Asked): string => (t === 'coat' ? `some ${COPY_NAME[c]}` : copySays(a.species, c, [a, b].every((o) => copiesOf(o.genes, t).includes(c)) ? 2 : 1))
/** Two animals side by side: who they are, and of each trait the four equal chances of an egg. */
export function matchHtml(a: Owned, b: Owned, mates: readonly { readonly o: Owned; readonly now: boolean }[], met: readonly Trait[], want: Want | null, picture: Picture, paired: boolean, lab: { readonly nudge: Asked | null; readonly may: readonly Asked[]; readonly priceM: number; readonly affordable: boolean } | null, rest = '', no: string | null = null): string {
  // Its name leads to it, as in the family: from the list this page is one press, and the animal the next.
  const one = (o: Owned): string => `<div class="one">${img(picture(o.species, o.genes, o.coat ?? null))}<button data-b="fly" data-at='${JSON.stringify(o.at)}' title="Go to ${esc(o.name)}">${esc(o.name)}</button>${bornHtml(o.species, o.genes, met, want, null)}</div>`
  const rows = TRAITS.filter((t) => met.includes(t) && [...copiesOf(givesOf(a), t), ...copiesOf(givesOf(b), t)].some((c) => c !== null))
  const wanted = (t: Trait, p: Pair): boolean => !!want && want.species === a.species && want.genes[t] !== undefined && lacks(copiesOf(want.genes, t), p, t) === 0
  return `<div class="hd"><h3>${esc(a.name)} and ${esc(b.name)}</h3>${askMark('traits')}<button class="x" data-b="shut" aria-label="Close">&#10005;</button></div>` +
    (mates.length > 1 ? `<div class="mates"><span class="dim" style="align-self:center;font-weight:600">${esc(a.name)} can pair with:</span>${mates.map((m) => `<button data-b="mate" data-id="${m.o.at.kind === 'pen' ? m.o.at.pen : ''}" class="${m.o === b ? 'on' : ''}">${esc(m.o.name)}${m.now ? ' &#9829;' : ''} ${nearHtml(towards(want, m.o.species, m.o.genes))}</button>`).join('')}</div>` : '') +
    `<div class="two">${one(a)}${one(b)}</div>` +
    `<table><tr><td style="border:0"></td><td class="dim" style="border:0">Each egg gets one at random</td></tr>${rows.map((t) => `<tr><td>${TRAIT_NAME[t]}</td><td><div class="four">${eggsMay(givesOf(a), givesOf(b), t).map((p) => `<span class="${wanted(t, p) ? 'w' : ''}">${esc(pairSays(a.species, t, p))}</span>`).join('')}</div>${paired && lab && !lab.nudge ? lab.may.filter((w) => w[0] === t).map((w) => `<button style="font-size:12px;padding:1px 7px;margin:4px 4px 0 0" data-b="nudge" data-t="${w[0]}" data-v="${w[1]}" ${lab.affordable ? '' : unpaid(lab.priceM)} title="The lab does it once">${want?.species === a.species && copiesOf(want.genes, w[0]).includes(w[1]) ? '<b class="toward"><i class="f"></i></b> ' : ''}${esc(nextEggs(nudgeSays(a, b, w)))}: ${money(lab.priceM)}</button>`).join('') : ''}${lab?.nudge?.[0] === t ? `<div class="good" style="font-size:12px;margin-top:3px">${esc(SAY_LAB.nudge(nudgeSays(a, b, lab.nudge)))}</div>` : ''}</td></tr>`).join('') || '<tr><td></td><td class="dim">Nothing special to pass on.</td></tr>'}</table>` +
    `<div class="go">${paired ? `<span class="good">Already a pair.</span>${rest}` : no !== null ? `<span class="bad">${esc(no)}</span>` : `<button class="on" data-b="pairUp">${WAY_SAYS.together}</button><span class="dim">Ends any other pairing.</span>`}</div>`
}

/** What is missing before anything else can be done, and is of its kind by nature: the dealer looks for one. */
const askButton = (species: SpeciesId, s: Step | null, cashM: number): string => {
  const m = s?.kind === 'missing' ? s.what : null
  // One of his own kind that has it; or, for what another kind lends, one of those, till there are two.
  const donor = m?.donor && m.donor.have.length < 2 ? m.donor : null, whose = m?.from === 'kind' ? species : donor?.from === 'kind' ? donor.species : null
  if (donor && donor.from !== 'kind') return `<div class="dim">${donor.from === 'sale' ? `Buy the ${esc(animalName(donor.species).toLowerCase())} for sale.` : `${esc(cap(animalName(donor.species)))} ${HOW_SAYS.sent}.`}</div>`
  return m && whose ? dealer(whose, m, cashM) : ''
}
/** Traits that have two lines under them: the color of the body and of the back, and what only the lab can add, which wants its sample first. */
const TWO_LINES: ReadonlySet<Trait> = new Set(['coat', 'marking', 'crown'])
/** The page of the animal he wants: click its traits and it is drawn as it would be. `may`: what one of the kind can have; `hall`: the laboratory is ours. */
export function wantHtml(d: Want, met: readonly Trait[], picture: Picture, pinned: boolean, step: Step | null, kinds: readonly SpeciesId[], open: string | null, may: (what: Asked) => boolean, now: HowNow, had: readonly HadBy[], days = '', nest = '', way = ''): string {
  const { species, genes } = d, lead = leading()
  /** What it is for, or once he has chosen it how it is had: in a room that is there before he chooses, so that nothing on the page moves when he does. Two of three clicks had missed (2026-12-29). */
  const under = (t: Trait): string => `<div class="under${TWO_LINES.has(t) ? ' two' : ''}">${howHtml(species, t, had, now) || (TRAIT_FOR[t] ? `<small>${TRAIT_FOR[t]}</small>` : '')}</div>`
  const button = (t: Trait, copy: Copy, n: 0 | 1 | 2): string => {
    const own = ofItsKind(species, t).includes(copy) || t === 'coat'
    return `<button class="${n ? 'on' : ''}" data-b="copy" data-t="${t}" data-v="${copy}" title="${esc(cap(copySays(species, copy, 2)))}${own ? '' : '. Only the lab can add this'}">${esc(COPY_NAME[copy])}${n ? dots(n) : ''}${own ? '' : ' <span title="Only the lab can add this">&#9879;</span>'}</button>`
  }
  const row = (t: Trait): string => {
    if (t === 'coat') {
      const p = genes.coat
      const tins = (side: 0 | 1): string => `<span class="dim" style="font-weight:600;font-size:12px;width:34px">${side ? 'back' : 'body'}</span><button class="tin no${p && p[side] === null ? ' on' : ''}" data-b="tin" data-side="${side}" data-v="" title="Natural color"></button>${COPIES.coat.map((c) => `<button class="tin${p?.[side] === c ? ' on' : ''}" data-b="tin" data-side="${side}" data-v="${c}" style="background:${coatInk[c as Coat]}" title="${COPY_NAME[c]}"></button>`).join('')}`
      return `<div class="row"><b>${TRAIT_NAME[t]}</b><div><div class="opts">${tins(0)}</div><div class="opts" style="margin-top:5px">${tins(1)}<button data-b="any" data-t="coat"${p ? '' : ' style="visibility:hidden"'}>any</button></div></div>${under(t)}</div>`
    }
    const all = (COPIES[t] as readonly Copy[]).filter((c) => may([t, c]) || copiesOf(genes, t).includes(c))
    if (!all.length) return ''
    return `<div class="row"><b>${t === 'crown' ? cap(COPY_NAME[OWN_CROWN[species]]) : TRAIT_NAME[t]}</b><div class="opts"><button class="${genes[t] ? '' : 'on'}" data-b="any" data-t="${t}">any</button>${all.map((c) => { const s = shown(genes, t).find((x) => x.copy === c); return button(t, c, s?.n ?? 0) }).join('')}</div>${under(t)}</div>`
  }
  const rows = TRAITS.filter((t) => met.includes(t) || DRAWN.includes(t)).map(row).join('')
  const said = Object.keys(genes).length > 0, plan = step && recipe(step, species, now.hall, had, lead.named), later = [...(plan?.then ?? []), ...(days ? [days] : [])]
  return `<div class="in"><div><div class="pic">${img(picture(species, genes))}<button class="idea" data-b="idea">Random</button></div>` +
    `<div style="display:flex;gap:8px;align-items:center;margin:8px 0 6px"><input data-b="wantName" maxlength="8" value="${esc(d.name)}" aria-label="Its name" spellcheck="false"><span class="dim" style="font-weight:600;flex:1">${esc(cap(animalName(species)))}</span></div>` +
    `<div class="kinds">${kinds.map((s) => `<button data-b="kind" data-v="${s}" class="${s === species ? 'on' : ''}" title="${esc(cap(animalName(s)))}">${animalHead(s)}</button>`).join('')}</div><div style="margin-top:8px">${figuresHtml(figuresOf(species, genes, isHunter(species)), open)}</div></div>` +
    `<div>${rows}</div><div class="next"><span>${step ? `${nest ? `<b>${esc(nest)}</b> ` : ''}${lead.html(plan!.now)}${later.length ? ` <button data-b="why" data-v="later" aria-expanded="${open === 'later'}">${WISH_SAYS.later} ${open === 'later' ? '&#9652;' : '&#9662;'}</button>${open === 'later' ? later.map((l) => `<div>${lead.html(l)}</div>`).join('') : ''}` : ''}${way}` : said ? '' : 'Click a trait, and again for less.'}</span>${said ? pinned ? '<button data-b="unpin">Hide design from main screen</button>' : '<button class="on" data-b="pin">Show design on main screen</button>' : ''}</div></div>`
}

/** On his breeding zone's sign: the animal he breeds toward, once there is one. */
export const wishSignHtml = (w: Want | null, picture: Picture): string => (w ? `<button class="wish has" data-b="want" title="${esc(w.name)}">${img(picture(w.species, w.genes))}<span>${esc(w.name)}</span></button>` : '')
/** The way to the book's first page, where he breeds: the animal he has chosen, or that he may choose one. */
export const goalHtml = (w: Want | null, picture: Picture): string => `${w ? `<div class="sub">${WISH_SAYS.toward}</div>` : ''}<button class="brood" data-b="want"><div class="ic">${w ? img(picture(w.species, w.genes)) : EGG}</div><span>${esc(w ? w.name : WISH_SAYS.choose)}</span></button>`

/**
 * What "Show design on main screen" shows (it had been hidden since the page has one bar, and the button did nothing that was to be seen: 2026-12-29): the animal's picture and name at the
 * foot of the page, and over them the next step to it, while that is new or the pointer is there. A press opens its page.
 */
export function stripHtml(w: Want, step: Step, picture: Picture, hall: boolean, hand: number, way = '', near: { readonly name: string; readonly t: NonNullable<ReturnType<typeof towards>> } | null = null, nest = ''): string {
  const ask = askButton(w.species, step, hand), lead = leading(), { wants, now } = stepSays(step, w.species, hall, lead.named)
  return `<div class="say" data-b="want">${nest ? `<b>${esc(nest)}</b> ` : ''}${lead.html([wants, now].filter(Boolean).join(' '))}${way}${ask ? `<div>${ask}</div>` : ''}</div>` +
    `<div class="it" data-b="want"><div class="pic">${img(picture(w.species, w.genes))}</div><div><b>${esc(w.name)}</b>${near ? `<span class="nigh">${esc(near.name)} ${nearHtml(near.t)}</span>` : ''}</div></div>`
}

/** One click on a copy: all of it, then a little, then none. */
export function clicked(g: Genes, t: Trait, copy: Copy): Genes {
  const n = shown(g, t).find((s) => s.copy === copy)?.n ?? 0
  return withCopies(g, t, n === 0 ? [copy, copy] : n === 2 ? [copy, null] : [null, null])
}
export const tinned = (g: Genes, side: 0 | 1, tin: string): Genes => {
  const was = copiesOf(g, 'coat'), to = (tin || null) as Copy | null, pair: Pair = side ? [was[0], to] : [to, g.coat ? was[1] : to]
  return pair[0] === null && pair[1] === null ? withCopies(g, 'coat', [null, null]) : ({ ...g, coat: pair } as Genes)
}
/** What the "?" of a page opens of the handbook. */
const ARTICLE: Readonly<Partial<Record<Tab, ArticleId>>> = { want: 'traits', orders: 'lab-dealer-and-buyers', lab: 'lab-dealer-and-buyers' }
/** The pages of the book, a tab each from the time there is something on it. The page stands still whatever is clicked. */
export type Tab = 'want' | 'orders' | 'lab' | 'family' | 'wall'
export const TAB: Readonly<Record<Tab, string>> = { want: 'Design an animal', orders: 'Sell animals', lab: 'Lab', family: 'Family tree', wall: 'Pictures' }
/** On its tab and on the inbox's button alike. The buyers are all who stand on that page: "Orders to fill: 1" stood over three of them, and of "Animal orders: 1 ready" nobody could tell who buys (42, 43, 48 to 60 of the strangers' pictures, 2026-12-29). */
export const tabSays = (tab: Tab, n: number): string => (tab === 'orders' && n ? `${TAB.orders}: ${n} ${n === 1 ? 'buyer' : 'buyers'}` : TAB[tab])
/** What stands beside it as a bare number. */
export const tabCounts = (tab: Tab, n: number): number => (tab === 'orders' ? 0 : n)
export const bookHtml = (tab: Tab, tabs: readonly { readonly tab: Tab; readonly n: number }[], body: string): string =>
  `<div class="tabs">${tabs.map((t) => `<button data-b="page" data-v="${t.tab}" class="${t.tab === tab ? 'on' : ''}">${tabSays(t.tab, t.n)}${tabCounts(t.tab, t.n) ? `<em>${t.n}</em>` : ''}</button>`).join('')}${ARTICLE[tab] ? askMark(ARTICLE[tab]) : ''}<button class="x" data-b="shut" aria-label="Close">&#10005;</button></div><div class="bd">${body}</div>`

/** The board: each order with who would do for it, and what it would bring now; `picture`: one like what is asked for, as he would draw it. */
export function ordersHtml(rows: readonly { readonly o: Order; readonly picture: string | null; /** The animal he has drawn, by its name, where it would do. */ readonly drawn: string | null; /** One that has it all and is not offered, for it is his own (core/areas/orders.ts keptBack). */ readonly kept: string | null; readonly who: readonly { readonly who: Owned; readonly paysM: number; readonly share: number }[] }[], sure: string | null): string {
  if (!rows.length) return `<div class="dim" style="padding:30px;text-align:center;font-weight:600">${SAY_ORDER.empty}</div>`
  return `<div class="board${rows.length > 3 ? ' four' : ''}">${rows.map(({ o, who, picture, drawn, kept }) => {
    const kind = o.whom === 'any' || o.whom === 'hunter' || o.whom === 'grazer' ? 'triceratops' : o.whom, full = orderPaysM(o)
    return `<div class="note"><h4>${esc(ORDER_FROM[o.id]!)}</h4><div class="want">${esc(WHOM_SAYS(o.whom))}: ${esc(askedSays(kind, o.wants))}.</div>${who.length && !o.gives ? '' : `<div class="pay good">${o.gives ? 'Pays a DNA sample extra' : esc(SAY_ORDER.over(money(full)))}</div>`}<div class="like">${img(picture)}</div><div class="go">${drawn && !who.some((w) => w.share === 1) ? `<button data-b="page" data-v="want">${esc(SAY_ORDER.drawn(drawn))}</button>` : ''}${who.length ? who.slice(0, 3).map((w) => { const at = JSON.stringify(w.who.at), key = `${o.key}:${at}`; return `<button class="who${sure === key ? ' sure' : ''}" data-b="send" data-order="${o.key}" data-at='${at}'>${animalHead(w.who.species, w.who.coat ?? null)}<span>${sure === key ? `Sell ${esc(w.who.name)}?` : esc(w.who.name)}${w.share < 1 ? `<small>${esc(ONLY_SO(w.who.species, o.wants.filter((a) => showsOf(w.who.genes, a) < 2)))}</small>` : ''}</span><b class="good">+${money(w.paysM)}<small>${esc(SAY_ORDER.extra(money(orderPaysM(o, w.share))))}</small></b></button>` }).join('') : drawn ? '' : `<button data-b="wantThis" data-order="${o.key}">Breed one</button>`}${kept && !who.some((w) => w.share === 1) ? `<div class="dim" style="font-size:12.5px">${esc(SAY_ORDER.kept(kept))}</div>` : ''}<button class="nay" data-b="noOrder" data-order="${o.key}">${esc(SAY_ORDER.no)}</button></div></div>`
  }).join('')}</div>`
}

/** On the card of one of his: whoever pays most for it, where that is more than its own sale brings. `sure`: the button that waits for its second press, by the board's key. */
export function buyerHtml({ order, who, paysM }: Buyer, sure: string | null): string {
  const at = JSON.stringify(who.at), asks = sure === `${order.key}:${at}`, says = SAY_ORDER.sellTo(ORDER_FROM[order.id]!)
  return `<button class="wide${asks ? ' sure' : ''}" data-b="send" data-order="${order.key}" data-at='${at}'>${esc(asks ? `${says}?` : says)}<span class="pr">+${money(paysM)}</span></button>`
}

const JAR_INK:Readonly<Partial<Record<Copy, string>>> = { ...coatInk, stripes: '#ff8c0b', spots: '#ac44b7', back: '#2b3f55', mask: '#40347f', crest: '#ed4034', horns: '#c98a4f', frill: '#15d4b0', plates: '#ff383e', ruff: '#ffd211', high: '#9fe7ff', deep: '#0875ed', gentle: '#b6de60', fierce: '#ed4034', small: '#ffd9ec', big: '#258cf6', lean: '#ffe09a', stout: '#a4552d', red: '#ff5a5f', pale: '#e8ffb0' }
export interface LabNow {
  readonly has: boolean
  readonly jars: readonly Jar[]
  readonly jar: Asked | null
  readonly eggs: readonly { readonly area: string; readonly clutch: Clutch; readonly egg: number }[]
  readonly on: { readonly area: string; readonly clutch: Clutch; readonly egg: number } | null
  /** The egg just written in, till he takes another jar or egg. */
  readonly wrote: LabNow['on']
  /** The egg chosen as it would be, its price, the days it lies then, and whether the money is there. */
  readonly after: { readonly genes: Genes; readonly priceM: number; readonly days: number; readonly affordable: boolean } | null
}
/** `it`: the design it was opened from, which is named over what is chosen; its egg is chosen already (goal.ts eggFor). */
export function labHtml(l: LabNow, met: readonly Trait[], picture: Picture, curled: Picture, want: Want | null, it: Want | null = null): string {
  // What the animal he wants is still without is marked on its jar.
  const asks = (j: Jar): boolean => !!want && copiesOf(want.genes, j.trait).includes(j.copy)
  const shelf = l.jars.map((j) => `<button class="jar${l.jar?.[1] === j.copy ? ' on' : ''}" data-b="jar" data-t="${j.trait}" data-v="${j.copy}" ${j.of ? `title="From ${esc(j.of)}"` : ''}><i style="--c:${JAR_INK[j.copy] ?? '#fff'}"></i><span>${esc(jarSays(j.copy))}</span>${asks(j) ? '<b class="toward" title="In your design"><i class="f"></i></b>' : ''}</button>`).join('')
  // By whose they are: of three eggs nobody could tell the kind, nor whether they were any use to what he drew (2026-12-29).
  const eggs = l.eggs.map((e, i) => { const g = e.clutch.eggs[e.egg]!, on = l.on?.clutch === e.clutch && l.on.egg === e.egg; return `${i > 0 && l.eggs[i - 1]!.clutch === e.clutch ? '' : `<div class="of">${animalHead(e.clutch.species)}${esc(e.clutch.parents[0])} and ${esc(e.clutch.parents[1])}’s</div>`}<div class="e${on ? ' on' : ''}${g.wrote ? ' no' : ''}" data-hear="${e.area}:${e.clutch.key}:${e.egg}" ${g.wrote ? `title="${SAY_LAB.one}"` : `data-b="labEgg" data-area="${e.area}" data-clutch="${e.clutch.key}" data-egg="${e.egg}"`}>${shellHtml(e.clutch.species, g.genes, curled)}${esc(rowsOf(e.clutch.species, g.genes, met).slice(0, 2).map((r, n) => (n ? r.text.charAt(0).toLowerCase() + r.text.slice(1) : r.text)).join(', ') || 'Nothing special')}${g.wrote ? `<span class="dim" style="display:block">${SAY_LAB.had}</span>` : ''}${nearHtml(towards(want, e.clutch.species, g.genes))}</div>` }).join('')
  const a = l.after, before = l.on ? l.on.clutch.eggs[l.on.egg]!.genes : null
  const w = l.wrote, now = w?.clutch.eggs[w.egg]!.genes
  const turn = w && now ? `<div class="done" data-hear="${w.area}:${w.clutch.key}:${w.egg}">${shellHtml(w.clutch.species, now, curled)}</div><div>${nearHtml(towards(want, w.clutch.species, now))}${towards(want, w.clutch.species, now)?.it ? ` <b class="step">${esc(SALE_SAYS.step(true))}</b> ` : ' '}${esc(lookSays(w.clutch.species, now, met))}. ${SAY_LAB.done(Math.max(1, Math.ceil(w.clutch.needs - w.clutch.days)))}</div>`
    : !l.jar ? '<div class="dim">Pick a DNA sample.</div>' : !l.on || !before ? `<div class="dim">${l.eggs.length ? 'Pick an egg.' : SAY_LAB.noEggs}</div>`
    : a ? `<div class="two">${img(picture(l.on.clutch.species, before))}<span>&#9654;</span>${img(picture(l.on.clutch.species, a.genes))}</div><div>${esc(lookSays(l.on.clutch.species, { [l.jar[0]]: copiesOf(a.genes, l.jar[0]) } as Genes, [l.jar[0]]))}. ${l.jar[1] === 'pale' && count(a.genes, 'glow', 'pale') < 2 ? `${SAY_LAB.oneGlow} ` : ''}${SAY_LAB.write}</div><button class="on" data-b="write" ${!l.has ? cannot(SAY_LAB.far) : a.affordable ? '' : unpaid(a.priceM)}>${l.has ? `Add to egg ${money(a.priceM)}` : 'Needs a breeding zone'}</button>` : '<div class="dim">This egg already has it.</div>'
  return `<div style="font:600 13.5px/1.4 var(--b-type);color:#45616a;margin-bottom:8px">&ldquo;${SAY_LAB.dart}&rdquo;</div>${l.has ? '' : `<div class="bad" style="font-weight:600;margin-bottom:6px">${SAY_LAB.far}</div>`}<div class="jars">${shelf}</div><div class="lab2"><div><div class="dim" style="font-weight:700;margin-bottom:5px">In the incubator${eggs ? `. <span style="font-weight:600">${SAY_LAB.one}</span>` : ''}</div><div class="eggs">${eggs || `<div class="dim">${SAY_LAB.noEggs}</div>`}</div></div><div class="turn">${it ? `<div class="for">${img(picture(it.species, it.genes))}<b>${esc(SAY_LAB.forIt(it.name))}</b></div>` : ''}${turn}</div></div>`
}

/** The wall of portraits: a row for each generation, a line from each to its parents, and over it the breeds of that kind and of no other. `door`: a nursery stands, with the breeds painted over its door. */
/** `line`: born here, or somebody born here comes of it; the others of its kind stand after them (2026-12-29: the recipe named Max, who had been bought, and he was nowhere among them). */
export function familyHtml(kin: readonly { readonly k: Kin; readonly row: number; readonly now: Owned | undefined; readonly line: boolean }[], ready: { readonly names: readonly string[]; readonly says: string } | null, breeds: readonly { readonly breed: Breed; readonly n: number }[], naming: string, picture: Picture, kinds: readonly SpeciesId[], kind: SpeciesId, door: boolean): string {
  const own = breeds.filter((b) => b.breed.species === kind), W1 = 96, H1 = 112, rows = Math.max(0, ...kin.map((x) => x.row)) + 1
  const place = new Map<number, { x: number; y: number }>()
  let wide = 0
  for (let r = 0; r < rows; r++) {
    // Each stands under the middle of its parents, as near as there is room.
    const of = kin.filter((x) => x.row === r).map((x) => { const p = x.k.of?.map((w) => place.get(w)?.x).filter((v): v is number => v !== undefined) ?? []; return { x, at: p.length ? p.reduce((a, b) => a + b, 0) / p.length : place.size * 0 } }).sort((a, b) => a.at - b.at || Number(b.x.line) - Number(a.x.line) || a.x.k.who - b.x.k.who)
    let left = 0
    for (const { x, at } of of) { const px = Math.max(left, at); place.set(x.k.who, { x: px, y: r * H1 }); left = px + W1; wide = Math.max(wide, left) }
  }
  const lines = kin.flatMap(({ k }) => (k.of ?? []).flatMap((w) => { const a = place.get(w), b = place.get(k.who)!; return a ? [`<path d="M${a.x + 44} ${a.y + 84}C${a.x + 44} ${a.y + 104} ${b.x + 44} ${b.y - 20} ${b.x + 44} ${b.y}" fill="none" stroke="#12384966" stroke-width="2.4"/>`] : [] }))
  const cards = kin.map(({ k, now }) => { const p = place.get(k.who)!, src = picture(k.species, k.genes, now?.coat ?? null); return `<button class="kin${now ? '' : ' gone'}" style="left:${p.x}px;top:${p.y}px" ${now ? `data-b="fly" data-at='${JSON.stringify(now.at)}'` : 'disabled'} title="${now ? '' : 'No longer here'}">${src ? img(src) : `<div class="ic">${animalHead(k.species)}</div>`}${esc(k.name)}</button>` })
  return (kinds.length > 1 ? `<div class="kinds" style="display:flex;gap:4px;margin-bottom:9px">${kinds.map((s) => `<button data-b="familyOf" data-v="${s}" class="${s === kind ? 'on' : ''}" title="${esc(cap(animalName(s)))}">${animalHead(s)}</button>`).join('')}</div>` : '') + (ready ? `<div class="name3"><span style="flex:1">${esc(ready.says)}</span><input data-b="breedName" maxlength="${BREED.nameMax}" value="${esc(naming)}" aria-label="The breed's name" spellcheck="false"><button class="on" data-b="nameBreed">Save name</button></div>` : '') +
    (own.length ? `<div style="font-weight:700;margin-bottom:8px">${own.map((b) => `<span class="dim">Breed</span> <input data-b="breedAnew" data-v="${esc(b.breed.name)}" maxlength="${BREED.nameMax}" value="${esc(b.breed.name)}" aria-label="The breed's name" spellcheck="false" style="width:11em;font:700 15px var(--b-type)"> <span class="dim">${b.n} ${esc(b.n === 1 ? animalName(b.breed.species).toLowerCase() : ANIMAL_PLURAL[b.breed.species] ?? b.breed.species)}, ${esc(askedSays(b.breed.species, b.breed.shows))}</span>${door ? ' <button data-b="door" style="font-size:12px;padding:2px 7px">Show on the nursery &#9656;</button>' : ''}`).join('<br>')}</div>` : '') +
    `<div class="tree" style="width:${wide}px;height:${rows * H1}px"><svg class="lines" width="${wide}" height="${rows * H1}">${lines.join('')}</svg>${cards.join('')}</div>`
}
export const pairsNow = (b: BroodReading, pen: number): number | null => b.parents.find((p) => p.pen === pen)?.mate ?? null
