/**
 * Breeding in the page (R290 to R293): which of its pages is open, what is being drawn on the page of the animal he wants,
 * what the nurse says and when, and the clicks of all of it. The rules are src/core/areas (hatchery.ts, goal.ts, acts.ts);
 * the pages are breedUi.ts. One page is open at a time, and none opens by itself.
 */
import { heldOver, type HeldOver, type Spot } from '../../core/view/heldOver.ts'
import { pageFrame } from '../bar/window.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { EGGS, HATCHERY, LAB, MARKET, NURSERY, type HeartId, type Speaker } from '../../core/data/areas.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { COPIES, DRAWN, TRAITS, copiesOf, givesOf, lacksOf, ofItsKind, shown, withCopies, type Copy, type Genes, type Pair, type Trait } from '../../core/data/genes.ts'
import type { Asked } from '../../core/data/breeding.ts'
import { sendsM, sentM, type AreaAct } from '../../core/areas/acts.ts'
import { breedOf, breedToName, forSale, generationOf, kinOf, ownedOf, staysFor, type Owned } from '../../core/areas/bred.ts'
import { bestBuyer, type Buyer } from '../../core/areas/buyers.ts'
import { canHave, daysLeft, eggFor, hadBy, hopeOf, mayChoose, nextStep, towards, type Planned, type Step } from '../../core/areas/goal.ts'
import { isHis } from '../../core/areas/dear.ts'
import { BREEDS_FROM, USE } from '../../core/data/squares.ts'
import { mayPair, restsNow, roomLacks, watcherOf, yardFull, type PairReading } from '../../core/areas/hatchery.ts'
import { hasLab, mayNudge, twinM, writeM, written } from '../../core/areas/laboratory.ts'
import { NOTHING, callOf, calls, coupleOf, type LooksFor } from '../../core/areas/looksFor.ts'
import { isWhom, keptBack, mayGo, forHis } from '../../core/areas/orders.ts'
import { readIsle, type AreaReading } from '../../core/areas/reading.ts'
import { freePair, type Brought, type Thing } from '../../core/areas/pace.ts'
import { areaOf, type Area, type Clutch, type Happened, type Isle, type Jar, type Kin, type Order, type Want } from '../../core/areas/state.ts'
import { penById, sideOf, type FbPen } from '../../core/frontback/park.ts'
import { alwaysSeen } from '../../core/areas/hideFrom.ts'
import { SURE, createTwice, isMuch } from '../running/twice.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'
import { isPressed } from '../builder/press.ts'
import { NO_MATE, capped, noMate } from './areasWords.ts'
import { ALWAYS_SEES, SAY_BROOD, cap, eggsWhen, pairSays } from './broodWords.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { BREEDS_IN, BREED_CALLED, COPY_NAME, DAYS_LEFT, stepSays, longerBy, type Longer, type Reckoned, ORDER_FROM, SAY_BREED, SAY_BREEDS, SAY_LAB, SAY_ORDER, SALE_SAYS, WAY_SAYS, WISH_SAYS, calledBy, copySays, lookSays, rowsOf } from './breedWords.ts'
import { restButton, type Resting, type YoungUse } from './broodUi.ts'
import { spareIn } from '../../core/areas/homes.ts'
import type { Hung } from '../app/gameSave.ts'
import { WALL_CSS, wallHtml } from './hisWall.ts'
import { NURSE_CSS, SAY_NURSE, nurseHtml, type Couple } from './nurseUi.ts'
import { BREED_CSS, TAB, bookHtml, bornHtml, buyerHtml, clicked, familyHtml, labHtml, lampHtml, matchHtml, nearHtml, ordersHtml, pairsNow, stripHtml, goalHtml, tinned, wantHtml, wishSignHtml, tabCounts, tabSays, type Tab } from './breedUi.ts'
import { hasGround, hasNest, newPairs, newPairsOf, type NewPair } from '../../core/areas/newPairs.ts'
import { PAIRS_CSS, PAIR_SAYS, createPairSeek, createSeek, keyOf, pairsHtml } from './pairsUi.ts'
import type { Portraits } from './portrait.ts'

/** The nurse speaks for every nursery, wherever it stands. */
const NURSE: Speaker = 'hatchery'
/** Milliseconds the next step to the animal he wants stands open over its sign when it is new. */
const STRIP_NEW = 12_000

export interface BreedHost {
  readonly isle: () => Isle
  readonly active: () => HeartId
  /** The month in which a clutch hatches, by its name. */
  readonly hatches: (c: Pick<Clutch, 'days' | 'needs'>) => string
  /** One of a kind for sale into his hand, to be set down in the zone in view; and its price. */
  readonly buys: (species: SpeciesId) => void
  readonly buyM: (species: SpeciesId) => number
  readonly act: (a: AreaAct) => boolean
  /** One of his sold by a button that has asked already, and so is not asked about again: both had asked, and a sale took four clicks (2026-12-29). */
  readonly sell: (a: AreaAct) => boolean
  /** As a function a line is said for as long as it is so (R328). */
  readonly say: (who: Speaker | null, line: string | (() => string | null), seconds?: number) => void
  /** Says it unless it has been said; true when it was now. */
  readonly once: (key: string, who: Speaker | null, line: string | (() => string | null), seconds?: number) => boolean
  /** A click on this line does that. */
  readonly leads: (text: string, go: () => void) => void
  /** The pictures he has hung (hisWall.ts, R400), all that hang there from now on, and the camera in his hand. */
  readonly wall: () => readonly Hung[]
  readonly hangs: (all: readonly Hung[]) => boolean
  readonly camera: () => void
  /** Takes back a line that is up, or waits. */
  readonly hush: (text: string) => void
  /** He has been to look at something new (core/areas/pace.ts). */
  readonly looked: (thing: Brought['thing']) => void
  /** Whether something of `once` has been said. */
  readonly heard: (key: string) => boolean
  readonly sound: (name: 'ui.click' | 'ui.card' | 'ui.refuse' | 'island.coin' | 'island.crate' | 'island.young' | 'ui.pick' | 'verdict.met', volume?: number) => void
  readonly float: (area: HeartId, text: string, good: boolean) => void
  /** An animal's own voice, bent as it was born with; `small`: a young one's, or one in its shell. */
  readonly hear: (species: SpeciesId, genes: Genes, small: boolean) => void
  readonly portraits: Portraits
  /** The laboratory has written the last of what he drew into an egg. */
  readonly written: () => void
  /** The view goes to an animal of his, wherever it is. */
  readonly find: (at: Owned['at']) => void
  /** A new pair begun: whoever has to move for it comes into his hand. */
  readonly pair: (p: NewPair) => void
  /** What takes the view to the nurse's door, over which the breeds stand painted (D390); null while no nursery stands. */
  readonly door: () => (() => void) | null
}
/** What a breed shows, as a record to be drawn or named by. */
/** The name a family is offered as a breed: the first of them no breed is called by yet. */
const freeBreedName = (who: readonly { readonly name: string }[], worn: readonly { readonly name: string }[]): string => { const all = who.map((o) => BREED_CALLED(o.name)); return all.find((n) => !worn.some((b) => b.name === n)) ?? all[0]! }
const genesOfShown = (shows: readonly Asked[]): Genes => Object.fromEntries(shows.map(([t, c]) => [t, [c, c]])) as unknown as Genes
type EggAt = { readonly area: HeartId; readonly clutch: number; readonly egg: number }
type Page = { readonly kind: 'nurse' } | /** Two by two whom he could breed; `of`: with this one alone, by its number among the kin. */ { readonly kind: 'pairs'; readonly of: number | null } |{ readonly kind: 'lamp'; readonly area: HeartId; readonly clutch: number } | { readonly kind: 'book'; readonly tab: Tab } | { readonly kind: 'match'; readonly area: HeartId; readonly a: number; readonly b: number }

export interface BreedGame {
  /** One of the island's events: true when it was breeding's to tell. */
  tell(h: Happened): boolean
  /** `mouse`: where the pointer is on the page; `clock`: its seconds. */
  frame(s: { readonly quiet: boolean; readonly mouse: Spot | null; readonly clock: number }): void
  /** What a pen's animal, a young one or one for sale was born with, for whatever shows it. */
  born(species: SpeciesId, genes: Genes): string
  /** The button that opens the page of two side by side, for a pen's card; nothing where nobody else is in sight. */
  mates(area: HeartId, pen: number): string
  /** Its mate by name, a button that leads to it; nothing for one that has none. */
  mate(area: HeartId, pen: number): string
  /** The button that sells it to whoever pays most for it, where that is more than its own sale brings (`thanM`); nothing where nobody does. */
  buyer(area: HeartId, pen: number, thanM: number): string
  /** A young one's picture, as it stands in the yard. */
  young(species: SpeciesId, genes: Genes, coat: string | undefined): string | null
  /** The same of a grown one, in the coat it wears. */
  grown(species: SpeciesId, genes: Genes, coat: string | undefined): string | null
  /** For one grown or in its crate: whose place it may take, a button each. */
  places(who: { readonly species: SpeciesId; readonly genes: Genes; readonly at: Exclude<Owned['at'], { readonly kind: 'pen' | 'range' }> }): string
  readonly use: YoungUse
  /** What one for sale or in its crate shows, in a line with the breed it is one of and how near it comes; nothing for one like any other. */
  shows(species: SpeciesId, genes: Genes): string
  /** On his breeding zone's sign on the island's map: the animal he breeds toward, once he has chosen one. */
  sign(): string
  /** What he breeds toward, to be chosen where he breeds: in the zone's list and in its nursery's window, from the day either stands. Nothing asks him for it (fault 692). */
  goal(hall?: boolean): string
  /** Until when the animals for sale are those; and under one of them in hand, how long it is there, whether the like of it comes again and who would find one. */
  saleTill(): string
  saleFoot(species: SpeciesId): string
  /** The nurse's wall is there, with its empty frame (R400). */
  hasWall(): boolean
  /** The book it is a page of is there to be opened: a picture hung now would be found. */
  mayWall(): boolean
  /** With nothing else said: whose looks keep two of a kind from laying. True when it was said. */
  hint(): boolean
  /** Something new of breeding, when it is its turn (core/areas/pace.ts): true when it was said. */
  brings(thing: Thing): boolean
  /** The nurse has asked for a nursery, and none stands: where it is bought is lit. */
  wants(): boolean
  open(page: Page | null): void
  /** The pages of its book there are now, by name, and how many wait on each. */
  book(): readonly { readonly id: Tab; readonly name: string; readonly n: number }[]
  /** He has had these eggs before him, so that nobody need tell him of them again. */
  seen(area: HeartId, clutch: number): boolean
  /** The window of the house they lie in is open: he has seen all that wait there. */
  saw(area: HeartId): void
  /** Whether a page is open; with a clutch, that one's lamp. */
  isOpen(clutch?: number): boolean
  readonly panels: readonly HTMLElement[]
  dispose(): void
}

export function createBreedGame(overlay: HTMLElement, on: BreedHost): BreedGame {
  const style = Object.assign(document.createElement('style'), { textContent: BREED_CSS + NURSE_CSS + WALL_CSS + PAIRS_CSS })
  const twice = createTwice(), seekPairs = createPairSeek(), seekMate = createSeek<readonly NewPair[]>(4), seekGround = createSeek<boolean>(4)
  const sheet = Object.assign(document.createElement('div'), { className: 'breed' }), strip = Object.assign(document.createElement('div'), { className: 'breed wantstrip' })
  pageFrame(sheet)
  // The strip lies on the page's floor: a card, or what the hand says, is over it.
  overlay.append(style, sheet)
  overlay.prepend(strip)
  /** `labSeen`: he has found the laboratory's page himself. */
  let page: Page | null = null, draft: Want | null = null, why: string | null = null, labSeen = false
  /** On the board, who was pressed once to be sent; in the laboratory, the jar and the egg in hand; the name being typed for a breed. */
  const sends = createTwice()
  /** The design whose button opened the laboratory, pinned or not: what is done there is for that one, and back on its page it is as he left it (2026-12-29: "Nothing there spoke of my design"). */
  let labFor: Want | null = null
  let jar: Asked | null = null, egg: EggAt | null = null, wrote: EggAt | null = null, naming = '', familyOf: SpeciesId | null = null
  const { isle } = on, bred = () => isle().bred
  /** Traits named to him: those met, those of the animal he wants, and those there is a jar of (breeds-2 paid $10M for a belly that shines, and the hatched one's card did not list it). */
  const met = (): readonly Trait[] => { const { met: m, want, jars } = bred(); return TRAITS.filter((t) => m.includes(t) || want?.genes[t] !== undefined || jars.some((j) => j.trait === t)) }
  const picture = on.portraits.of

  const kindsHere = (): SpeciesId[] => { const have = new Set(ownedOf(isle(), HATCHERY.growDays).map((o) => o.species)); return (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => have.has(s)) }
  const blank = (): Want => {
    // Of the kind he breeds, or has most of.
    const n = new Map<SpeciesId, number>()
    for (const o of ownedOf(isle(), HATCHERY.growDays)) n.set(o.species, (n.get(o.species) ?? 0) + (o.at.kind === 'young' ? 5 : 1))
    const kind = [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'triceratops'
    return { species: kind, name: 'Dream', genes: {} }
  }
  /** The book's first page: from the day he has a place to breed. */
  const wantOpen = (): boolean => mayChoose(isle())
  /** The family's: a month after the first of his own was out. */
  const familyOpen = (): boolean => bred().kin.some((k) => k.of !== null && isle().day > k.born)
  const penOwned = (area: HeartId, id: number): Owned | undefined => ownedOf(isle(), HATCHERY.growDays).find((o) => o.at.kind === 'pen' && o.at.area === area && o.at.pen === id)
  const inSight = (area: HeartId, id: number): Owned[] => {
    const a = areaOf(isle(), area), p = a && penById(a.site, id)
    return a?.brood && p ? a.site.pens.filter((q) => q.id !== id && q.species === p.species && mayPair(a, p, q)).map((q) => penOwned(area, q.id)!) : []
  }
  const readingOf = (area: HeartId): AreaReading | undefined => readIsle(isle()).areas.find((q) => q.area.id === area)

  const lamps = new Set<string>()
  const open = (p: Page | null): void => {
    page = p
    if (p?.kind === 'lamp') lamps.add(`${p.area}:${p.clutch}`)
    if (p?.kind === 'book' && p.tab === 'lab') labSeen = true
    // He has her card before him: she need not ask him for it any more.
    if (p?.kind === 'nurse') { on.looked('looks'); if (bred().looks === undefined) on.act({ do: 'looks', looks: null }) }
    if (p?.kind === 'book' && p.tab !== 'want' && (p.tab !== 'wall' || familyOpen())) on.looked(({ lab: 'laboratory', orders: 'orders', family: 'family', wall: 'family' } as const)[p.tab])
    wrote = null
    why = null
    sends.letGo()
    if (p?.kind === 'book' && p.tab === 'want' && labFor) draft = labFor
    else if (p?.kind === 'book' && p.tab === 'want') { draft = bred().want ?? draft ?? blank(); named = !!bred().want }
    if (!(p?.kind === 'book' && p.tab === 'lab')) labFor = null
    if (p) on.sound('ui.card', 0.7)
  }
  /** What the nurse has asked for in the builder, till it is done and the asking gives way; and the island it was last looked at on. */
  let asking: { readonly text: string; readonly done: () => boolean } | null = null, askedOn: Isle | null = null
  const ask = (key: string, text: string, seconds: number, done: () => boolean): boolean => { if (!on.once(key, NURSE, text, seconds)) return false; asking = { text, done }; return true }
  /** `named`: he has typed a name of his own; until then what is drawn is called by what one sees first. */
  let named = false
  const redraw = (genes: Genes): void => { if (draft) draft = { ...draft, genes, name: named ? draft.name : calledBy(genes) } }
  /** Something to begin from: two or three things of its kind that anybody would see, by chance and never the same twice. */
  const idea = (species: SpeciesId): Genes => {
    const out: { [t in Trait]?: Pair } = {}, left = [...DRAWN], pick = <T>(of: readonly T[]): T => of[Math.floor(Math.random() * of.length)]!
    for (let n = 2 + Math.floor(Math.random() * 2); n > 0; n--) {
      const t = left.splice(Math.floor(Math.random() * left.length), 1)[0]!
      if (t === 'coat') out.coat = [pick([null, ...COPIES.coat]), pick(COPIES.coat)]
      else { const c = pick(ofItsKind(species, t)); out[t] = [c, c] }
    }
    return out as Genes
  }

  /** Two of an area that lay together, and how they rest (D377). */
  const restsOf = (a: AreaReading, p: PairReading): Resting | null => {
    const [x, y] = p.pens.map((id) => penById(a.area.site, id)?.who)
    return x === undefined || y === undefined ? null : { who: coupleOf(x, y).join(), now: p.why === 'rests' ? 'his' : restsNow(bred(), a.area, p) ? 'full' : null }
  }
  /** On an animal's card: its mate by name, under it when their eggs come or what keeps them, and a press goes there; for one that has none, the way to one. */
  const mateOf = (area: HeartId, pen: number): string => {
    const a = readingOf(area), p = a?.brood?.pairs.find((q) => q.pens.includes(pen))
    if (!a?.brood) return ''
    if (!p) return hasNest(isle(), area) ? `<button class="wide" data-b="pairs" data-v="${penById(a.area.site, pen)?.who ?? ''}"><span>&#9825; ${PAIR_SAYS.mate}</span></button>` : ''
    const id = p.pens[0] === pen ? p.pens[1] : p.pens[0], name = penById(a.area.site, id)!.name, s = pairSays(a, p, restsOf(a, p)?.now === 'full')
    return `<button class="wide" data-b="fly" data-at='${JSON.stringify({ kind: 'pen', area, pen: id })}' data-tip="${esc(`Its mate, ${name}`)}"><span>&#9829; ${esc(name)}<small class="${s.good === null ? '' : s.good ? 'good' : 'warn'}">${esc(s.text)}</small></span></button>`
  }
  /** The button for it on the card of either of them, and on their page. */
  const restOf = (area: HeartId, pen: number, cls: 'wide' | ''): string => { const a = readingOf(area), p = a?.brood?.pairs.find((q) => q.pens.includes(pen)), r = a && p && restsOf(a, p); return r ? restButton(r, cls) : '' }
  /** Every two that lay together, wherever they stand. */
  const couples = (): Couple[] => readIsle(isle()).areas.flatMap((a) => (a.brood?.pairs ?? []).flatMap((p): Couple[] => {
    const [x, y] = p.pens.map((id) => penById(a.area.site, id)!), two = x!.who === undefined || y!.who === undefined ? null : coupleOf(x!.who, y!.who)
    return two ? [{ who: two, names: [x!.name, y!.name], species: p.species, rests: p.why === 'rests', looks: [[x!.coat, x!.genes ?? {}], [y!.coat, y!.genes ?? {}]] }] : []
  }))
  const toggled = <T>(all: readonly T[], x: T): T[] => (all.includes(x) ? all.filter((y) => y !== x) : [...all, x])
  /** Something of her card clicked: what he looks for as it is then. */
  const looksNow = (d: DOMStringMap): LooksFor | null => {
    // The first thing he names is said to somebody who called him for everything till now; the animal he drew is always one of them.
    const was = bred().looks ?? { ...NOTHING, drawn: bred().want !== null }
    switch (d.of) {
      case 'every': return null
      case 'drawn': return { ...was, drawn: bred().looks ? !was.drawn : true }
      case 'letters': return { ...was, letters: !was.letters }
      case 'coat': return { ...was, coats: toggled(was.coats, d.v as LooksFor['coats'][number]) }
      case 'size': return { ...was, sizes: toggled(was.sizes, d.v as LooksFor['sizes'][number]) }
      case 'pair': { const [a, b] = d.v!.split(',').map(Number) as [number, number], has = was.pairs.some((p) => p[0] === a && p[1] === b); return { ...was, pairs: has ? was.pairs.filter((p) => p[0] !== a || p[1] !== b) : [...was.pairs, [a, b]] } }
      case 'homes': { const { homes: _, ...rest } = was; return d.v === 'go' ? { ...rest, homes: true } : rest }
      default: return was
    }
  }
  /** From how many clutches on her card is offered where the eggs are. */
  const NURSE_FROM = 4
  const mayTell = (): boolean => bred().clutches >= NURSE_FROM || !!bred().looks

  /** Pens of its kind in the same area that a grown one may take over: whoever is nearest to going first. */
  const places = (area: HeartId, y: Owned): readonly { readonly pen: number; readonly name: string }[] => {
    const a = areaOf(isle(), area), { want } = bred()
    return (a?.site.pens ?? []).filter((p) => p.species === y.species && sideOf(p) === sideOf({ species: y.species, genes: y.genes })).sort((p, q) => (want?.species === y.species ? lacksOf(want.genes, q.genes ?? {}) - lacksOf(want.genes, p.genes ?? {}) : 0) || p.id - q.id).slice(0, 3).map((p) => ({ pen: p.id, name: p.name }))
  }
  const toDoor = (): void => { open(null); on.door()?.() }
  const clickOn = (t: HTMLElement): void => {
    const d = t.dataset
    switch (d.b) {
      case 'shut': open(null); break
      case 'lamp': open({ kind: 'lamp', area: (d.area as HeartId | undefined) ?? on.active(), clutch: Number(d.id) }); break
      case 'keepEgg': {
        if (page?.kind !== 'lamp') break
        const { area, clutch } = page
        const was = isle().cashM
        if (!on.act({ do: 'egg', area, clutch, egg: Number(d.egg) })) break
        const paid = isle().cashM - was
        if (paid > 0) on.float(area, `+${money(paid)}`, true)
        const c = areaOf(isle(), area)?.brood?.clutches.find((x) => x.key === clutch)
        on.sound(c?.settled ? 'island.coin' : 'ui.click')
        if (c?.settled) { open(null); on.say(null, SAY_BREED.lamp.chosen(c.parents[0], c.parents[1], c.eggs.length, on.hatches(c)), 7) }
        break
      }
      case 'nurse': open({ kind: 'nurse' }); break
      case 'pairs': open({ kind: 'pairs', of: d.v ? Number(d.v) : null }); break
      case 'pairGo': { const p = page?.kind === 'pairs' ? seekPairs.look(isle(), page.of)?.find((x) => keyOf(x) === d.v) : undefined; if (p) { open(null); on.pair(p) } break }
      case 'wallFrame': open(null); on.camera(); break
      case 'wallOne': hangsNear = d.v ? Number(d.v) : null; twice.letGo(); on.sound('ui.click'); break
      case 'wallDown': if (twice.pressed('wall', true)) { on.hangs(on.wall().filter((_, i) => i !== Number(d.v))); hangsNear = null; on.sound('ui.click') } break
      case 'looks': if (on.act({ do: 'looks', looks: looksNow(d) })) on.sound('ui.click'); break
      case 'rest': { const [a, b] = d.v!.split(',').map(Number) as [number, number]; if (on.act({ do: 'rest', who: [a, b], on: d.on !== 'true' })) on.sound('ui.click'); break }
      case 'why': why = why === d.v ? null : d.v!; break
      case 'want': open({ kind: 'book', tab: 'want' }); break
      case 'page': open({ kind: 'book', tab: d.v as Tab }); break
      case 'send': {
        const key = `${d.order}:${d.at}`, from = JSON.parse(d.at!) as Owned['at'], who = ownedOf(isle(), HATCHERY.growDays).find((o) => JSON.stringify(o.at) === d.at)
        // An animal goes for good: a second press, and that is all that is asked (BreedHost.sell).
        if (!sends.pressed(key, true, t.getBoundingClientRect())) { on.sound('ui.click'); break }
        if (who && on.sell({ do: 'send', order: Number(d.order), from })) { on.sound('island.coin'); tellJars() }
        break
      }
      case 'noOrder': if (on.act({ do: 'noOrder', order: Number(d.order) })) on.sound('ui.click'); break
      case 'wantThis': {
        // What somebody asks for is a thing to breed: the page opens with it drawn.
        const o = bred().orders.find((x) => x.key === Number(d.order))
        if (!o) break
        const { species, genes } = likes().get(o.key) ?? askedFor(o)
        page = { kind: 'book', tab: 'want' }
        draft = { species, genes, name: calledBy(genes) }
        named = false
        on.sound('ui.card', 0.7)
        break
      }
      case 'ask': if (on.act({ do: 'ask', species: d.s as SpeciesId, what: [d.t as Trait, d.v as Copy] })) { on.sound('ui.pick'); on.say(null, SAY_BREED.asked(animalName(d.s as SpeciesId).toLowerCase(), copySays(d.s as SpeciesId, d.v as Copy, 1)), 9) } break
      case 'jar': wrote = null; jar = jar?.[1] === d.v ? null : [d.t as Trait, d.v as Copy]; on.sound('ui.click'); break
      case 'labEgg': wrote = null; egg = { area: d.area as HeartId, clutch: Number(d.clutch), egg: Number(d.egg) }; on.sound('ui.click'); break
      case 'write': {
        if (!jar || !egg || !on.act({ do: 'write', ...egg, what: jar })) break
        on.sound('ui.pick')
        const e = areaOf(isle(), egg.area)?.brood?.clutches.find((c) => c.key === egg!.clutch), x = e?.eggs[egg.egg]
        const { want } = bred()
        if (e && x && want && towards(want, e.species, x.genes)?.it) on.written()
        else if (e && x?.extra) on.say(NURSE, SAY_LAB.extra(shown(x.genes, x.extra).map((v) => copySays(e.species, v.copy, v.n)).join(' and ')), 9)
        wrote = egg
        jar = null
        egg = null
        break
      }
      case 'nudge': if (page?.kind === 'match' && on.act({ do: 'nudge', area: page.area, a: page.a, b: page.b, what: [d.t as Trait, d.v as Copy] })) on.sound('ui.pick'); break
      case 'twin': { const area = on.active(), p = penById(areaOf(isle(), area)!.site, Number(d.id)); if (p && !twice.pressed(`twin:${p.id}`, isMuch(twinM(p.species), isle().cashM))) { on.sound('ui.click'); break } if (p && on.act({ do: 'twin', area, pen: p.id })) { on.sound('ui.pick'); on.say(NURSE, SAY_LAB.twin(p.name, LAB.twinDays), 7) } break }
      case 'swap': {
        const from = JSON.parse(d.at!) as Exclude<Owned['at'], { kind: 'pen' | 'range' }>, area = from.kind === 'young' ? from.area : on.active()
        if (on.act({ do: 'swap', area, pen: Number(d.pen), from })) { on.sound('island.crate'); on.find({ kind: 'pen', area, pen: Number(d.pen) }) }
        break
      }
      case 'familyOf': familyOf = d.v as SpeciesId; on.sound('ui.click'); break
      case 'fly': { const at = JSON.parse(d.at!) as Planned['at']; if (at.kind === 'egg') { open({ kind: 'lamp', area: at.area, clutch: at.key }); break } open(null); on.find(at); break }
      case 'buys': open(null); on.buys(d.s as SpeciesId); break
      case 'toLab': {
        labFor = page?.kind === 'book' && page.tab === 'want' ? draft : bred().want
        open({ kind: 'book', tab: 'lab' })
        jar = [d.t as Trait, d.v as Copy]
        const best = labFor && eggFor(labFor, jar, eggsNow())
        if (best) egg = { area: best.area, clutch: best.clutch.key, egg: best.egg }
        break
      }
      case 'nameBreed': {
        const b = breedToName(isle(), HATCHERY.growDays)
        if (!b || !on.act({ do: 'breed', species: b.species, shows: b.shows, name: naming || freeBreedName(b.who, bred().breeds) })) break
        naming = ''
        on.sound('verdict.met')
        on.hush(SAY_BREEDS.ready(b.who.map((o) => o.name)))
        const text = SAY_BREEDS.named(bred().breeds.at(-1)!.name)
        on.say(NURSE, text, 8)
        if (on.door()) on.leads(text, toDoor)
        break
      }
      case 'door': toDoor(); break
      case 'idea': if (draft) { redraw(idea(draft.species)); on.sound('ui.click') } break
      case 'kind': if (draft) { draft = { ...draft, species: d.v as SpeciesId }; on.sound('ui.click') } break
      case 'copy': if (draft) { redraw(clicked(draft.genes, d.t as Trait, d.v as Copy)); on.sound('ui.click'); if (d.t === 'voice') on.hear(draft.species, draft.genes, false) } break
      case 'any': if (draft) { redraw(withCopies(draft.genes, d.t as Trait, [null, null])); on.sound('ui.click') } break
      case 'tin': if (draft) { redraw(tinned(draft.genes, Number(d.side) as 0 | 1, d.v ?? '')); on.sound('ui.click') } break
      case 'pin': if (draft && on.act({ do: 'want', want: draft })) { on.sound('ui.pick'); open(null) } break
      case 'unpin': if (on.act({ do: 'want', want: null })) { on.sound('ui.click') } break
      case 'pairTwo': {
        const [a, b] = d.v!.split(',').map((w) => ownedOf(isle(), HATCHERY.growDays).find((o) => o.who === Number(w))), lives = (o: Owned): HeartId | null => (o.at.kind === 'pen' && areaOf(isle(), o.at.area)?.brood ? o.at.area : null)
        if (!a || !b) break
        // The two that are to breed, one of a pair already among them: that one stays, or whoever lives where there is a nursery.
        const [stays, goes] = lives(a) ? [a, b] : [b, a], area = lives(stays)
        const p = newPairsOf(isle(), a.who!).find((x) => x.two.some((o) => o.who === b.who))
        if (p) { open(null); on.pair(p) } else on.say(null, WAY_SAYS.apart(a.name, b.name), 8)
        break
      }
      case 'putTogether': if (on.act({ do: 'pair', area: d.area as HeartId, a: Number(d.x), b: Number(d.y) })) { on.sound('island.young', 0.6); on.find({ kind: 'pen', area: d.area as HeartId, pen: Number(d.x) }) } break
      case 'match': { const area = (d.area as HeartId | undefined) ?? on.active(), a = Number(d.id), now = readingOf(area)?.brood, mate = d.mate !== undefined ? Number(d.mate) : (now && pairsNow(now, a)) ?? inSight(area, a).map((o) => (o.at.kind === 'pen' ? o.at.pen : -1))[0]; if (mate !== undefined && mate !== null) open({ kind: 'match', area, a, b: mate }); break }
      case 'mate': if (page?.kind === 'match') { page = { ...page, b: Number(d.id) }; on.sound('ui.click') } break
      case 'pairUp': if (page?.kind === 'match' && on.act({ do: 'pair', area: page.area, a: page.a, b: page.b })) on.sound('island.young', 0.6); break
    }
  }
  const onClick = (e: MouseEvent): void => {
    const t = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-b]') : null
    if (t?.dataset.b !== 'twin' && t?.dataset.b !== 'wallDown') twice.pressed('else', false)
    if (t && !(t instanceof HTMLButtonElement && t.disabled) && !(t instanceof HTMLInputElement)) clickOn(t)
  }
  overlay.addEventListener('click', onClick)
  /** An egg held to the lamp is listened to as well as looked at: a voice and a temper are heard before they are seen. */
  let heard: string | null = null
  sheet.addEventListener('pointerover', (e) => {
    const d = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-hear]')?.dataset : undefined
    if (!d) { heard = null; return }
    if (heard === d.hear) return
    heard = d.hear!
    const [area, clutch, i] = d.hear!.split(':') as [HeartId, string, string], c = areaOf(isle(), area)?.brood?.clutches.find((x) => x.key === Number(clutch)), egg = c?.eggs[Number(i)]
    if (c && egg) on.hear(c.species, egg.genes, true)
  })
  sheet.addEventListener('input', (e) => { if (e.target instanceof HTMLInputElement && e.target.dataset.b === 'breedName') naming = e.target.value.trim(); else if (e.target instanceof HTMLInputElement && draft) { named = true; draft = { ...draft, name: e.target.value } } })
  // A breed's name can be written anew where they all stand (D253).
  sheet.addEventListener('change', (e) => {
    const box = e.target instanceof HTMLInputElement && e.target.dataset.b === 'breedAnew' ? e.target : null, b = box && bred().breeds.find((x) => x.name === box.dataset.v)
    if (b && box!.value.trim() !== b.name && !on.act({ do: 'breed', species: b.species, shows: b.shows, name: box!.value, was: b.name })) box!.value = b.name
  })
  sheet.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.target.blur(); if (e.key === 'Escape') open(null) })
  for (const kind of ['pointerdown', 'wheel'] as const) for (const el of [sheet, strip]) el.addEventListener(kind, (e) => e.stopPropagation())

  const kept = new Map<HTMLElement, string>()
  /** What the strip's picture was last measured for, and whether it had to give way. */
  let stripSays = { text: '', till: 0 }, stripHeld: HeldOver | null = null
  const set = (el: HTMLElement, cls: string, html: string): void => {
    if (el.className !== cls) el.className = cls
    if (kept.get(el) === html || isPressed(el)) return
    // A name being typed is not drawn over.
    const typing = el.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement ? document.activeElement : null
    if (typing) { const at = typing.selectionStart; kept.set(el, html); el.innerHTML = html; const again = el.querySelector('input'); again?.focus(); again?.setSelectionRange(at, at); return }
    const top = el.scrollTop
    kept.set(el, html)
    el.innerHTML = html
    el.scrollTop = top
  }
  const labOf = (area: HeartId, a: Owned, b: Owned): Parameters<typeof matchHtml>[7] => {
    if (!hasLab(isle()) || a.at.kind !== 'pen' || b.at.kind !== 'pen') return null
    const ids = [a.at.pen, b.at.pen], c = areaOf(isle(), area)?.brood?.courting.find((x) => ids.includes(x.a) && ids.includes(x.b))
    return { nudge: c?.nudge ?? null, may: mayNudge(givesOf(a), givesOf(b), met()), priceM: LAB.nudgeM, affordable: isle().cashM >= LAB.nudgeM }
  }
  /** An animal like the one an order asks for: of a kind he has that may show it by nature, else of any he has. */
  const askedFor = (o: Pick<Order, 'whom' | 'wants'>, not: ReadonlySet<SpeciesId> = new Set()): { readonly species: SpeciesId; readonly genes: Genes } => {
    const all = kindsHere(), kinds = [...all.filter((k) => !not.has(k)), ...all.filter((k) => not.has(k))], species = kinds.find((k) => isWhom(o.whom, k) && o.wants.every((w) => ofItsKind(k, w[0]).includes(w[1]) || w[0] === 'coat')) ?? kinds.find((k) => isWhom(o.whom, k)) ?? blank().species
    return { species, genes: genesOfShown(o.wants) }
  }
  /** Of two buyers who would take any kind each is shown with another: two of three had the same picture (the look from outside, 2026-12-31). */
  const likes = (): ReadonlyMap<Order['key'], ReturnType<typeof askedFor>> => { const had = new Set<SpeciesId>(), out = new Map<Order['key'], ReturnType<typeof askedFor>>(); for (const o of bred().orders) { const a = askedFor(o, had); had.add(a.species); out.set(o.key, a) } return out }
  const board = (like = likes()) => bred().orders.map((o) => ({ o, kept: keptBack(isle(), o)?.name ?? null, drawn: forHis(isle(), o) ? bred().want!.name : null, picture: ((a) => picture(a.species, a.genes))(like.get(o.key)!), who: mayGo(isle(), o).map((w) => ({ who: w.who, share: w.share, paysM: sendsM(isle(), o, w.who, w.share) })).sort((x, y) => y.share - x.share || y.paysM - x.paysM) }))
  const ordersPage = (): string => ordersHtml(board(), sends.waits())
  /** Who pays most for one of his: asked anew only for another animal or another island. */
  let bids: { readonly areas: Isle['areas']; readonly orders: readonly Order[]; readonly key: string; readonly best: Buyer | null } | null = null
  const buyerOf = (area: HeartId, pen: number): Buyer | null => {
    const i = isle(), key = `${area}:${pen}`
    if (bids?.areas !== i.areas || bids.orders !== i.bred.orders || bids.key !== key) bids = { areas: i.areas, orders: i.bred.orders, key, best: bestBuyer(i, area, pen) }
    return bids.best
  }
  const eggsNow = () => isle().areas.flatMap((a) => (a.brood?.clutches ?? []).flatMap((clutch) => clutch.eggs.map((_, i) => ({ area: a.id, clutch, egg: i }))))
  const labPage = (names: readonly Trait[]): string => {
    const eggs = eggsNow(), at = egg && eggs.find((e) => e.area === egg!.area && e.clutch.key === egg!.clutch && e.egg === egg!.egg && !e.clutch.eggs[e.egg]!.wrote), g = at?.clutch.eggs[at.egg]?.genes
    const to = jar && g ? written(g, jar) : null, done = wrote && eggs.find((e) => e.area === wrote!.area && e.clutch.key === wrote!.clutch && e.egg === wrote!.egg)
    return labHtml({
      has: hasLab(isle()), jars: [...COPIES.coat.map((copy) => bred().jars.find((j) => j.copy === copy) ?? { trait: 'coat' as const, copy, of: null }), ...bred().jars.filter((j) => j.trait !== 'coat')], jar, eggs, on: at ?? null, wrote: done || null,
      after: at && jar && to && to !== g ? { genes: to, priceM: writeM(at.clutch.species, jar), days: at.clutch.needs + LAB.writeDays, affordable: isle().cashM >= writeM(at.clutch.species, jar) } : null,
    }, names, picture, on.portraits.curled, labFor ?? bred().want, labFor)
  }
  const familyPage = (): string => {
    const i = isle(), own = ownedOf(i, HATCHERY.growDays), here = new Map(own.map((o) => [o.who, o])), { kin } = bred()
    // One kind at a time: those raised here who live here, with the line they come of.
    const kinds = [...new Set(kin.filter((k) => k.of && here.has(k.who)).map((k) => k.species))], kind = familyOf && kinds.includes(familyOf) ? familyOf : bred().want && kinds.includes(bred().want!.species) ? bred().want!.species : kinds.at(-1) ?? 'triceratops'
    const shows = new Set<number>(), cards = (all: readonly Kin[], line: boolean) => all.map((k) => ({ k, row: generationOf(bred(), k.who), now: here.get(k.who), line }))
    const take = (who: number): void => { if (shows.has(who)) return; shows.add(who); for (const p of kinOf(bred(), who)?.of ?? []) take(p) }
    for (const k of kin) if (k.of && here.has(k.who) && k.species === kind) take(k.who)
    const b = breedToName(i, HATCHERY.growDays)
    if (b && !naming) naming = freeBreedName(b.who, bred().breeds)
    return familyHtml([...cards(kin.filter((k) => shows.has(k.who)).slice(-42), true), ...cards(kin.filter((k) => k.species === kind && here.has(k.who) && !shows.has(k.who)), false)], b ? { names: b.who.map((o) => o.name), says: SAY_BREEDS.ready(b.who.map((o) => o.name)) } : null,
      bred().breeds.map((breed) => ({ breed, n: own.filter((o) => breedOf(bred(), o.species, o.genes)?.name === breed.name).length })), naming, picture, kinds, kind, on.door() !== null)
  }
  /** Of two that one which hunts looks on at: a hedge between, where one would do; else that nothing does but a move. */
  const watchedSays = (area: Area, two: readonly FbPen[], hunter: number, whom: FbPen): string => {
    const read = readingOf(area.id), pair = read?.brood?.pairs.find((x) => two.every((p) => x.pens.includes(p.id))), always = read && pair ? alwaysSeen(read, pair.pens) : null
    return always ? `${ALWAYS_SEES(read!, always)}.` : WAY_SAYS.watched(penById(area.site, hunter)?.name ?? 'the predators in the field', whom.name)
  }
  /** Under the next step on the strip: what the two it names want of him now, with the click that does it where one does. */
  const wayHtml = (s: Step): string => {
    if (s.kind !== 'pair') return ''
    const says = (t: string, tone = 'dim'): string => `<div class="${tone}" style="margin-top:4px">${esc(t)}</div>`
    const [a, b] = [s.a, s.b].map((o) => ownedOf(isle(), HATCHERY.growDays).find((x) => x.who === o.who)?.at), out = [s.a, s.b].find((_, i) => (i ? b : a)?.kind !== 'pen')
    // Whoever has to move for it comes into his hand: "Molly needs a pen its mate can see" was a sentence, and how he was to give it one nobody said (2026-12-29).
    // Only where there is ground on which they breed then: it had taken one to a zone with no room beside the other (2027-01-02). Till that is known its place is kept.
    const found = a && b && out?.at.kind !== 'egg' && s.a.who !== undefined ? seekMate.look(isle(), String(s.a.who), () => newPairs(isle(), s.a.who!)) : null, may = found?.some((x) => x.two.some((o) => o.who === s.b.who))
    const beside = found && !may ? says(NO_MATE, 'bad') : `<div style="margin-top:5px"><button data-b="pairTwo" data-v="${s.a.who},${s.b.who}"${found ? '' : ' style="visibility:hidden" disabled'}>${WAY_SAYS.together}</button></div>`
    if (a?.kind !== 'pen' || b?.kind !== 'pen') return out && out.at.kind !== 'egg' && (out.at.kind === 'crate' || out.at.kind === 'range' || (out.at.kind === 'young' && out.at.grown)) ? beside : ''
    const area = areaOf(isle(), a.area), p = area && penById(area.site, a.pen), q = area && penById(area.site, b.pen)
    if (!area || !p || !q || a.area !== b.area || !mayPair(area, p, q)) return beside
    if (!area.brood) return says(WAY_SAYS.house, 'bad')
    const seen = [p, q].map((x) => ({ x, by: watcherOf(area, x) })).find((x) => x.by !== null)
    if (seen) return says(watchedSays(area, [p, q], seen.by!, seen.x), 'bad')
    const pair = readingOf(a.area)?.brood?.pairs.find((r) => r.pens.includes(p.id) && r.pens.includes(q.id))
    const plots = pair ? null : roomLacks(area, s.a.species)
    if (plots !== null) return says(`${capped(BREEDS_IN(plots))}.`, 'bad')
    return pair?.lays ? says(WAY_SAYS.laying(eggsWhen(readingOf(a.area)!, pair)), 'good') : pair ? says(pairSays(readingOf(a.area)!, pair).text, pair.why === 'rests' ? 'dim' : 'bad') : `<div style="margin-top:5px"><button data-b="putTogether" data-area="${a.area}" data-x="${p.id}" data-y="${q.id}">${WAY_SAYS.together}</button></div>`
  }
  /** Of all that live, lie or stand in crates here, the one that has most of what he drew. */
  const nearest = (): { readonly name: string; readonly t: NonNullable<ReturnType<typeof towards>> } | null => {
    const { want } = bred()
    if (!want) return null
    return ownedOf(isle(), HATCHERY.growDays).flatMap((o) => { const t = towards(want, o.species, o.genes); return t && t.has > 0 ? [{ name: o.name, t }] : [] }).sort((p, q) => q.t.has - p.t.has)[0] ?? null
  }
  /** The whole of what is pinned as it was last reckoned, and who of its kind was here: when it takes longer, whoever has gone since is why. */
  let reckoned: (Reckoned & { readonly want: Want; readonly was: Longer | null }) | null = null
  /** While there is no nest anywhere, that it wants one first. */
  const nestSaid = (step: Step | null): string => (step && step.kind !== 'here' && !isle().areas.some((a) => a.brood) ? WISH_SAYS.nest(money(NURSERY.priceM)) : '')
  /** Of a kind that lays only where there is land enough, while no zone with a nursery has as much: how much it takes. Said as he draws it, before the first million: he bought a zone of two plots for a triceratops, and it wants three (2027-01-02). */
  const landSaid = (step: Step | null, species: SpeciesId): string => {
    if (!step || step.kind === 'here') return ''
    const nests = isle().areas.filter((a) => a.brood), plots = BREEDS_FROM[species], says = `${capped(BREEDS_IN(plots ?? USE.hatchery.least))}.`
    if (!nests.some((a) => roomLacks(a, species) === null)) return plots === undefined ? '' : says
    // Large enough and full it holds none either: the landing has six plots, and no ground was left on them.
    const own = ownedOf(isle(), HATCHERY.growDays).filter((o) => o.species === species)
    return step.kind === 'pair' || own.length > 1 || seekGround.look(isle(), `${species}:${own[0]?.who}`, () => hasGround(isle(), species, own[0]?.who ?? null)) !== false ? '' : ((own_) => (own_ ? noMate(own_, species, readingOf(own_.id)?.brood ?? null) : says))(nests.find((a) => a.id !== 'landing' && roomLacks(a, species) === null))
  }
  const firstSaid = (step: Step | null, species: SpeciesId): string => [nestSaid(step), landSaid(step, species)].filter(Boolean).join(' ')
  const daysSaid = (w: Want, step: Step): string => {
    const days = step.kind === 'here' || nestSaid(step) ? null : daysLeft(isle(), w)
    if (days === null) return ''
    if (w !== bred().want) return DAYS_LEFT(days, null)
    const now: Reckoned = {
      days, names: ownedOf(isle(), HATCHERY.growDays).filter((o) => o.species === w.species).map((o) => o.name),
      eggs: `${bred().kin.filter((k) => k.of !== null && k.species === w.species).length}:${isle().areas.flatMap((a) => (a.brood?.clutches ?? []).filter((c) => c.species === w.species && c.settled).map((c) => c.key)).join()}`,
    }
    if (reckoned?.want !== w) reckoned = { want: w, ...now, was: null }
    else if (days <= reckoned.days) reckoned = { want: w, ...now, was: days < reckoned.days ? null : reckoned.was }
    else { const was = longerBy(reckoned, now, hopeOf(isle(), w)); if (was) reckoned = { want: w, ...now, was } }
    return DAYS_LEFT(reckoned.days, reckoned.was)
  }
  /** Which pages there are: each from the time there is something on it. */
  const tabs = (): readonly { tab: Tab; n: number }[] => {
    const { orders, lastOrder, jars } = bred()
    // Whoever has no place to breed comes here from the hotel, for the town's picture, and there is nothing else in it (R420).
    return [...(wantOpen() ? [{ tab: 'want' as const, n: 0 }] : []), ...(lastOrder > 0 ? [{ tab: 'orders' as const, n: orders.length }] : []), ...(jars.length || hasLab(isle()) ? [{ tab: 'lab' as const, n: 0 }] : []), ...(familyOpen() ? [{ tab: 'family' as const, n: breedToName(isle(), HATCHERY.growDays) ? 1 : 0 }] : []), ...(hasWall() || hangsAny() ? [{ tab: 'wall' as const, n: 0 }] : [])]
  }
  /** Since the first he drew is grown (R400): what hangs there, and the frame beside it. */
  const hasWall = (): boolean => bred().got.some((g) => isle().day + 1 - g.day >= HATCHERY.growDays)
  /** Before that the town's picture may hang there (R420), and with no frame beside it. */
  const hangsAny = (): boolean => on.wall().length > 0
  let hangsNear: number | null = null
  const wallPage = (): string => wallHtml(bred().got.map((g) => ({ name: g.want.name, picture: picture(g.want.species, g.want.genes) })), on.wall(), hangsNear, twice.asks('wall'), hasWall())
  const pageHtml = (): readonly [string, string] | null => {
    if (!page) return null
    const { want, looks } = bred(), names = met()
    if (page.kind === 'lamp') {
      const { clutch } = page, c = areaOf(isle(), page.area)?.brood?.clutches.find((x) => x.key === clutch)
      return c ? ['breed lampcard', lampHtml(page.area, c, names, want, on.portraits.curled, on.hatches(c.settled ? c : { days: c.days, needs: c.needs + EGGS.waits }), looks ? { called: calls(isle(), c) } : null, c.settled || !mayTell() ? '' : `<button data-b="nurse">${esc(SAY_NURSE.button)}</button>`)] : null
    }
    if (page.kind === 'pairs') return ['breed pairs', pairsHtml(seekPairs.look(isle(), page.of), page.of !== null, isle().cashM)]
    if (page.kind === 'nurse') {
      return ['breed nursecard', nurseHtml(looks ?? null, want && picture(want.species, want.genes), bred().lastOrder > 0, couples())]
    }
    if (page.kind === 'book' && page.tab !== 'want') return ['breed book', bookHtml(page.tab, tabs(), page.tab === 'orders' ? ordersPage() : page.tab === 'lab' ? labPage(names) : page.tab === 'wall' ? wallPage() : familyPage())]
    if (page.kind === 'book') {
      if (!draft) return null
      const kinds = Object.keys(FB_SPECIES) as SpeciesId[], pinned = !!want && JSON.stringify(want) === JSON.stringify(draft)
      const step = Object.keys(draft.genes).length ? nextStep(isle(), pinned ? want! : draft) : null
      return ['breed book', bookHtml('want', tabs(), wantHtml(draft, names, picture, pinned, step, kinds, why, (w) => ofItsKind(draft!.species, w[0]).includes(w[1]) || ((bred().jars.length > 0 || hasLab(isle())) && canHave(isle(), draft!.species, w)), { hall: hasLab(isle()), cashM: isle().cashM, buyM: on.buyM(draft.species), egg: eggsNow().some((e) => e.clutch.species === draft!.species && !e.clutch.eggs[e.egg]!.wrote) }, hadBy(isle(), draft), step ? daysSaid(pinned ? want! : draft, step) : '', firstSaid(step, draft.species), step && !firstSaid(step, draft.species) ? wayHtml(step) : ''))]
    }
    const a = penOwned(page.area, page.a), b = penOwned(page.area, page.b), now = readingOf(page.area)?.brood
    if (!a || !b || !now) return null
    // Two of a kind that lays only on more land than there is here do not breed for being put together.
    const mate = pairsNow(now, page.a), plots = roomLacks(areaOf(isle(), page.area)!, a.species)
    return ['breed match', matchHtml(a, b, inSight(page.area, page.a).map((o) => ({ o, now: o.at.kind === 'pen' && o.at.pen === mate })), names, want, picture, mate === page.b, labOf(page.area, a, b), mate === page.b ? restOf(page.area, page.a, '') : '', plots === null ? null : `${capped(BREEDS_IN(plots))}.`)]
  }

  const twinButton = (area: HeartId, pen: number): string => {
    const p = penById(areaOf(isle(), area)!.site, pen)!, m = twinM(p.species)
    const sure = twice.asks(`twin:${pen}`)
    return `<button class="wide${sure ? ' sure' : ''}" data-b="twin" data-id="${pen}" ${isle().cashM >= m ? '' : unpaid(m)} title="${esc(SAY_LAB.twin(p.name, LAB.twinDays))}">${sure ? SURE(money(m)) : `Clone ${money(m)}`}</button>`
  }
  /** The first jar opens the laboratory's door, and she says where that is; the rest are quietly put with it. */
  const tellJar = (j: Jar): void => {
    const what = COPY_NAME[j.copy]
    if (j.of === null) { on.say(NURSE, SAY_LAB.jarSent(j.copy), 9); return }
    const kin = bred().kin.findLast((k) => k.name === j.of), shows = kin ? copySays(kin.species, j.copy, 2) : what
    if (bred().jars[0] === j || bred().jars.length === 1) on.say(NURSE, hasLab(isle()) ? SAY_LAB.jarHere(shows) : SAY_LAB.jarFar(shows), 13)
  }
  let jarsSeen = bred().jars.length
  const tellJars = (): void => { for (const j of bred().jars.slice(jarsSeen)) if (j.of === null) tellJar(j); jarsSeen = bred().jars.length }

  return {
    hasWall,
    mayWall: () => hasWall() || bred().want !== null || familyOpen(),
    tell(h) {
      const i = isle()
      switch (h.kind) {
        case 'laid': {
          const c = areaOf(i, h.area)?.brood?.clutches.find((x) => x.key === h.key)
          on.float(h.area, c && c.eggs.length > 1 ? `${c.eggs.length} eggs` : 'An egg', true)
          on.sound('island.young', 0.5)
          // What he has told her he looks for is in one of them: she says so, and the line leads to the lamp (R393).
          const call = c && bred().looks ? callOf(i, c) : null
          if (call && !(call.why.kind === 'drawn' && call.why.it)) { const text = SAY_NURSE.calls(h.parents[0], h.parents[1], call.why, h.species); on.say(NURSE, () => (areaOf(isle(), h.area)?.brood?.clutches.some((x) => x.key === h.key && !x.settled) ? text : null), 12); on.leads(text, () => open({ kind: 'lamp', area: h.area, clutch: h.key })) }
          // Of the first, which differ in size alone, the bar says that they wait, and no more (eggsWait.ts).
          if (h.met && h.met !== 'size' && c && !call) {
            const { met: t } = h, copy = c.eggs.flatMap((e) => shown(e.genes, t))[0]?.copy
            if (t === 'marking' ? copy : copy === 'deep') on.say(NURSE, t === 'marking' ? SAY_BREED.rule : SAY_BREED.deep, 11)
            // The page with the four squares, shown once, as the rule it draws is told (day-3, D206: found after three weeks, "clearer than all the words of the nurse").
            const pair = areaOf(i, h.area)?.site.pens.filter((p) => c.of.includes(p.who ?? -1)) ?? []
            if (t === 'marking' && pair.length === 2) on.leads(SAY_BREED.rule, () => { on.find({ kind: 'pen', area: h.area, pen: pair[0]!.id }); open({ kind: 'match', area: h.area, a: pair[0]!.id, b: pair[1]!.id }) })
          }
          return true
        }
        case 'nurse': on.float(h.area, `+${money(h.paidM)}`, true); if (!bred().looks) on.once('nurse', NURSE, SAY_BREED.nurse(h.n, money(h.paidM)), 8); return true
        case 'hatched': {
          on.float(h.area, `${h.name} hatched`, true)
          on.sound('island.young')
          // She speaks when it is news: the nearest yet to the one he drew. The rest is a word over the yard.
          const { want } = bred(), near = towards(want, h.species, h.genes)
          const best = Math.max(0, ...ownedOf(i, HATCHERY.growDays).filter((o) => o.name !== h.name).map((o) => towards(want, o.species, o.genes)?.has ?? 0))
          if (near && !near.it && near.has > best) on.say(NURSE, SAY_BREED.nearest(h.name), 8)
          const at = readingOf(h.area)
          if (at && yardFull(at.area)) on.once(`full:${Math.floor(i.day / 7)}`, NURSE, SAY_BROOD.full, 6)
          return true
        }
        case 'grown': {
          on.float(h.area, `${h.name} grew up`, true)
          // Of the one he drew nothing is said but on its own card (hisOwn.ts): neither how a grown one is housed, nor who would buy it.
          if (bred().got.some((g) => g.who === areaOf(i, h.area)?.brood?.young.find((y) => y.key === h.key)?.who)) return true
          if (on.once('grown', NURSE, SAY_BROOD.grown(h.name), 9)) return true
          // Somebody asked for one like it: said once for each letter.
          const o = bred().orders.map((x) => ({ x, go: mayGo(i, x).find((g) => g.who.name === h.name && g.who.at.kind === 'young') })).filter((q) => q.go && (q.go.share === 1 || q.x.wants.length > 1)).sort((p, q) => sentM(q.x, q.go!.who, q.go!.share) - sentM(p.x, p.go!.who, p.go!.share))[0]
          if (o) on.once(`fits:${o.x.key}`, null, SAY_ORDER.fits(h.name, ORDER_FROM[o.x.id]!), 8)
          return true
        }
        case 'home':
          on.float(h.area, `${h.name} sold`, true)
          return true
        case 'got': draft = null; return true
        case 'jar': tellJar(h.jar); return true
        case 'order': {
          const o = bred().orders.find((x) => x.key === h.key)
          const want = o && forHis(isle(), o) ? bred().want : null
          // Of each animal he draws the first of those who ask for one like it is spoken of; the others hang on the board. A press on the line opens it.
          const from = o ? ORDER_FROM[o.id]! : null, first = h.key === 1, text = from && (first ? SAY_ORDER.first(from) : want ? SAY_ORDER.like(from) : null)
          if (text && (first || on.once(`like:${want!.name}`, null, text, 9))) {
            if (first) on.say(null, text, 9)
            on.leads(text, () => open({ kind: 'book', tab: 'orders' }))
          }
          on.sound('ui.card', 0.6)
          return true
        }
        default: return false
      }
    },
    frame({ quiet, mouse, clock }) {
      if (asking && askedOn !== isle()) { askedOn = isle(); if (asking.done()) { on.hush(asking.text); asking = null } }
      on.portraits.frame()
      let now = pageHtml()
      if (page && !now) { page = null; now = null }
      sheet.hidden = now === null
      if (now) set(sheet, now[0], now[1])
      const { want } = bred()
      strip.hidden = quiet || want === null || page !== null
      if (strip.hidden || !want) return
      // On the way to its words they stay as he read them: their time was up, or the next step was another, and the name he went for was gone under his hand (2027-01-02).
      const box = strip.getBoundingClientRect(), on_ = mouse !== null && mouse.x >= box.left && mouse.x <= box.right && mouse.y >= box.top && mouse.y <= box.bottom
      stripHeld = heldOver(stripHeld, strip, mouse, !on_, [box], clock)
      if (stripHeld?.going && !on_ && box.width > 0) return
      const step = nextStep(isle(), want), nest = firstSaid(step, want.species), { wants, now: next } = stepSays(step, want.species, hasLab(isle())), says = wants + next
      // What is to be done next is shown for a while when it is another word than before.
      if (says !== stripSays.text) stripSays = { text: says, till: performance.now() + STRIP_NEW }
      set(strip, `breed wantstrip${performance.now() < stripSays.till ? ' new' : ''}`, stripHtml(want, step, picture, hasLab(isle()), isle().cashM, nest ? '' : wayHtml(step), nearest(), nest))
    },
    born: (species, genes) => bornHtml(species, genes, met(), bred().want, why, breedOf(bred(), species, genes)?.name),
    young: (species, genes, coat) => on.portraits.young(species, genes, coat ?? null),
    grown: (species, genes, coat) => on.portraits.of(species, genes, coat ?? null),
    mate: mateOf,
    buyer(area, pen, thanM) {
      const b = buyerOf(area, pen)
      return b && b.paysM >= thanM + 0.05 ? buyerHtml(b, sends.waits()) : ''
    },
    mates: (area, pen) => (bred().clutches > 0 && inSight(area, pen).length ? `<button class="wide" data-b="match" data-id="${pen}">Mates and egg chances</button>` : '') + restOf(area, pen, 'wide') +
      (hasLab(isle()) && areaOf(isle(), area)?.brood ? twinButton(area, pen) : ''),
    places(who) {
      const area = who.at.kind === 'young' ? who.at.area : on.active(), rows = places(area, { ...who, name: '', who: undefined, coat: undefined })
      return rows.map((p) => `<button data-b="swap" data-pen="${p.pen}" data-at='${JSON.stringify(who.at)}' title="${esc(SAY_BREED.swap(p.name))}">Swap with ${esc(p.name)}</button>`).join('')
    },
    use: {
      pages: () => bred().clutches > 0,
      rests: restsOf,
      near: (species, genes) => nearHtml(towards(bred().want, species, genes)),
      calls: (c) => calls(isle(), c),
      month: on.hatches,
      looks: () => (!mayTell() ? null : bred().looks ? SAY_NURSE.short(bred().looks!, bred().want?.name ?? null, couples()) : SAY_NURSE.every),
      spare(a) {
        return spareIn(isle(), a.area).map((y) => y.key)
      },
    },
    shows(species, genes) {
      const rows = rowsOf(species, genes, met()), family = breedOf(bred(), species, genes)?.name, n = nearHtml(towards(bred().want, species, genes))
      return rows.length ? `<small class="dim" style="display:block;line-height:1.2">${family ? `<b>${esc(family)}.</b> ` : ''}${esc(lookSays(species, genes, met()))} ${n}</small>${n ? `<small class="step">${esc(SALE_SAYS.step(towards(bred().want, species, genes)?.it))}</small>` : ''}` : ''
    },
    saleTill: () => SALE_SAYS.till(staysFor({ day: isle().day, bred: { ...bred(), asked: null } }, 'triceratops')),
    saleFoot(species) {
      const genes = forSale(isle(), species), { want, asked } = bred(), here = met()
      // The one thing of it he would miss most: what he drew before anything, a crown before a stripe.
      const all = here.flatMap((t) => (t === 'coat' || t === 'size' ? [] : shown(genes, t).filter((s) => ofItsKind(species, t).includes(s.copy)).map((s) => ({ t, copy: s.copy }))))
      const rank = (x: { readonly t: Trait; readonly copy: Copy }): number => (want?.species === species && copiesOf(want.genes, x.t).includes(x.copy) ? 0 : x.t === 'crown' ? 1 : x.t === 'marking' ? 2 : 3), top = all.sort((p, q) => rank(p) - rank(q))[0]
      if (!top) return ''
      const nights = staysFor(isle(), species), till = cap(SALE_SAYS.till(nights))
      if (nights === null) return `<div class="room good">${esc(till)}.</div>`
      if (asked?.species === species && asked.what[1] === top.copy) return `<div class="room good">${esc(till)}. ${esc(SALE_SAYS.finds)}</div>`
      return `<div class="room good">${esc(till)}.<button data-b="ask" data-s="${species}" data-t="${top.t}" data-v="${top.copy}" ${isle().cashM >= MARKET.askM ? '' : unpaid(MARKET.askM)}>${esc(SALE_SAYS.find(species, top.copy, money(MARKET.askM)))}</button></div>`
    },
    sign: () => wishSignHtml(bred().want, picture),
    goal: (hall = false) => goalHtml(bred().want, picture) + (hall && hasLab(isle()) ? `<button data-b="page" data-v="lab">${TAB.lab}</button>` : ''),
    hint() {
      const i = isle(), a = areaOf(i, on.active())
      if (!a) return false
      const none = !i.areas.some((x) => x.brood)
      if (none && i.cashM < NURSERY.priceM + 1) return false
      const { pens } = a.site, seers = pens.flatMap((p) => pens.filter((q) => q.id > p.id && q.species === p.species && mayPair(a, p, q)).map((q) => [p, q] as const))
      const watched = seers.map((pq) => ({ pq, by: pq.map((p) => ({ p, hunter: watcherOf(a, p) })).find((x) => x.hunter !== null) }))
      if (watched.some((w) => !w.by)) return false
      // Two that like each other, and a hunter looks on: nothing would come of a nursery, and she says so before one is paid for as well as after.
      const w = none || a.brood?.clutches.length === 0 ? watched[0] : undefined
      if (w?.by) return ask(`watched:${w.by.p.id}:${w.by.hunter}`, watchedSays(a, w.pq, w.by.hunter!, w.by.p), 11, () => { const now = areaOf(isle(), a.id), p = now && penById(now.site, w.by!.p.id); return !now || !p || watcherOf(now, p) === null })
      const apart = a.brood?.clutches.length === 0 && !seers.length ? pens.flatMap((p) => pens.filter((q) => q.id > p.id && q.species === p.species).map((q) => [p, q] as const))[0] : undefined
      return apart !== undefined && ask(`apart:${apart[0].id}:${apart[1].id}`, WAY_SAYS.apart(apart[0].name, apart[1].name), 11, () => { const now = areaOf(isle(), a.id), [p, q] = apart.map((o) => now && penById(now.site, o.id)); return !now || !p || !q || mayPair(now, p, q) })
    },
    brings(thing) {
      const i = isle()
      switch (thing) {
        // What the hall of the hatchery has besides nests; the animal he would make, once one of his own is out of its shell; a family that has earned a name.
        case 'looks': { if (!on.once('looks', NURSE, SAY_NURSE.offer, 14)) return false; on.leads(SAY_NURSE.offer, () => open({ kind: 'nurse' })); return true }
        case 'laboratory': return !labSeen && on.once('lab', NURSE, SAY_LAB.open, 12)
        case 'family': { const kin = breedToName(i, HATCHERY.growDays); return kin !== null && on.once(`family:${kin.species}:${kin.shows.map((s) => s[1]).join()}`, NURSE, SAY_BREEDS.ready(kin.who.map((o) => o.name)), 10) }
        case 'nursery': { const pair = freePair(i, on.active()); return pair ? ask('nursery', SAY_BREED.nursery(...pair), 11, () => isle().areas.some((x) => x.brood)) : on.once('nursery', NURSE, SAY_BREED.noPair, 11) }
        default: return false
      }
    },
    seen: (area, clutch) => lamps.has(`${area}:${clutch}`),
    saw(area) { for (const c of areaOf(isle(), area)?.brood?.clutches ?? []) lamps.add(`${area}:${c.key}`) },
    wants: () => on.heard('nursery') && !isle().areas.some((x) => x.brood),
    open, book: () => tabs().map(({ tab, n }) => ({ id: tab, name: tabSays(tab, n), n: tabCounts(tab, n) })), isOpen: (clutch) => page !== null && (clutch === undefined || (page.kind === 'lamp' && page.clutch === clutch)),
    panels: [sheet, strip],
    dispose() { overlay.removeEventListener('click', onClick); for (const el of [style, sheet, strip]) el.remove(); on.portraits.dispose() },
  }
}