/**
 * The island of areas in the page (`?areas=1`, R251 to R254): the clock that runs by itself, the view that goes from
 * the whole island down into an area and back, what is in the hand, and the panels. The rules are src/core/areas; the
 * drawing is areasScene.ts and areasUi.ts. Loaded by main.ts for that address and nowhere else.
 */
import { Group, type Object3D } from 'three'
import { handPreview, type Placement } from '../../assets/looks/brochure/index.ts'
import type { EntityView } from '../../contract/view.ts'
import type { SoundCue } from '../../contract/view.ts'
import { CLOCK, HATCHERY, HEART, HEARTS, LETTERS, RIDE, TOWN, WISHES, areaSpec, type AreaId, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { SKY_SOUND } from '../../core/data/skySound.ts'
import { FB_SPECIES, type FenceKind } from '../../core/data/frontBack.ts'
import { isHunterKind, type HunterKind, type PreyKind } from '../../core/data/island.ts'
import { areaAct, landIsle, tryAct, type AreaAct, type Tried } from '../../core/areas/acts.ts'
import { fitCells, fitCorners, partSide, type Part } from '../../core/areas/fits.ts'
import { afterAct, passDay } from '../../core/areas/month.ts'
import { decodeIsle } from '../../core/areas/save.ts'
import { LENT_M, groundOf, newArea } from '../../core/areas/site.ts'
import { loudCells, readIsle, viewCells, type AreaReading } from '../../core/areas/reading.ts'
import { coveredBy, fanOf, shadeOf } from '../../core/areas/net.ts'
import { atJeepGate, jeepGateCells, rangeLand, rectCells, reshaped } from '../../core/areas/range.ts'
import { readRide, rideGates, rideOn } from '../../core/areas/ride.ts'
import { areaOf, nextArea, type Area, type Happened, type Isle } from '../../core/areas/state.ts'
import { wishNow, type Wish } from '../../core/areas/wishes.ts'
import type { ZooAtTheMove } from '../../core/island/state.ts'
import { H, N, TURNS, W, cellOf, penEnds, sideOf, squareCells, xOf, yOf, type Turn } from '../../core/frontback/park.ts'
import type { Stage } from '../../gfx/stage.ts'
import { builtEntities, penEntities } from '../builder/fbScene.ts'
import { money, moneyDelta } from '../builder/panels.ts'
import { mountMute, rememberedMute } from '../sound/mute.ts'
import type { SoundScene } from '../sound/scene.ts'
import { createSoundPlayer } from '../sound/sound.ts'
import { repainted } from '../../core/data/coatMix.ts'
import { mid, rangeFence, resortPiece } from './areaEntities.ts'
import type { Held } from './areaStage.ts'
import { createAreasScene, type IslandView } from './areasScene.ts'
import { mountAreasUi, type Inspect, type Tab, type Tool, type UiModel } from './areasUi.ts'
import { ANIMAL_PLURAL, LETTER_FROM, REFUSED, SAY, SIGHT_NAME, VIEW_NAME, WISH_SAYS } from './areasWords.ts'
import { huntersOf } from '../../core/areas/hatchery.ts'
import { SAY_BROOD, others, penLines, whoIs } from './broodWords.ts'
import { nestWashes } from './broodHand.ts'
import { tipHtml } from './broodUi.ts'
import { lookoutPiece } from './cliffs.ts'
import { facesNet, lookoutLines, mastInHand } from './cliffHand.ts'
import { createGroundMarks, type Wash } from './groundMarks.ts'

export interface AreasStart {
  readonly seed: number
  readonly headless: boolean
  readonly zoo: Pick<ZooAtTheMove, 'cashM' | 'crates'>
  /** An island to open on (a save, a scripted player's); absent: the landing. */
  readonly isle?: Isle | undefined
  readonly onChange?: (isle: Isle) => void
}
export interface AreasHooks {
  isle(): Isle
  view(): IslandView
  /** Checks only: an act as the player would make it. */
  act(a: AreaAct): boolean
  step(seconds: number): void
  enter(id: AreaId): void
  /** Checks only: another island in this one's place. */
  put(text: string): void
  /** Checks only: stands the view, with no glide. */
  look(v: IslandView): void
  cost(): ReturnType<ReturnType<typeof createAreasScene>['cost']>
  dispose(): void
}

/** Half the view's height, metres, past which the whole island is in view and an area's tools are put away. */
const WHOLE_FROM = 470
const NEAREST = 24
/** One notch of the wheel, and the seconds a glide takes. */
const ZOOM = 1.28
const GLIDE = 0.9
const PALETTE_SHARE = 0.15
/** Where the hatchery's news is told from: over its hall of eggs, and over the yard. */
const INCUBATOR = cellOf(15, 4), YARD = cellOf(14, 9)
/** Seconds a line stands before another may take its place. */
const READ = 4

export function openAreas(stage: Stage, start: AreasStart): AreasHooks {
  const canvas = stage.renderer.domElement
  let isle: Isle = start.isle ?? landIsle(start.seed, start.zoo)
  const scene = createAreasScene(stage)
  const marks = createGroundMarks(scene.over3d)
  const player = start.headless ? null : createSoundPlayer(rememberedMute())
  const mute = player ? mountMute(player) : null
  let cues: SoundCue[] = []
  const sound = (name: SoundCue['sound'], volume = 1): void => void cues.push({ sound: name, at: null, volume })

  let active: HeartId = 'landing'
  /** An area for sale the view has gone down to: drawn whole and alive, as one of ours is. */
  let looking: HeartId | null = null
  let tab: Tab = 'animals'
  let tool: Tool | null = null
  let turn: Turn = 'south'
  let inspect: Inspect | null = null
  let speed = 1
  let pointer: { x: number; y: number } | null = null
  /** The corner a fence began at, and the loop drawn so far. */
  let from: number | null = null
  let line: number[] = []
  /** The pteranodon the view follows (R275). */
  let watch: number | null = null
  let line$: { who: HeartId | null; text: string; since: number; until: number } | null = start.isle ? null : { who: null, text: SAY.landed, since: 0, until: 14 }
  const waiting: { who: HeartId | null; text: string; seconds: number; wish?: number }[] = []
  let floats: { x: number; z: number; text: string; good: boolean; age: number }[] = []
  let clock = 0, dayDue = 0, cashShown = isle.cashM
  const said = new Set<string>()

  const aspect = (): number => innerWidth / Math.max(1, innerHeight)
  let view = start.isle ? scene.whole(aspect()) : scene.whole(aspect())
  let glide: { from: IslandView; to: IslandView; t: number; seconds: number } | null = null
  const glideTo = (to: IslandView, seconds = GLIDE): void => { glide = { from: view, to, t: 0, seconds } }

  // ---------------------------------------------------------------- the areas for sale, as a new owner would find them
  const fresh = new Map<HeartId, Isle>()
  const forSale = (): AreaReading[] => HEARTS.filter((h) => areaSpec(h).priceM !== null && !areaOf(isle, h)).map((h) => {
    let i = fresh.get(h)
    if (!i) { i = { ...landIsle(isle.seed, { cashM: 0, crates: [] }), areas: [newArea(isle.seed, h, 0)] }; fresh.set(h, i) }
    return readIsle(i).areas[0]!
  })

  // ---------------------------------------------------------------- saying things
  const say = (who: HeartId | null, text: string, seconds = 6, wish?: number): void => {
    // A line stands long enough to be read before another takes its place.
    if (line$ && line$.text !== text && clock < Math.min(line$.until, line$.since + READ)) { if (!waiting.some((w) => w.text === text)) waiting.push({ who, text, seconds, ...(wish === undefined ? {} : { wish }) }); return }
    line$ = { who, text, since: clock, until: clock + seconds }
    sound('advisor.say', 0.8)
  }
  const once = (key: string, who: HeartId | null, text: string, seconds = 7): void => { if (!said.has(key)) { said.add(key); say(who, text, seconds) } }
  const wishSaid = new Map<HeartId, number>()
  const sayWish = (h: HeartId): void => { const w = wishNow(isle, h); if (w) say(h, WISH_SAYS[w.id], 9, isle.wishes[h] ?? 0) }

  const localOf = (id: HeartId, cell: number): { x: number; z: number } => { const s = areaSpec(id), p = mid(cell); return { x: s.x + p.x, z: s.z + p.z } }
  const float = (at: { x: number; z: number }, text: string, good: boolean): void => { floats = [...floats, { ...at, text, good, age: 0 }].slice(-8) }

  const tell = (happened: readonly Happened[]): void => {
    for (const h of happened) {
      if (h.kind === 'month') sound('park.month', 0.7)
      if (h.kind === 'out') {
        const area = areaOf(isle, h.area), pen = area?.site.pens.find((p) => p.id === h.pen)
        if (pen) float(localOf(h.area, pen.corner), `${h.name} got out ${moneyDelta(-h.billM)}`, false)
        sound('park.siren', 0.6)
        say(null, h.steps >= 40 ? SAY.outFar(h.name, money(h.billM)) : SAY.out(h.name, h.steps, money(h.billM)), 6)
      }
      if (h.kind === 'starved') once(`starved:${h.area}:${h.range}:${Math.floor(isle.day / 360)}`, h.area, SAY.starved(h.n, ANIMAL_PLURAL[h.of] ?? h.of), 7)
      if (h.kind === 'shot' || h.kind === 'sold') { const g = areaOf(isle, h.area) && groundOf(areaOf(isle, h.area)!, h.range); if (g) float(localOf(h.area, g.cells[Math.floor(g.cells.length / 2)]!), `${h.n} ${h.kind} +$${h.paidM.toFixed(1)}M`, true) }
      if (h.kind === 'letter') {
        const f = LETTER_FROM[h.id]
        say(null, h.how === 'more' ? SAY.more(f) : h.how === 'missed' ? SAY.missed(f) : SAY.met(f, moneyDelta(h.paidM)), 7)
        sound(h.how === 'met' ? 'verdict.met' : h.how === 'late' ? 'verdict.metLate' : h.how === 'more' ? 'verdict.bridge' : 'verdict.missed')
      }
      if (h.kind === 'laid') {
        float(localOf(h.area, INCUBATOR), 'An egg', true)
        once('laid', h.area, SAY_BROOD.laid(h.parents[0], h.parents[1], h.species))
      }
      if (h.kind === 'hatched') {
        float(localOf(h.area, YARD), `${h.name} hatched`, true)
        say(h.area, SAY_BROOD.hatched(h.name, h.species, h.coat, h.parents), 7)
        sound('island.young')
        if (!h.coat) once('paintParents', h.area, SAY_BROOD.paint, 7)
        const b = areaOf(isle, h.area)?.brood
        if (b && b.young.length >= HATCHERY.room) once(`full:${Math.floor(isle.day / 360)}`, h.area, SAY_BROOD.full, 6)
      }
      if (h.kind === 'grown') {
        float(localOf(h.area, YARD), `${h.name} is grown`, true)
        if (!said.has('grown')) once('grown', h.area, SAY_BROOD.grown(h.name), 9)
      }
      if (h.kind === 'wish') {
        say(h.heart, SAY.wish(moneyDelta(h.paidM)), 3.5)
        sound('island.coin')
      }
    }
  }

  // ---------------------------------------------------------------- the clock: home/running-days joins here
  const runClock = (seconds: number): void => {
    if (speed === 0) return
    dayDue += (seconds * CLOCK.speeds[speed - 1]!) / CLOCK.daySeconds
    for (let n = 0; dayDue >= 1 && n < 8; n++) {
      dayDue -= 1
      const p = passDay(isle)
      isle = p.isle
      tell(p.happened)
      if (isle.day % 10 === 0) start.onChange?.(isle)
    }
    if (isle.cashM < 0) once('debt', null, SAY.debt)
  }

  // ---------------------------------------------------------------- acts
  const doAct = (a: AreaAct, at?: number): boolean => {
    const out = areaAct(isle, a)
    if (!out.ok) {
      const t = REFUSED(out.refusal)
      if (at !== undefined && 'area' in a) float(localOf(a.area as HeartId, at), t, false)
      else say(null, `${t}.`, 3)
      sound('ui.refuse')
      return false
    }
    isle = out.isle
    if (out.priceM !== 0 && at !== undefined && 'area' in a) float(localOf(a.area as HeartId, at), moneyDelta(-out.priceM), out.priceM < 0)
    const after = afterAct(isle)
    isle = after.isle
    tell(after.happened)
    start.onChange?.(isle)
    return true
  }
  const putDown = (): void => { turned = false; tool = null; from = null; line = [] }

  const enter = (id: AreaId): void => {
    const owned = areaOf(isle, id)
    looking = !owned && HEARTS.includes(id as HeartId) ? id as HeartId : null
    if (owned) { setActive(id as HeartId); glideTo(scene.over(id, aspect(), PALETTE_SHARE)) } else glideTo({ ...scene.over(id, aspect(), 0), half: scene.over(id, aspect(), 0).half * 1.7 })
    inspect = null
    sound('ui.pick', 0.6)
  }
  const setActive = (id: HeartId): void => {
    looking = null
    if (id === active) return
    active = id
    inspect = null
    if (tool && ['move', 'range', 'loop', 'mast', 'lookout'].includes(tool.kind)) putDown()
    if ((tab === 'loop' && id !== 'stables') || (tab === 'young' && id !== 'hatchery')) tab = 'animals'
    watch = null
    // The cliffs open on their net until somebody can see it.
    const cliffs = areaOf(isle, id)?.sky
    if (cliffs && !cliffs.lookouts.length) tab = 'net'
    else if (tab === 'net' && !cliffs) tab = 'animals'
    if (!areaOf(isle, id)) return
    const seen = isle.wishes[id] ?? 0
    if (wishSaid.get(id) !== seen) { wishSaid.set(id, seen); sayWish(id) }
  }

  /** The first time the hatchery's ground is washed gold or red, its nurse says which is whose. */
  const nestsLesson = (t: Tool): void => {
    const p = partOf(t), a = readIsle(isle).areas.find((q) => q.area.id === active)
    if (!p || !a?.brood) return
    const species = 'pen' in p.part ? p.part.pen : null
    const lone = species && a.brood.parents.find((q) => q.mate === null && q.pen !== p.ignore && a.area.site.pens.some((o) => o.id === q.pen && o.species === species))
    if (lone) once('gold', active, SAY_BROOD.gold(whoIs(a, lone.pen)), 9)
    const hunter = huntersOf(a.area).find((h) => h.species !== species && h.id !== p.ignore)
    if (hunter) once('red', active, SAY_BROOD.red(whoIs(a, hunter.id)), 9)
  }

  const hold = (t: Tool | null): void => {
    const same = JSON.stringify(t) === JSON.stringify(tool)
    putDown()
    inspect = null
    if (!same && t) {
      tool = t
      if (t.kind === 'loop') { const g = rideGates(active); line = g ? [g.out] : []; tab = 'loop'; once('loop', null, SAY.loop, 9) }
      if (t.kind === 'range') once(t.give ? 'give' : 'range', null, t.give ? SAY.give : SAY.range, 8)
      nestsLesson(t)
      if (t.kind === 'crate' && isle.crates.every((c) => !c.raised)) once('crates', null, SAY.crates, 9)
    }
    sound('ui.pick', 0.7)
  }

  const ui = mountAreasUi(document.body, {
    tab(t) {
      tab = t
      putDown()
      sound('ui.click', 0.6)
      // The riders' tab has one thing to do while there is no loop.
      if (t === 'loop' && !areaOf(isle, active)?.ride) hold({ kind: 'loop' })
    },
    hold,
    speed(n) { speed = n; sound('ui.click', 0.6) },
    whole() { watch = null; glideTo(scene.whole(aspect())); if (tool?.kind !== 'crate') putDown(); inspect = null; sound('ui.click', 0.6) },
    enter,
    buy(id) {
      if (!doAct({ do: 'buy', area: id })) return
      sound('park.plot')
      const h = id as HeartId
      setActive(h)
      wishSaid.set(h, isle.wishes[h] ?? 0)
      glideTo(scene.over(id, aspect(), PALETTE_SHARE), 1.6)
      sayWish(h)
    },
    close() { inspect = null },
    wheel(e) { onWheel(e) },
    line() { if (line$) line$ = { ...line$, until: clock } },
    act(name, d) {
      const id = Number(d.id ?? d.pen ?? d.range), area = active
      const site = (action: Extract<AreaAct, { do: 'site' }>['action']): boolean => doAct({ do: 'site', area, action })
      switch (name) {
        case 'turn': turnHand(); break
        case 'loan': if (doAct({ do: 'loan', take: d.v === '1' })) sound('island.coin'); break
        case 'planes': if (doAct({ do: 'planes' })) sound('build.resort'); break
        case 'lot': if (doAct({ do: 'lot', area, range: Number(d.range), kind: d.kind as PreyKind | HunterKind })) { sound('island.crate'); warnRange(Number(d.range)) } break
        case 'wish': sayWish(d.v as HeartId); if (view.half > WHOLE_FROM) enter(d.v as HeartId); break
        case 'flyer': if (doAct({ do: 'flyer', area })) { sound('island.crate'); const f = areaOf(isle, area)!.sky!.flyers.at(-1)!; inspect = { kind: 'flyer', id: f.id }; putDown() } break
        case 'nameFlyer': doAct({ do: 'dressFlyer', area, flyer: id, name: d.v! }); break
        case 'paintFlyer': if (doAct({ do: 'dressFlyer', area, flyer: id, coat: d.v! })) sound('ui.click'); break
        case 'sellFlyer': if (doAct({ do: 'sellFlyer', area, flyer: id })) { inspect = null; watch = null; sound('island.coin') } break
        case 'watch': watch = watch === id ? null : id; sound('ui.click'); break
        case 'unmast': if (doAct({ do: 'mast', area, cell: id, down: true })) { inspect = null; sound('island.coin') } break
        case 'moveLookout': { tool = { kind: 'lookout', moving: id }; const l = areaOf(isle, area)?.sky?.lookouts.find((q) => q.id === id); if (l) turn = l.turn; inspect = null; sound('ui.pick'); break }
        case 'inspect': inspect = d.kind === 'loop' ? { kind: 'loop' } : { kind: d.kind as 'pen', id }; putDown(); sound('ui.card', 0.7); break
        case 'name': site({ type: 'rename', id, name: d.v! }); break
        case 'paint': if (site({ type: 'paint', id, coat: repainted(areaOf(isle, area)?.site.pens.find((p) => p.id === id)?.coat, d.v!) })) sound('ui.click'); break
        case 'nameYoung': doAct({ do: 'young', area, key: id, to: { name: d.v! } }); break
        case 'paintYoung': if (doAct({ do: 'young', area, key: id, to: { coat: repainted(areaOf(isle, area)?.brood?.young.find((y) => y.key === id)?.coat, d.v!) } })) sound('ui.click'); break
        case 'sellYoung': if (doAct({ do: 'young', area, key: id, to: 'sell' }, YARD)) { inspect = null; sound('island.coin') } break
        case 'crateYoung': {
          const key = isle.nextCrate
          if (!doAct({ do: 'young', area, key: id, to: 'crate' })) break
          hold({ kind: 'crate', key })
          tab = 'animals'
          once('crateYoung', area, SAY_BROOD.crate(isle.crates.at(-1)!.name), 9)
          sound('island.crate')
          break
        }
        case 'move': { tool = { kind: 'move', id }; const p = areaOf(isle, area)?.site.pens.find((q) => q.id === id); if (p) turn = p.turn; inspect = null; sound('ui.pick'); break }
        case 'moveResort': { tool = { kind: 'resort', moving: id }; const r = areaOf(isle, area)?.resorts.find((q) => q.id === id); if (r) turn = r.turn; inspect = null; sound('ui.pick'); break }
        case 'cratePen': if (doAct({ do: 'crate', area, pen: id })) { inspect = null; tab = 'animals'; sound('island.crate') } break
        case 'sell': if (site({ type: 'sell', id })) { inspect = null; sound('island.coin') } break
        case 'fence': if (site({ type: 'fence', id, fence: d.v as FenceKind })) sound('ui.place'); break
        case 'tower': if (site({ type: 'tower', id })) sound('build.tower'); break
        case 'pullDown': if (doAct({ do: 'pullDown', area, resort: id })) { inspect = null; sound('ui.place') } break
        case 'keep': doAct({ do: 'keep', area, range: id, n: Number(d.v) }); sound('ui.click', 0.5); break
        case 'hunt': if (doAct({ do: 'hunt', area, range: id, on: d.v === '1' })) sound('ui.click'); break
        case 'give': tool = { kind: 'range', id, give: true }; inspect = null; once('give', null, SAY.give, 7); break
        case 'openUp': if (doAct({ do: 'openUp', area, range: id })) { inspect = null; sound('ui.place') } break
      }
    },
  })
  const warnRange = (id: number): void => {
    const r = readIsle(isle).areas.find((a) => a.area.id === active)?.ranges.find((q) => q.range.id === id)
    if (r?.range.pack && r.starvesIn !== null && r.starvesIn < 6) say(active, SAY.tooMany(ANIMAL_PLURAL[r.range.pack.kind] ?? r.range.pack.kind, r.starvesIn), 7)
  }
  /** The player has turned what is in the hand: a lookout then stays as he turned it. */
  let turned = false
  const turnHand = (): void => { turned = true; turn = TURNS[(TURNS.indexOf(turn) + 1) % 4]!; hand = null; sound('ui.turn', 0.7) }

  // ---------------------------------------------------------------- the hand
  /** The cell of the area in view under the pointer, or null. */
  const cellAt = (p: { x: number; y: number } | null): number | null => {
    const g = p && scene.groundAt(p.x, p.y)
    if (!g) return null
    const s = areaSpec(active), c = cellOf(Math.floor((g.x - s.x) / M), Math.floor((g.z - s.z) / M))
    return c < 0 ? null : c
  }
  const partOf = (t: Tool): { part: Part; ignore: number } | null => {
    const area = areaOf(isle, active)
    if (!area) return null
    if (t.kind === 'crate') { const c = isle.crates.find((q) => q.key === t.key); return c ? { part: { pen: c.species }, ignore: -1 } : null }
    if (t.kind === 'pen') return { part: { pen: t.species }, ignore: -1 }
    if (t.kind === 'building') return { part: { building: true }, ignore: -1 }
    if (t.kind === 'resort') return { part: { resort: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'lookout') return { part: { lookout: true }, ignore: t.moving ?? -1 }
    if (t.kind === 'move') { const p = area.site.pens.find((q) => q.id === t.id); return p ? { part: { pen: p.species }, ignore: p.id } : { part: { building: true }, ignore: t.id } }
    return null
  }
  const actOf = (t: Tool, corner: number): AreaAct | null => {
    const area = active
    if (t.kind === 'crate') return { do: 'uncrate', area, crate: t.key, corner, turn }
    if (t.kind === 'pen') return { do: 'site', area, action: { type: 'pen', species: t.species, corner, turn, fence: 'wire' } }
    if (t.kind === 'building') return { do: 'site', area, action: { type: 'building', kind: t.what, corner, turn } }
    if (t.kind === 'resort') return { do: 'resort', area, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }
    if (t.kind === 'lookout') return { do: 'lookout', area, corner, turn, ...(t.moving === undefined ? {} : { moving: t.moving }) }
    if (t.kind === 'move') return { do: 'site', area, action: { type: 'move', id: t.id, corner, turn } }
    return null
  }

  interface HandNow { readonly key: string; readonly act: AreaAct | null; readonly tried: Tried | null; readonly held: Held | null; readonly lines: readonly string[]; readonly bad: boolean; readonly washes: readonly Wash[]; readonly three: { readonly root: Object3D; dispose(): void } | null; readonly stretch: readonly number[] | null }
  let hand: HandNow | null = null
  let fits: { key: string; corners: readonly number[]; cells: readonly number[] } | null = null
  const NONE: HandNow = { key: '', act: null, tried: null, held: null, lines: [], bad: false, washes: [], three: null, stretch: null }

  const money2 = (t: Extract<Tried, { ok: true }>): string => `<span class="n">${t.priceM >= 0 ? money(t.priceM) : `+${money(-t.priceM)}`}</span>`
  const worth = (t: Extract<Tried, { ok: true }>): string[] => {
    const out: string[] = []
    const w = Math.round(t.wanted)
    if (w !== 0) out.push(`<span class="n ${w > 0 ? 'good' : 'bad'}">${w > 0 ? '+' : ''}${w} ${Math.abs(w) === 1 ? 'guest wants' : 'guests want'} to come</span>`)
    if (w > 1 && t.guests < w * 0.4 && t.after.heldBy !== 'wanted') out.push(`<span class="bad">${t.after.heldBy === 'beds' ? SAY.noRooms : SAY.noSeats}</span>`)
    if (Math.abs(t.rooms) >= 1) out.push(`<span class="n ${t.rooms > 0 ? 'good' : 'bad'}">${t.rooms > 0 ? '+' : ''}${t.rooms} rooms</span>`)
    if (Math.abs(t.netM) >= 0.05) out.push(`<span class="n ${t.netM > 0 ? 'good' : 'bad'}">${moneyDelta(t.netM)} a month</span>`)
    return out
  }
  const ghost = (e: readonly EntityView[], ok: boolean): EntityView[] => e.map((x) => ({
    ...x, key: `held:${x.key}`, tint: ok ? 'ghostOk' : 'ghostBad', clip: x.clip === 'idle' ? null : x.clip,
    // Its animal at the size the pens' stand at this height of the view.
    ...(x.asset.startsWith('animal.') ? { scale: Math.max(1, Math.min(3, view.half / 45)), facing: 0.5 } : {}),
  }))

  const routeOf = (cells: readonly number[], parent: Int16Array, y: number): { x: number; z: number; y: number }[] | null => {
    if (!cells.length) return null
    const order = [...cells].reverse(), join = parent[order[0]!]!
    return (join >= 0 ? [join, ...order] : order).map((c) => ({ ...mid(c), y }))
  }

  /** What is in hand over the ground, worked out again only when something it stands on has changed. */
  const updateHand = (): void => {
    const area = areaOf(isle, active), hover = cellAt(pointer), mpp = (2 * view.half) / Math.max(1, innerHeight)
    if (!tool || !area || view.half > WHOLE_FROM) { if (hand !== NONE) { hand?.three?.dispose(); hand = NONE } return }
    const key = `${JSON.stringify(tool)}:${turn}:${hover}:${from}:${line.length}:${Math.round(isle.cashM * 2)}:${area.site.nextId}:${area.ranges.length}:${area.sky ? `${area.sky.masts.length}/${area.sky.lookouts.length}/${area.sky.flyers.length}` : ''}:${mpp.toFixed(2)}`
    if (hand?.key === key) return
    hand?.three?.dispose()
    const washes: Wash[] = []
    const loud = loudCells(area)
    const loudWash = (m: Uint8Array | null): void => { if (m) washes.push({ cells: Array.from({ length: N }, (_, c) => c).filter((c) => m[c]), colour: '#ed4034', opacity: 0.16, size: 1 }) }
    const done = (h: Partial<HandNow>): void => { hand = { ...NONE, washes, ...h, key } }

    if (tool.kind === 'range') {
      const toolId = tool.id
      const own = toolId === null ? [] : groundOf(area, toolId)?.cells ?? []
      const a0 = from ?? hover
      if (hover === null || a0 === null) return done({ lines: [], held: null })
      const rect = rectCells(a0, hover), act: AreaAct = { do: 'range', area: active, range: tool.id, from: a0, to: hover, ...(tool.give ? { give: true as const } : {}) }
      const cells = tool.give ? reshaped(area, tool.id, [], rect) : reshaped(area, tool.id, rect)
      const t = tryAct(isle, act)
      const land = rangeLand(area, cells)
      washes.push({ cells: tool.give ? rect.filter((c) => own.includes(c)) : cells, colour: t.ok || from === null ? '#ffd23f' : '#ed4034', opacity: from === null ? 0.18 : 0.34, size: 1 })
      // The jeeps' gate is lit while no range has reached it, and a range that would miss it says so.
      const gate = jeepGateCells(active), driven = area.ranges.some((r) => r.id !== toolId && atJeepGate(area, groundOf(area, r.id)!))
      if (gate.length && !driven && !cells.some((c) => gate.includes(c))) washes.push({ cells: gate, colour: '#1fb6e0', opacity: 0.8, size: 1 })
      if (from === null && !tool.give) return done({ lines: ['Drag to fence'], act: null })
      const misses = gate.length > 0 && !driven && !cells.some((c) => gate.includes(c))
      const lines = [`<span class="n">${land.cells} squares, feeds ${land.feeds}${land.water ? ', water' : ''}</span>`, ...(misses ? [`<span class="bad">${SAY.missesGate}</span>`] : []), ...(t.ok ? [money2(t)] : [`<span class="bad">${REFUSED(t.refusal)}</span>`])]
      return done({ act, tried: t, lines, bad: !t.ok, held: { entities: ghost(rangeFence({ id: 999, cells, front: -1 }, active), t.ok), pieces: [] } })
    }
    if (tool.kind === 'loop') {
      const stretch = hover === null ? null : rideOn(area, line, hover)
      const whole = [...line, ...(stretch ?? [])], g = rideGates(active)!
      const r = readRide(area, whole)
      const home = whole[whole.length - 1] === g.home
      const act: AreaAct | null = home ? { do: 'ride', area: active, line: whole } : null
      const t = act && tryAct(isle, act)
      washes.push({ cells: r.sights.map((s) => s.cell), colour: '#ffb928', opacity: 0.6 })
      const lines = hover !== null && !stretch ? ['<span class="bad">No way round</span>'] : [
        `<span class="n">${r.cells} squares${r.crossings ? `, <span class="bad">${r.crossings} crossings</span>` : ''}</span>`,
        `Passes ${r.sights.length ? r.sights.map((s) => SIGHT_NAME[s.sight]).join(', ') : 'nothing yet'}`,
        ...(r.wanted > 0 ? [`<span class="n good">${Math.round(r.wanted)} would ride</span>${r.saddles < r.wanted ? `, <span class="n">saddles for ${r.saddles}</span>` : ''}`] : []),
        ...(t ? [t.ok ? money2(t) : `<span class="bad">${REFUSED(t.refusal)}</span>`] : []),
      ]
      return done({ act, tried: t, stretch, lines, bad: hover !== null && !stretch, held: { entities: [], pieces: [], trail: { line: whole, home } } })
    }
    if (tool.kind === 'mast') return done(mastInHand(isle, area, hover, washes))
    const p = partOf(tool)
    if (!p) return done({})
    // What lies under the cliffs' net is dark, whatever is in the hand.
    const shade = area.sky ? shadeOf(area) : null
    if (shade) washes.push({ cells: coveredBy(area.sky!.masts), colour: 'lookout' in p.part ? '#1fb6e0' : '#0c3f52', opacity: 'lookout' in p.part ? 0.2 : 0.26, size: 1 })
    const side = partSide(p.part)
    // A lookout faces the net wherever it is held, until the player turns it himself.
    if ('lookout' in p.part && !turned && hover !== null) turn = facesNet(area, hover, p.ignore) ?? turn
    const fk = `${JSON.stringify(p)}:${turn}:${area.site.nextId}:${area.site.pens.length}:${area.resorts.length}:${area.ranges.map((r) => groundOf(area, r.id)!.cells.length).join()}:${area.ride?.length}`
    if (fits?.key !== fk) { const corners = fitCorners(area, p.part, turn, p.ignore); fits = { key: fk, corners, cells: fitCells(corners, side) } }
    washes.push({ cells: fits.cells, colour: '#fff7c9', opacity: 0.3 })
    if ('resort' in p.part || 'pen' in p.part) { loudWash(loud.strip); loudWash(loud.guns) }
    const nests = area.brood ? readIsle(isle).areas.find((q) => q.area.id === active)! : null
    const heldPen = (after: Area | null, cells: readonly number[]) => ('pen' in p.part ? { species: p.part.pen, id: p.ignore >= 0 ? p.ignore : after ? area.site.nextId : -1, cells } : null)
    if (hover === null && nests) washes.push(...nestWashes(nests, null, heldPen(null, [])))
    if (hover === null) return done({})
    // The part's middle under the pointer; near a place it fits, that place.
    const want = { x: xOf(hover) - ((side - 1) >> 1), y: yOf(hover) - ((side - 1) >> 1) }
    const clamp = (v: number, most: number): number => Math.max(0, Math.min(most, v))
    let corner = cellOf(clamp(want.x, W - side), clamp(want.y, H - side))
    if (!fits.corners.includes(corner)) {
      let top = 2.6
      for (const c of fits.corners) { const d = Math.max(Math.abs(xOf(c) - want.x), Math.abs(yOf(c) - want.y)) + 0.01 * (Math.abs(xOf(c) - want.x) + Math.abs(yOf(c) - want.y)); if (d < top) { top = d; corner = c } }
    }
    const act = actOf(tool, corner)!
    // Short of the money, the hand still says what the place is worth: a player saves for a place, not for a price.
    const asked = tryAct(isle, act), short = !asked.ok && asked.refusal.code === 'cash'
    const t = short ? tryAct({ ...isle, cashM: LENT_M }, act) : asked
    const after = t.ok ? areaOf(t.isle, active)! : null
    washes.push({ cells: squareCells(corner, side) ?? [], colour: t.ok && !short ? '#ffd23f' : '#ed4034', opacity: t.ok ? 0.4 : 0.55, size: 1 })
    if (nests) washes.push(...nestWashes(nests, after, heldPen(after, squareCells(corner, side) ?? [])))
    // What its rooms would look over.
    if ('resort' in p.part) washes.push({ cells: viewCells({ corner, side, turn }), colour: '#1fb6e0', opacity: 0.42, size: 1 })
    const entities: EntityView[] = 'pen' in p.part
      ? ghost(penEntities({ id: 998, corner, species: p.part.pen, turn, fence: 'wire' }), t.ok)
      : 'building' in p.part ? ghost(builtEntities({ id: 998, kind: tool.kind === 'building' ? tool.what : area.site.buildings.find((b) => b.id === p.ignore)!.kind, corner, turn, armoury: false }), t.ok) : []
    const pieces = 'resort' in p.part ? [resortPiece({ corner, side, turn }, 'held')] : []
    let three: HandNow['three'] = null
    if ('lookout' in p.part) {
      const deck = lookoutPiece({ corner, turn })
      three = { root: deck.root, dispose: () => deck.dispose() }
      washes.push({ cells: fanOf({ corner, turn }).filter((c) => shade?.[c]), colour: '#ffd23f', opacity: 0.42, size: 1 })
    }
    const lines: string[] = []
    if (!t.ok) lines.push(`<span class="bad">${REFUSED(t.refusal, areaOf(isle, active)?.site)}</span>`)
    else {
      const read = t.after.areas.find((q) => q.area.id === active)!
      const fresh = 'pen' in p.part ? read.site.pens.find((q) => q.pen.id === (p.ignore >= 0 ? p.ignore : area.site.nextId)) : null
      if ('pen' in p.part && fresh) {
        const row = read.pens.find((q) => q.pen === fresh.pen.id)!
        const spot = mid(penEnds(fresh.pen).front)
        const path = routeOf(t.laid.path, after!.site.pathParent, 0.2), lane = routeOf(t.laid.lane, after!.site.laneParent, 0.2)
        // A gold line to its mate, a red one to the hunter that sees it.
        const parent = read.brood?.parents.find((q) => q.pen === fresh.pen.id)
        const to = (id: number | null | undefined): { x: number; y: number; z: number }[] => { const o = after!.site.pens.find((q) => q.id === id), c = o ? cellOf(xOf(o.corner) + (sideOf(o.species) >> 1), yOf(o.corner) + (sideOf(o.species) >> 1)) : -1; return c < 0 ? [] : [{ ...mid(c), y: 4 }] }
        const placement: Placement = {
          spot: { ...spot, y: 2.8 }, stars: fresh.stars, guests: Math.round(t.wanted), seen: to(parent?.mate), spoils: [...fresh.spoiledBy.map((c) => ({ ...mid(c), y: 3 })), ...to(parent?.hunter)],
          ...(path ? { path: { cells: path, price: money(t.laid.pathM) } } : {}), ...(lane ? { lane: { cells: lane, price: money(t.laid.laneM) } } : {}),
        }
        three = handPreview(placement, mpp)
        // In the hatchery what it is to the nests comes first.
        lines.push(money2(t), ...(read.brood ? penLines(readIsle(isle).areas.find((q) => q.area.id === active)!, read, fresh.pen.id).map(tipHtml) : []), ...worth(t).slice(0, read.brood ? 2 : 4))
        if (fresh.lack === 'bowl') lines.push(`<span class="bad">${fresh.keeperSteps >= 0 ? SAY.farKeepers(fresh.keeperSteps, FB_SPECIES[fresh.pen.species].reach) : SAY.noKeepers}</span>`)
        if (fresh.lack === 'eye') lines.push('<span class="bad">Guests see the works from its front</span>')
        if (row.dark) lines.push('<span class="good">Under the net: it cannot get out</span>', '<span class="bad">and guests see half of it</span>')
        if (row.loud) lines.push(`<span class="bad">${row.loud === 'strip' ? 'In earshot of the planes' : 'In earshot of the guns'}</span>`)
        if (row.newCoat) lines.push('<span class="good">Nobody has seen a coat like it: it draws as a first</span>')
        else if (fresh.nth > 1) lines.push(`<span class="dim">The ${fresh.nth === 2 ? 'second' : 'third'} here draws less</span>`)
        const rated = readIsle(isle).areas.find((q) => q.area.id === active)!.rating
        if (read.rating < rated && read.rating <= 3) lines.push(`<span class="bad">Safety here ${rated} to ${read.rating}, of 10. Guests like 3 to 7</span>`)
        const was = readIsle(isle).areas.find((q) => q.area.id === active)!.ride, now = read.ride
        if (now && was && now.saddles > was.saddles) lines.push(`<span class="good">Carries ${now.saddles - was.saddles} riders</span>`)
        else if (HEART[active].ride && RIDE.saddles[fresh.pen.species] && fresh.keeperSteps > RIDE.reach) lines.push(`<span class="bad">${SAY.farGrooms(fresh.keeperSteps, RIDE.reach)}</span>`)
      } else if ('lookout' in p.part) {
        lines.push(money2(t), ...lookoutLines(read, p.ignore >= 0 ? p.ignore : area.site.nextId), ...worth(t))
      } else if ('resort' in p.part) {
        const r = read.resorts.find((q) => q.resort.id === (p.ignore >= 0 ? p.ignore : area.site.nextId))!
        lines.push(money2(t), `<span class="n ${r.loud ? 'bad' : 'good'}">${r.rooms} rooms${r.loud === 'strip' ? ': the planes' : r.loud === 'guns' ? ': the guns' : ''}</span>`, r.views.length ? `<span class="good">Looks out on ${r.views.map(VIEW_NAME).join(', ')}</span>` : '<span class="dim">Looks out on nothing</span>', ...worth(t).filter((l) => !l.includes('rooms')))
        if (read.brood) lines.push(...others(readIsle(isle).areas.find((q) => q.area.id === active)!, read).map(tipHtml))
      } else {
        lines.push(money2(t), ...worth(t))
        if (read.brood) lines.push(...others(readIsle(isle).areas.find((q) => q.area.id === active)!, read).map(tipHtml))
        if (tool.kind === 'building' && tool.what === 'yard') {
          const was = readIsle(isle).areas.find((q) => q.area.id === active)!.site.pens
          lines.push(SAY.feeds(read.site.pens.filter((q) => q.kept && !was.find((o) => o.pen.id === q.pen.id)?.kept).map((q) => q.pen.name)))
        }
        if (tool.kind === 'building' && tool.what === 'station') lines.push(`<span class="n">Safety here ${readIsle(isle).areas.find((q) => q.area.id === active)!.rating} to ${read.rating}, of 10</span>`)
      }
    }
    if (short && t.ok) lines[0] = `<span class="bad">${REFUSED((asked as Extract<Tried, { ok: false }>).refusal)}</span>`
    done({ act, tried: t, lines, bad: !t.ok || short, three, held: { entities, pieces } })
  }

  const click = (): void => {
    const c = cellAt(pointer)
    if (!tool || view.half > WHOLE_FROM) {
      if (view.half > WHOLE_FROM) { const g = pointer && scene.groundAt(pointer.x, pointer.y); const h = g && hoverArea(g); if (h) enter(h); return }
      inspect = flyerUnder(pointer) ?? (c === null ? null : pick(c))
      if (inspect?.kind !== 'flyer') watch = null
      if (inspect) sound('ui.card', 0.7)
      return
    }
    updateHand()
    if (tool.kind === 'loop') {
      if (hand?.act) { if (doAct(hand.act, line[Math.floor(line.length / 2)])) { sound('build.yard'); putDown() } return }
      if (hand?.stretch) { line = [...line, ...hand.stretch]; hand = null; sound('ui.place', 0.8) } else sound('ui.refuse')
      return
    }
    if (tool.kind === 'range') return
    if (!hand?.act || c === null) return
    const crated = tool.kind === 'crate' ? isle.crates.find((q) => q.key === (tool as { key: number }).key) : undefined
    const t = tool, at = 'corner' in hand.act ? hand.act.corner : hand.act.do === 'site' && 'corner' in hand.act.action ? hand.act.action.corner : c
    if (!doAct(hand.act, at)) return
    sound(t.kind === 'resort' || t.kind === 'lookout' ? 'build.resort' : t.kind === 'mast' ? 'build.tower' : t.kind === 'building' ? (t.what === 'yard' ? 'build.yard' : 'build.station') : t.kind === 'crate' ? 'island.crate' : 'build.pen')
    putDown()
    if (crated?.at && crated.at !== active) { scene.send(crated.at, active, crated.name); say(crated.at, SAY_BROOD.road(crated.name, areaSpec(active).name.toLowerCase()), 5) }
    if (t.kind === 'crate' && isle.crates.length) tool = { kind: 'crate', key: isle.crates[0]!.key }
    // A net is let out mast by mast.
    if (t.kind === 'mast') tool = t
  }
  const pick = (c: number): Inspect | null => {
    const area = areaOf(isle, active)
    if (!area) return null
    const id = area.site.owner[c]!
    if (area.ride?.includes(c)) return { kind: 'loop' }
    if (area.sky?.masts.includes(c)) return { kind: 'mast', id: c }
    if (area.sky?.lookouts.some((l) => l.id === id)) return { kind: 'lookout', id }
    if (area.site.pens.some((p) => p.id === id)) return { kind: 'pen', id }
    if (area.ranges.some((r) => r.id === id)) return { kind: 'range', id }
    const r = area.resorts.find((q) => squareCells(q.corner, q.side)?.includes(c))
    if (r) return { kind: 'resort', id: r.id }
    if (area.site.buildings.some((b) => b.id === id)) return { kind: 'building', id }
    const yard = area.brood && HEART[area.id].pieces.find((q) => q.what === 'nursery')
    if (yard && xOf(c) >= yard.x && xOf(c) < yard.x + yard.w && yOf(c) >= yard.y && yOf(c) < yard.y + yard.d) { tab = 'young'; const y = area.brood!.young[0]; return y ? { kind: 'young', id: y.key } : null }
    return null
  }
  /** The pteranodon under the pointer: near enough on the page, the nearest of them. */
  const flyerUnder = (p: { x: number; y: number } | null): Inspect | null => {
    if (!p) return null
    const s = areaSpec(active), reach = Math.max(16, Math.min(46, (9 * innerHeight) / (2 * view.half)))
    let best: Inspect | null = null, far = reach
    for (const f of scene.stageOf(active)?.flyers() ?? []) { const q = scene.toScreen(s.x + f.x, s.z + f.z, f.y), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < far) { far = d; best = { kind: 'flyer', id: f.id } } }
    return best
  }
  const hoverArea = (g: { x: number; z: number }): AreaId | null => {
    for (const h of HEARTS) { const s = areaSpec(h); if (g.x >= s.x && g.x < s.x + W * M && g.z >= s.z && g.z < s.z + H * M && (areaOf(isle, h) || areaSpec(h).priceM !== null)) return h }
    return null
  }

  // ---------------------------------------------------------------- the pointer, the wheel, the keys
  let press: { x: number; y: number; moved: boolean; grab: { x: number; z: number } | null; view: IslandView; button: number } | null = null
  const keys = new Set<string>()
  const clampView = (v: IslandView): IslandView => { const most = scene.whole(aspect()).half; return { x: Math.max(-200, Math.min(3000, v.x)), z: Math.max(-200, Math.min(1900, v.z)), half: Math.max(NEAREST, Math.min(most, v.half)) } }
  const zoom = (by: number, at: { x: number; y: number }): void => {
    glide = null
    const g = scene.groundAt(at.x, at.y) ?? { x: view.x, z: view.z }
    const most = scene.whole(aspect())
    const half = Math.max(NEAREST, Math.min(most.half, view.half * by)), k = half / view.half
    // Coming back up, the island settles into the middle of the window.
    const settle = by > 1 && half > WHOLE_FROM ? Math.min(1, (half - WHOLE_FROM) / (most.half - WHOLE_FROM)) : 0
    const v = { x: g.x + (view.x - g.x) * k, z: g.z + (view.z - g.z) * k, half }
    view = clampView({ x: v.x + (most.x - v.x) * settle, z: v.z + (most.z - v.z) * settle, half })
  }
  const onDown = (e: PointerEvent): void => {
    if (e.button === 2) return
    canvas.setPointerCapture(e.pointerId)
    pointer = { x: e.clientX, y: e.clientY }
    press = { x: e.clientX, y: e.clientY, moved: false, grab: scene.groundAt(e.clientX, e.clientY), view, button: e.button }
    if (tool?.kind === 'range' && e.button === 0 && from === null) from = cellAt(pointer)
  }
  const onMove = (e: PointerEvent): void => {
    pointer = { x: e.clientX, y: e.clientY }
    if (!press) return
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press.moved = true
    const draws = tool?.kind === 'range' && press.button === 0
    if (press.moved && press.grab && !draws) {
      const g = scene.groundAt(e.clientX, e.clientY)
      if (g) { glide = null; view = clampView({ ...view, x: view.x + press.grab.x - g.x, z: view.z + press.grab.z - g.z }); scene.look(view) }
    }
  }
  const onUp = (e: PointerEvent): void => {
    if (!press || e.button !== press.button) return
    const p = press
    press = null
    pointer = { x: e.clientX, y: e.clientY }
    if (tool?.kind === 'range' && p.button === 0) {
      // A drag fences from where it began to where it is let go; a click sets the first corner and the next click the other.
      const c = cellAt(pointer)
      if (!p.moved && from === c && !said.has('corner')) { said.add('corner'); return }
      if (p.moved || from !== c) {
        updateHand()
        const t = tool
        if (hand?.act && doAct(hand.act, c ?? undefined)) { sound('ui.place'); if (t.id === null || t.give) putDown() }
        from = null
        said.delete('corner')
      }
      return
    }
    if (!p.moved && p.button === 0) click()
  }
  const onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    if (watch !== null && e.deltaY > 0) watch = null
    const px = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY
    zoom(ZOOM ** Math.max(-3, Math.min(3, px / 90)), { x: e.clientX, y: e.clientY })
  }
  const onContext = (e: MouseEvent): void => {
    e.preventDefault()
    if (tool?.kind === 'loop' && line.length > 1) { line = line.slice(0, Math.max(1, line.length - 6)); hand = null; return }
    if (from !== null) { from = null; return }
    if (tool) putDown()
    else inspect = null
  }
  const onKey = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement) return
    keys.add(e.code)
    if (e.repeat) return
    if (e.code === 'KeyR') turnHand()
    if (e.code === 'Escape') { watch = null; if (tool || inspect) { putDown(); inspect = null } }
    if (e.code === 'Space') { e.preventDefault(); speed = speed === 0 ? 1 : 0 }
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') speed = Number(e.code.at(-1))
    if (e.code === 'Tab' || e.code === 'Home') { e.preventDefault(); view.half > WHOLE_FROM ? enter(active) : glideTo(scene.whole(aspect())) }
    if (e.code === 'Equal') zoom(1 / ZOOM, { x: innerWidth / 2, y: innerHeight / 2 })
    if (e.code === 'Minus') zoom(ZOOM, { x: innerWidth / 2, y: innerHeight / 2 })
  }
  const onKeyUp = (e: KeyboardEvent): void => void keys.delete(e.code)
  const onLeave = (): void => { if (!press) pointer = null }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.addEventListener('contextmenu', onContext)
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKeyUp)

  /** The area whose ground is in the middle of the view, once the view is down among them. */
  const followView = (): void => {
    if (glide || view.half > WHOLE_FROM) return
    const h = hoverArea({ x: view.x, z: view.z })
    if (h && (h !== active || looking) && areaOf(isle, h)) setActive(h as HeartId)
    else if (h && !areaOf(isle, h) && HEARTS.includes(h as HeartId)) looking = h as HeartId
  }

  // ---------------------------------------------------------------- the frame
  const three = new Group()
  scene.over3d.add(three)
  let threeShown: Object3D | null = null
  let opened = false
  const step = (seconds: number): void => {
    clock += seconds
    if (!opened) { opened = true; scene.look(view); if (!start.isle) { glide = { from: view, to: scene.over('landing', aspect(), PALETTE_SHARE), t: -0.9, seconds: 2.4 } } }
    runClock(seconds)
    if (glide) {
      glide.t = Math.min(1, glide.t + seconds / glide.seconds)
      const k = Math.max(0, glide.t), e = k * k * (3 - 2 * k), { from: a, to: b } = glide
      // The zoom eases by ratio, and the ground slides in step with it, so the way down is one straight fall.
      const half = a.half * (b.half / a.half) ** e, s = Math.abs(b.half - a.half) < 1 ? e : (half - a.half) / (b.half - a.half)
      view = { x: a.x + (b.x - a.x) * s, z: a.z + (b.z - a.z) * s, half }
      if (glide.t >= 1) glide = null
    } else if (watch !== null && !press) {
      // The view goes with it, a little behind, as a person's eye would.
      const s = areaSpec(active), f = scene.stageOf(active)?.flyers().find((q) => q.id === watch)
      if (!f) watch = null
      else {
        // What stands up is seen further up the page: the ground behind it is what the view stands over.
        const x = s.x + f.x - f.y * 1.22, z = s.z + f.z - f.y * 1.22, k = Math.min(1, seconds * 2.2)
        view = { x: view.x + (x - view.x) * k, z: view.z + (z - view.z) * k, half: view.half + ((view.half > 92 ? 60 : view.half) - view.half) * k }
      }
    } else if (keys.size) {
      const pan = view.half * 1.5 * Math.min(seconds, 0.1)
      const across = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
      const up = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
      if (across || up) view = clampView({ ...view, x: view.x + (across - 2 * up) * pan * Math.SQRT1_2, z: view.z + (-across - 2 * up) * pan * Math.SQRT1_2 })
    }
    followView()
    scene.look(view)
    updateHand()
    // Over an area for sale the hand is empty: what it holds is laid in the metres of one of ours.
    if (view.half > WHOLE_FROM * 1.6 || (looking && areaOf(isle, looking))) looking = null
    const now = looking ? NONE : hand ?? NONE
    if (threeShown !== (now.three?.root ?? null)) { threeShown?.removeFromParent(); threeShown = now.three?.root ?? null; if (threeShown) three.add(threeShown) }
    marks.show(view.half > WHOLE_FROM ? [] : now.washes)
    const r = readIsle(isle)
    scene.frame({ seconds, areas: r.areas, forSale: forSale(), active: looking ?? active, full: r.heldBy === 'beds', skip: tool?.kind === 'move' ? tool.id : -1, held: now.held, guests: isle.guests, crates: isle.crates })
    // Lines wait for one another.
    if (line$ && (clock >= line$.until || (waiting.length && clock > line$.since + READ))) line$ = null
    // A wish done while its line waited is not said.
    while (waiting.length && waiting[0]!.wish !== undefined && waiting[0]!.wish !== (isle.wishes[waiting[0]!.who!] ?? 0)) waiting.shift()
    if (!line$ && waiting.length) { const w = waiting.shift()!; line$ = { who: w.who, text: w.text, since: clock, until: clock + w.seconds }; sound('advisor.say', 0.8) }
    if (!line$) quiet(r)
    floats = floats.map((f) => ({ ...f, age: f.age + seconds })).filter((f) => f.age < 2.6)
    cashShown += (isle.cashM - cashShown) * Math.min(1, seconds * 6)
    const g = pointer && scene.groundAt(pointer.x, pointer.y)
    const wishes: Wish[] = HEARTS.flatMap((h) => { const w = wishNow(isle, h); return w ? [w] : [] })
    const model: UiModel = {
      isle, reading: r, active, whole: view.half > WHOLE_FROM, tab, tool, inspect, speed, wishes, line: line$, cashShown, watching: watch,
      tip: now.lines.length && pointer && !press?.moved || (now.lines.length && tool?.kind === 'range' && pointer) ? { ...pointer!, off: 22 + (tool && partOf(tool) ? (partSide(partOf(tool)!.part) * M * 0.72 * innerHeight) / (2 * view.half) : 0), lines: now.lines, bad: now.bad } : null,
      hoverArea: g && view.half > WHOLE_FROM ? hoverArea(g) : null,
      floats: floats.map((f) => { const p = scene.toScreen(f.x, f.z, 12); return { ...p, text: f.text, good: f.good, age: f.age } }),
      toScreen: scene.toScreen,
    }
    ui.draw(model)
    // The pteranodons are heard where they are, and only from near enough to see them do it.
    const near = Math.max(0, 1 - view.half / SKY_SOUND.fromHalfM), here = areaSpec(looking ?? active)
    for (const h of scene.stageOf(looking ?? active)?.heard() ?? []) if (near > 0) cues.push({ sound: h.sound, at: { x: here.x + h.x, y: 0, z: here.z + h.z }, volume: 0.35 + 0.65 * near })
    player?.play(cues, null, hears(r))
    cues = []
  }
  /** What the island sounds like from where the view stands: its sea, its animals, its guests (sound/scene.ts, the island's bed). */
  const hears = (r: ReturnType<typeof readIsle>): SoundScene => {
    const animals = r.areas.flatMap((a) => {
      const s = areaSpec(a.area.id), at = (c: number) => { const p = mid(c); return { x: s.x + p.x, z: s.z + p.z } }
      return [
        ...a.area.site.pens.map((p) => ({ at: at(p.corner), kind: p.species, hunts: isHunterKind(p.species) })),
        ...[...new Set(a.brood?.young.map((y) => y.young.species))].map((k) => ({ at: at(YARD), kind: k, hunts: false, herd: a.brood!.young.filter((y) => y.young.species === k).length, key: `yard:${k}` })),
        ...a.ranges.flatMap((q) => [q.range.prey, q.range.pack].flatMap((h) => (h ? [{ at: at(q.ground.cells[q.ground.cells.length >> 1]!), kind: h.kind, hunts: isHunterKind(h.kind), herd: h.n, key: `${a.area.id}:${q.range.id}:${h.kind}` }] : []))),
      ]
    })
    const guests = r.areas.flatMap((a) => (a.guests > 1 ? [{ at: { x: areaSpec(a.area.id).x + 360, z: areaSpec(a.area.id).z + 240 }, n: Math.round(a.guests) }] : []))
    const shore = Math.min(view.x + 60, view.z + 160, 3100 - view.x, 1900 - view.z)
    return { kind: 'island', centre: { x: view.x, z: view.z }, span: view.half * 2 * aspect(), coast: Math.max(0, Math.min(1, 1 - shore / 700)), town: TOWN, animals, guests }
  }
  /** With nothing said: the wish that opened, or what the money is for. */
  const quiet = (r: ReturnType<typeof readIsle>): void => {
    const h = view.half > WHOLE_FROM ? null : active
    const seen = h && areaOf(isle, h) ? isle.wishes[h] ?? 0 : null
    if (h && seen !== null && wishSaid.get(h) !== seen && !(h === 'landing' && isle.crates.length)) { wishSaid.set(h, seen); sayWish(h); return }
    if (r.heldBy === 'beds' && r.wanted > r.rooms + 6 && isle.day > 12) return once('firstBeds', null, SAY.firstBeds(r.rooms), 8)
    const next = nextArea(isle)
    if (next && isle.cashM > next.priceM! + 4 && isle.crates.length === 0) once(`buy:${next.id}`, null, SAY.buy, 8)
  }

  let last = performance.now(), raf = 0
  const loop = (t: number): void => {
    raf = requestAnimationFrame(loop)
    const s = Math.min(0.25, Math.max(0, (t - last) / 1000))
    last = t
    step(s)
  }
  if (!start.headless) raf = requestAnimationFrame(loop)

  return {
    isle: () => isle,
    view: () => view,
    act: (a) => doAct(a),
    step,
    enter,
    put(text) { const o = decodeIsle(text); if (o.ok) { isle = o.isle; fresh.clear() } },
    look(v) { opened = true; glide = null; view = v },
    cost: () => scene.cost(),
    dispose() {
      cancelAnimationFrame(raf)
      for (const [k, f] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointerleave', onLeave], ['wheel', onWheel], ['contextmenu', onContext]] as const) canvas.removeEventListener(k, f as EventListener)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
      hand?.three?.dispose()
      marks.dispose()
      ui.dispose()
      scene.dispose()
      mute?.remove()
      player?.dispose()
    },
  }
}
export { LETTERS, WISHES, sideOf }
