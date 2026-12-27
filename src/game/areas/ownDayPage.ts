/**
 * A day of his own on the island's page (R388): its card and the rehearsal beside it, what a click on the ground means while that lies open, and
 * its evening: the slow clock, the view that goes along, the waltz, the last ride and the photograph, as on the zoo's last day (running/runGame.ts).
 */
import type { Scene } from 'three'
import type { SoundCue } from '../../contract/view.ts'
import type { AreaAct } from '../../core/areas/acts.ts'
import { ownDayAhead, ownDayNow } from '../../core/areas/ownDay.ts'
import type { IsleRun } from '../../core/areas/run.ts'
import { areaOf } from '../../core/areas/state.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { lastTrain as lastOfTrains, runFor } from '../../core/frontback/coaster.ts'
import { penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import { middleOf as pieceMiddle } from '../../core/frontback/pieces.ts'
import { rideById } from '../../core/frontback/rides.ts'
import { pieceUnder } from '../../core/view/gardenView.ts'
import { RUN_CLOCK } from '../../core/data/running.ts'
import { ofDay } from '../../core/running/clock.ts'
import { OWN_DAY_WORDS, ownDayLine, ownDayPrint, ownDayView, writersThere, type OwnDayView } from '../../core/view/ownDayView.ts'
import { follow, viewOf, type Follow } from '../../gfx/rigs/follow.ts'
import { halfHeight, stepFor } from '../../gfx/rigs/iso.ts'
import type { Keepsake } from '../app/gameSave.ts'
import type { InAir } from '../builder/lived.ts'
import type { AnimalPose } from '../builder/roam.ts'
import type { Light } from '../running/dusk.ts'
import { GOODNIGHT, musicOf } from '../running/eveningMusic.ts'
import { createWalkPage } from '../running/walkPage.ts'
import { EVENING, pictureAt, ridesTick, whereNow } from '../running/walkTime.ts'
import { createOwnDayCard } from './ownDayCard.ts'
import { createOwnDayShow, type Walking } from './ownDayShow.ts'
import type { IslandView } from './areasScene.ts'

export interface OwnDayHost {
  run(): IsleRun
  /** The area in view; null where the whole island is, or one that is not his. */
  active(): HeartId | null
  view(): IslandView
  enter(area: HeartId): void
  /** The view goes there. */
  glide(to: IslandView): void
  act(a: AreaAct): boolean
  cue(c: SoundCue): void
  photograph(at: InAir): string
  kept(k: Keepsake): void
  pause(): void
  paused(): boolean
  /** Which of the clock's speeds. */
  speed(): number
  /** Something is in his hand, or a page is open. */
  busy(): boolean
  /** Where a car of a ride of the area in view is now. */
  seat(ride: number, car: number, k: number): { readonly x: number; readonly y: number; readonly z: number } | null
}
export interface OwnDayPage {
  readonly el: HTMLElement
  toggle(): void
  isOpen(): boolean
  /** It has the page: his evening is on and nothing else is said. */
  shows(): boolean
  /** Escape: true when it was for this. */
  puts(): boolean
  /** Ticks a second while they go round; null at any other time. */
  pace(): number | null
  /** The tick the rides are drawn at meanwhile; null at any other time. */
  ridesAt(frac: number): number | null
  /** The view as it goes along by itself; null while it is his. */
  goes(seconds: number): IslandView | null
  /** He has moved the view. */
  letGo(): void
  /** What stands over the island while the card is open. */
  signs(): readonly { readonly key: string; readonly text: string; readonly gold: boolean; readonly x: number; readonly z: number }[]
  /** A click on the ground, in the area's metres; true when it was for the day. */
  click(at: { readonly x: number; readonly z: number } | null, cell: number | null): boolean
  frame(frac: number, seconds: number, life: number, poses: Map<string, AnimalPose>, top: number): Walking | null
  /** What one of those who have written to him says from the crowd now, and where he stands. */
  voice(): { readonly from: string; readonly says: string; readonly at: { readonly x: number; readonly z: number } } | null
  /** The hour and the lights the ground is drawn by. */
  light(hour: number, lights: readonly Light[], seconds: number): { readonly hour: number; readonly lights: readonly Light[] }
  /** After the frame is drawn: the photograph. */
  rendered(): void
  /** Under the clock. */
  line(): { readonly can: boolean; readonly says: string | null; readonly title: string } | null
  dispose(): void
}

const KEEPSAKE_HALF = 0.8
/** Seconds into the walk at which the first of those who wrote is heard, how long each is, and from one to the next. */
const VOICE = { first: 9, lasts: 4.6, every: 8 } as const
/** Seconds in which the light goes down for the rehearsal, and comes up again. */
const DIMS = 1.1
const eased = (x: number): number => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }

export function createOwnDayPage(scene: Scene, overlay: HTMLElement, host: OwnDayHost): OwnDayPage {
  const show = createOwnDayShow(scene)
  const sound = (name: SoundCue['sound'], volume = 1, more: Partial<SoundCue> = {}): void => host.cue({ sound: name, at: null, volume, ...more })
  const there = (at: { readonly x: number; readonly z: number }): { x: number; y: number; z: number } => { const s = areaSpec(host.active() ?? 'landing'); return { x: s.x + at.x, y: 2, z: s.z + at.z } }
  let now: Walking | null = null, along: { readonly x: number; readonly z: number; readonly step: number } | null = null, way: Follow | null = null
  let dim = 0, dimTo = 20, lit: ((own: readonly Light[]) => readonly Light[]) | null = null
  let lastTrain: { readonly x: number; readonly y: number; readonly z: number } | null = null, went = -1
  let voices: { from: string; says: string }[] = [], spoke = -1, nextVoice = 0, speaking: { from: string; says: string; at: { x: number; z: number }; till: number } | null = null
  let clock = 0, phrase: string | null = null, phraseTo = 0, flashed = -1, taken = -1

  const card = createOwnDayCard(overlay, {
    held(asked) { const ok = host.act({ do: 'ownDay', asked }); if (ok) sound('verdict.met', 0.7); else sound('ui.refuse'); return ok },
    off() { const ok = host.act({ do: 'noOwnDay' }); if (ok) sound('island.coin'); return ok },
    picked(action, id, asked) {
      if (action === 'name' || action === 'words') return
      // Held somewhere else: the view goes there, once the day is read anew.
      if (held_ !== asked.area) { held_ = asked.area; goesTo = true }
      sound('ui.click', 0.6)
      // A place in the sky answers at once.
      if (action === 'sky' && asked.sky.includes(Number(id))) { const at = middleOf(Number(id)); if (at) { show.walk.rocket(at.x, at.z); sound('sky.rises', 0.7, { at: there(at) }) } }
    },
  })
  let held_: HeartId | null = null, goesTo = false
  const there_ = (v: OwnDayView): void => { held_ = v.asked.area; goesTo = false; if (host.active() !== v.asked.area) host.enter(v.asked.area); if (v.way.length) host.glide(wayIn(v.asked.area, v.way)) }
  const middleOf = (id: number): { x: number; z: number } | null => {
    const v = card.view(), site = v && areaOf(host.run().isle, v.asked.area)?.site, pen = site?.pens.find((p) => p.id === id)
    if (pen) { const { front, back } = penEnds(pen), a = front >= 0 ? front : pen.corner, b = back >= 0 ? back : a; return { x: ((xOf(a) + xOf(b)) / 2 + 0.5) * M, z: ((yOf(a) + yOf(b)) / 2 + 0.5) * M } }
    const at = site && host.seat(id, 0, 0)
    return at ? { x: at.x, z: at.z } : null
  }
  /** Over the island while he lays it out: at each thing he has pointed at whether they go past it, and over a house before the way that it is (D320). */
  const signs = (): { key: string; text: string; gold: boolean; x: number; z: number }[] => {
    const v = card.view(), site = v && areaOf(host.run().isle, v.asked.area)?.site
    if (!site || host.active() !== v.asked.area) return []
    const s = areaSpec(v.asked.area), cell = (c: number): { x: number; z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
    const over = (id: number): { x: number; z: number } | null => {
      const piece = id < 0 ? site.decor?.find((d) => d.id === -id) : undefined, pen = site.pens.find((p) => p.id === id), front = pen ? penEnds(pen).front : -1, door = rideById(site, id)?.stops[0]?.door
      return piece ? pieceMiddle(piece) : pen ? cell(front >= 0 ? front : pen.corner) : door !== undefined && door >= 0 ? cell(door) : null
    }
    const sign = (key: string, text: string, gold: boolean, at: { x: number; z: number } | null) => (at ? [{ key, text, gold, x: s.x + at.x, z: s.z + at.z }] : [])
    return [...v.stops.flatMap((t) => sign(`stop:${t.id}`, OWN_DAY_WORDS.stop[t.is](t.name), t.is === 'past', over(t.id))), ...v.hides.flatMap((h, i) => sign(`hides:${i}`, OWN_DAY_WORDS.behind, false, cell(h.at)))]
  }
  /** What he has pointed at goes into the day, or comes out of it; false where it is nothing of what the card asks for. */
  const pointed = (v: OwnDayView, at: { readonly x: number; readonly z: number } | null, cell: number | null): boolean => {
    const area = host.active(), site = area && areaOf(host.run().isle, area)?.site
    if (!site || cell === null) return false
    const points = card.points(), owner = site.owner[cell] ?? -1, pen = site.pens.find((p) => p.id === owner || penEnds(p).front === cell)
    if (points === 'who') { if (pen) card.picks('who', `${area}:${pen.id}`); return pen !== undefined }
    // What the way goes past and what goes up is of the area it is held in.
    if (area !== v.asked.area) return false
    if (points === 'water') { const wet = site.terrain[cell] === 'water'; if (wet) card.picks('water', String(cell)); return wet }
    const ride = [...(site.lines ?? []), ...(site.coasters ?? [])].find((x) => x.id === owner)
    const piece = points === 'past' && at ? pieceUnder(site, at.x, at.z) : null, id = pen?.id ?? ride?.id ?? (piece ? -piece.id : null)
    if (id !== null) card.picks(points, String(id))
    return id !== null
  }
  const page = createWalkPage(overlay, {
    along(at, step) { if (at === null) { along = null; way = null } else along = { ...at, step } },
    goesAlong: () => along !== null,
    title: () => ownDayNow(host.run().isle)?.name ?? '',
    pause: () => host.pause(),
    click: () => sound('ui.click', 0.6),
  })
  /** The view that has the whole way in it, in what the card leaves of the window. */
  const wayIn = (area: HeartId, way: readonly number[]): IslandView => {
    const s = areaSpec(area), at = way.map((c) => ({ x: s.x + (xOf(c) + 0.5) * M, z: s.z + (yOf(c) + 0.5) * M }))
    // Along the screen: right is east and north, up is west and north, and the ground is seen at half its depth.
    const across = at.map((p) => (p.x - p.z) * Math.SQRT1_2), deep = at.map((p) => (p.x + p.z) * Math.SQRT1_2), mid = (a: readonly number[]): number => (Math.min(...a) + Math.max(...a)) / 2, wide = (a: readonly number[]): number => Math.max(...a) - Math.min(...a)
    const aspect = innerWidth / innerHeight, card_ = Math.min(0.5, 372 / innerWidth), half = Math.max(70, wide(deep) / 4 + 34, wide(across) / 2 / aspect / (1 - card_) + 24)
    const r = mid(across) - card_ * half * aspect, d = mid(deep)
    return { x: (d + r) * Math.SQRT1_2, z: (d - r) * Math.SQRT1_2, half }
  }
  const evening = () => show.evening(host.run())
  const read = (picked: Parameters<typeof ownDayView>[2]): ReturnType<typeof ownDayView> => { const r = host.run(); return ownDayView(r.isle, r.tick, picked) }

  return {
    el: card.el,
    toggle() {
      card.toggle()
      sound('ui.card', 0.7)
      if (!card.isOpen()) return
      const v = read(null)
      if (v) there_(v)
    },
    isOpen: () => card.isOpen(),
    shows: () => page.shows(),
    puts: () => page.puts() || card.close(),
    pace: () => show.pace(host.run()),
    ridesAt(frac) { const run = show.pace(host.run()) === null ? null : evening(); return run && ridesTick(run, frac) },
    goes(seconds) {
      if (!along) { way = null; return null }
      const s = areaSpec(host.active() ?? 'landing'), v = host.view()
      way = follow(way, { target: { x: v.x, z: v.z }, step: stepFor(v.half) }, { target: { x: s.x + along.x, z: s.z + along.z }, step: along.step }, seconds)
      const next = viewOf(way)
      return { x: next.target.x, z: next.target.z, half: halfHeight(next.step) }
    },
    letGo() { along = null; way = null },
    signs,
    click(at, cell) {
      const v = card.view()
      if (!v || host.busy()) return false
      // While the card lies open a click on the ground is for the day, or for nothing: an animal's own card had come up over it.
      if (!pointed(v, at, cell)) sound('ui.refuse', 0.5)
      return true
    },
    frame(frac, seconds, life, poses, top) {
      const r = host.run(), day = ownDayNow(r.isle)
      clock += seconds
      card.frame(r.isle, read, top)
      const slow = show.pace(r) !== null
      // They set out: whoever has nothing in his hand is there.
      if (slow && day && went !== day.on) { went = day.on; if (host.active() !== day.area && !host.busy()) host.enter(day.area) }
      const plan = card.view()
      if (plan && goesTo) there_(plan)
      now = show.frame(r, host.active(), plan, frac, seconds, life, host.view().half, poses, lastTrain)
      const tries = now?.tries === true, run = now?.run ?? null
      lit = now ? now.lit : null
      if (now && (tries || slow || ofDay(r.tick) >= EVENING.fetched)) dimTo = now.hour
      dim = Math.min(1, Math.max(0, dim + (tries ? seconds : -seconds) / DIMS))
      if (tries || !day || !run) { if (!tries) lastTrain = null; page.frame([], null, false, true, false, seconds, null); return now }

      // The last ride of all: the view goes with its last train.
      const { ride } = run.lastDay!, track = now!.part === 'ride' && ride !== null ? run.park.coasters?.find((c) => c.id === ride) : undefined, laid = track && runFor(track)
      lastTrain = now!.part === 'ride' && ride !== null ? host.seat(ride, track && laid ? lastOfTrains(laid, track.trains) : 0, 2) ?? lastTrain : null
      const by = lastTrain ? { x: lastTrain.x - lastTrain.y * Math.sqrt(1.5), z: lastTrain.z - lastTrain.y * Math.sqrt(1.5), half: 28 } : now!.focus
      page.frame(slow ? now!.walkers : [], by, host.paused(), !host.busy(), ofDay(r.tick) >= EVENING.over, seconds, now!.part ? { part: now!.part, ride: run.lastDay!.rideName } : null)
      const up = show.walk.sent(), open = show.walk.opened()
      if (up.n) sound('sky.rises', 0.8, { at: there(up) })
      if (open.n) sound('sky.rocket', Math.min(1.3, 0.7 + open.n * 0.15), { at: there(open) })
      if (show.walk.cheers() > 0) sound('park.crowd', show.walk.cheers())
      for (const c of show.walk.called()) { const p = run.park.pens.find((q) => q.id === c.pen); if (p) sound('animal.call', 0.6, { at: there(c), by: p.species }) }
      // One after another while they go by, each from beside whoever is out there then.
      const walks = slow && now!.part === null ? now!.walkers.filter((w) => w.is === 'goes') : []
      if (walks.length && spoke !== day.on) { spoke = day.on; voices = [...writersThere(r.isle)]; nextVoice = clock + VOICE.first }
      if (speaking && (clock > speaking.till || !slow)) speaking = null
      if (!speaking && walks.length && voices.length && clock > nextVoice) { const w = walks[voices.length % walks.length]!; speaking = { ...voices.shift()!, at: { x: w.x + 9, z: w.z - 9 }, till: clock + VOICE.lasts }; nextVoice = clock + VOICE.every }
      const part = slow && !host.paused() ? whereNow(run, frac) : null, plays = part && musicOf(part, RUN_CLOCK.speeds[host.speed()]!, pictureAt(run.lastDay!))
      if (plays && plays.key !== phrase) {
        if (plays.into < 0.4 && clock > phraseTo - 0.2) { sound('evening.phrase', 1, { count: plays.count, beat: plays.beat }); phraseTo = clock + 0.2 }
        phrase = plays.key
      }
      if (!slow && phrase && phrase !== 'night' && ofDay(r.tick) >= EVENING.over) { if (page.shows()) sound('evening.phrase', 0.9, { count: GOODNIGHT.count, beat: GOODNIGHT.beat }); phrase = 'night' }
      return now
    },
    voice: () => speaking,
    light(hour, lights) {
      if (now && !now.tries) return { hour: now.hour, lights: now.lit(lights) }
      const k = eased(dim)
      return k <= 0 ? { hour, lights } : { hour: hour + (Math.max(hour, dimTo) - hour) * k, lights: lit ? lit(lights) : lights }
    },
    rendered() {
      const day = now && !now.tries ? ownDayNow(host.run().isle) : null
      if (!now || !day) return
      if (now.since > pictureAt(now.run.lastDay!) && flashed !== day.on) { flashed = day.on; page.flashes(); sound('evening.camera'); return }
      if (flashed !== day.on || taken === day.on) return
      taken = day.on
      const sky = day.sky.length > 0, at = now.focus, kept: Keepsake = { url: host.photograph({ x: at.x + (sky ? 6 : 0), y: 0, z: at.z + (sky ? 6 : 0), half: at.half * (sky ? KEEPSAKE_HALF : 1) }), says: ownDayPrint(day, host.run().isle.guests) }
      host.kept(kept)
      page.takes(kept)
      sound('park.crowd', 1.4)
    },
    line() {
      const r = host.run(), l = ownDayLine(r.isle, r.tick)
      return l && { ...l, title: ownDayAhead(r.isle)?.name ?? OWN_DAY_WORDS.button }
    },
    dispose() { page.dispose(); card.dispose(); show.dispose() },
  }
}
