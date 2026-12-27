/**
 * The walk of the town's last day as the plan draws it (core/running/lastDay.ts, R382). His own animals are what goes round: each leaves its pen by
 * the keepers' gate when the park has shut, comes out of the tent at one end of the way (walkLine.ts), and goes past his rails between two rows of
 * lamps with its board before it, on a float with a piece of its pen under it or on its own feet between two keepers. The last of them stops where
 * there is most room about it, turns to the town and stays, and rockets go up over what he pointed at. Where each is, is walkTime.ts's to say.
 */
import { CanvasTexture, CircleGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, SRGBColorSpace, type Scene } from 'three'
import { guestScale, lookStock } from '../../assets/looks/brochure/index.ts'
import { WALKS_AT } from '../../assets/looks/brochure/day-pen.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { FLOAT, float, floatLamps, stringBulbs, strewn, tent, wayGlass, wayLamp, wayString } from '../../assets/looks/brochure/lastday/index.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView } from '../../contract/view.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { LAST_DAY } from '../../core/data/running.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { TURNS, penById, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { rideById } from '../../core/frontback/rides.ts'
import { MONTH_TICKS, ofMonth } from '../../core/running/clock.ts'
import { lastDayNow } from '../../core/running/lastDay.ts'
import type { Run } from '../../core/running/state.ts'
import { cellCentre } from '../builder/fbScene.ts'
import type { AnimalPose } from '../builder/roam.ts'
import { WALK_LIFE_INSTANCED } from '../builder/walkLife.ts'
import { LIT_UP, lampsAt, washOf, type Light } from './dusk.ts'
import { createSkyShow } from './skyShow.ts'
import { createTownCrowd, type Passing } from './townCrowd.ts'
import { HALF, type WalkLine } from './walkLine.ts'
import { EVENING, LOOKS_TO, MOUTH, byItsHead, closeOn, finaleAt, layOf, lightHour, lineFocus, lineUp, noseAt, pictureAt, somebodyGoes, type InLine, type Laid, type Part } from './walkTime.ts'

/** What the plan strews on a walk by itself. */
const ABOUT: ReadonlySet<string> = new Set(WALK_LIFE_INSTANCED)
/** Off the site, where nobody sees it. */
const OFF = { x: -500, z: -500 } as const
/** Metres a second a keeper's run goes over the ground at life size, and how many times that they are drawn at the least: they trot along beside the animals. */
const TROTS = 2.81, KEEPER = 1.6
/** The town is drawn no smaller than this, however near the view is: beside animals three times their size people as they are would be ants. */
const PEOPLE = 1.5
/** The light of the way's own lamps on its sand, less than a zoo's lamp gives: there is one every few steps. */
const GLOW = '#6e4218'
/** Seconds in which the last of them turns to the town. */
const TURNS_IN = 5
/** How the view draws off at the end, that the sky is in it: half its height in metres, how far up the picture it goes for that, and between which seconds. */
const OFF_TO = { half: 43, up: 22, from: 2.5, takes: 5.5 } as const

/** Where one of them is now, for the page: the name it is told by, and whether it is out of the tent, on its way or stands. */
export interface WalkerAt { readonly pen: number; readonly name: string; readonly last: boolean; readonly is: 'waits' | 'goes' | 'stands' | 'in'; readonly x: number; readonly z: number }
interface Spot { readonly x: number; readonly z: number }
export interface WalkNow {
  /** The plan's own things that are elsewhere now, by their key: what is other about them, or null for one that is not to be seen. */
  readonly moved: ReadonlyMap<string, Partial<EntityView> | null>
  readonly more: readonly EntityView[]
  /** Parasols, bins and stalls that stand on the way: they are put aside for the day. */
  readonly aside: (e: EntityView) => boolean
  /** What gives light on the ground this evening, the zoo's own among it but for those on the way. */
  readonly lit: (own: readonly Light[]) => readonly Light[]
  readonly walkers: readonly WalkerAt[]
  /** What there is to look at, and half the view's height in metres to see it by: the line from its first to its last, the last alone, the rockets, and the last again. The ride's is the page's own. */
  readonly focus: Spot & { readonly half: number }
  /** After the walk: which part of the evening it is, and the seconds since all the rockets went up at once (below nought before that). */
  readonly part: Part | null
  readonly since: number
  /** Metres from the middle of the way, once the town stands there and nobody else walks on it. */
  readonly off: (x: number, z: number) => number
}
export interface WalkShow {
  readonly still: Group
  readonly moving: Group
  readonly keys: () => { readonly still: string; readonly moving: string }
  /** `poses`: where each animal's own day has it (life.ts): those on their way out of their pens are walked in it. `train`: where the last ride is, while it goes. */
  frame(run: Run, frac: number, seconds: number, half: number, poses: Map<string, AnimalPose>, train: Spot | null): WalkNow | null
  /** Those that call to the town in this frame. */
  called(): readonly { readonly pen: number; readonly x: number; readonly z: number }[]
  /** How loud the town cheers from this frame on, 0 for not at all: as one of them comes out of the tent, and as the last has called to it. */
  cheers(): number
  /** One rocket, now, from here: where he has just pointed (areas/ownDayPage.ts). */
  rocket(x: number, z: number): void
  /** Rockets that went up, and that opened, in this frame. */
  sent(): { readonly n: number; readonly x: number; readonly z: number }
  opened(): { readonly n: number; readonly x: number; readonly z: number }
  dispose(): void
}

const eased = (x: number): number => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }

/** The pool of light that goes along with each of them: whole over the animal, and gone at its edge. */
function whitePool(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  if (g) {
    const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    for (const [at, ink] of [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.92)'], [0.78, 'rgba(255,255,255,.36)'], [1, 'rgba(255,255,255,0)']] as const) fade.addColorStop(at, ink)
    g.fillStyle = fade
    g.fillRect(0, 0, 64, 64)
  }
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  return map
}

export function createWalkShow(scene: Scene): WalkShow {
  const still = new Group(), moving = new Group(), stock = lookStock('builder'), town = createTownCrowd(scene), sky = createSkyShow(scene)
  let stood: { readonly of: Laid; readonly assets: readonly AssetInstance[]; readonly lights: readonly Light[]; readonly n: number } | null = null
  let floats = new Map<number, AssetInstance>(), floatKey = '', nth = 0, time = 0
  /** Where each stood when it was fetched. */
  const from = new Map<number, Spot>()
  /** Who has called on this day, and when by the page's time. */
  const calls = new Map<string, number>()
  /** When the town answers the last of them, by the page's time. */
  const cheers: number[] = []
  let calling: { pen: number; x: number; z: number }[] = [], cheer = 0
  /** Seconds to the next rocket, and how many there have been. */
  let nextRocket = 0, rockets = 0
  const cut = (draw: (m: Cut) => void, cast = true): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish(cast)) }

  // Over each of them and the sand it goes on: in it they have the colours they have by day, however late it is.
  const map = whitePool(), disc = new CircleGeometry(1, 28).rotateX(-Math.PI / 2), matrix = new Matrix4()
  const lamp = new MeshBasicMaterial({ map, depthTest: false, opacity: 0, ...LIT_UP }), pools = new InstancedMesh(disc, lamp, LAST_DAY.walkers)
  pools.frustumCulled = false; pools.renderOrder = 9001; pools.visible = false; scene.add(pools)
  /** How far through its steps each of them and those beside it are, by the ground it has gone over: seconds of its walk, and of a keeper's run; and where it was then. */
  const steps = new Map<number, { s: number; facing: number; walk: number; trot: number }>()

  const strike = (): void => {
    for (const a of [...(stood?.assets ?? []), ...floats.values()]) { a.root.removeFromParent(); a.dispose() }
    if (stood || floats.size) nth++
    stood = null
    floats = new Map()
    floatKey = ''
  }
  const raise = (of: Laid): void => {
    strike()
    const { line, lamps } = of, sides = [lamps.filter((l) => l.side > 0), lamps.filter((l) => l.side < 0)]
    const strings = sides.flatMap((s) => s.slice(1).flatMap((b, i) => (b.s - s[i]!.s < 17 ? [[s[i]!, b] as const] : [])))
    const first = line.at(MOUTH), last = line.at(line.long - MOUTH)
    const assets = [
      cut((m) => strewn(m, line.dots, HALF)),
      cut((m) => { for (const l of lamps) wayLamp(m, l.x, l.z); for (const [a, b] of strings) wayString(m, a, b) }),
      cut((m) => { for (const l of lamps) wayGlass(m, l.x, l.z); for (const [a, b] of strings) stringBulbs(m, a, b) }, false),
      cut((m) => { m.at([first.x, 0, first.z], Math.atan2(first.ux, first.uz), () => tent(m)); m.at([last.x, 0, last.z], Math.atan2(-last.ux, -last.uz), () => tent(m)) }),
    ]
    for (const a of assets) still.add(a.root)
    // One pool for two lamps that stand across from each other, on the sand between them.
    const lights = [...lamps.filter((l) => l.side > 0).map((l): Light => { const p = line.at(l.s); return { x: p.x, z: p.z, r: 11, ink: GLOW } }), ...[first, last].map((p): Light => ({ x: p.x, z: p.z, r: 13, ink: GLOW }))]
    stood = { of, assets, lights, n: ++nth }
  }
  const build = (park: FbPark, of: readonly InLine[]): void => {
    const key = of.map((w) => { const p = penById(park, w.pen)!; return w.deck ? `${w.pen}:${w.deck.long.toFixed(1)}:${JSON.stringify(p.look ?? null)}${p.fence}` : '' }).join('|')
    if (key === floatKey) return
    floatKey = key
    nth++
    for (const a of floats.values()) { a.root.removeFromParent(); a.dispose() }
    floats = new Map()
    for (const w of of) {
      if (!w.deck) continue
      const p = penById(park, w.pen)!, asset = cut((m) => float(m, { species: p.species, look: p.look, fence: p.fence, ...w.deck!, seed: p.id })), lamps = new Cut(stock)
      floatLamps(lamps, w.deck)
      asset.root.add(lamps.finish(false))
      asset.root.visible = false
      floats.set(w.pen, asset)
      moving.add(asset.root)
    }
  }

  let both: { readonly own: readonly Light[]; readonly n: number; readonly all: readonly Light[] } | null = null
  const litWith = (own: readonly Light[]): readonly Light[] => {
    if (!stood) return own
    if (both?.own !== own || both.n !== stood.n) { const { of, lights, n } = stood; both = { own, n, all: [...own.filter((l) => of.line.off(l.x, l.z) > HALF + 9), ...lights] } }
    return both.all
  }
  /** Its middle and the way it looks, `s` metres along: by where its head and its tail are. */
  const lies = (line: WalkLine, s: number, long: number): Spot & { facing: number } => {
    const a = line.at(s + long * 0.3), b = line.at(s - long * 0.3)
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, facing: Math.atan2(a.x - b.x, a.z - b.z) }
  }
  const keeperSize = (half: number): number => Math.min(PLAN_LOOK.guestScale, Math.max(KEEPER, half / PLAN_LOOK.guestLifeSizeBelow))
  /** `walks`: how far through its run, in seconds; null: it stands. */
  const person = (key: string, at: Spot, facing: number, walks: number | null, half: number, k: number): EntityView =>
    ({ key, asset: 'person.keeper', at: { x: at.x, y: 0.12, z: at.z }, facing, clip: walks === null ? 'idle' : 'run', clipTime: (walks ?? time) + k * 0.4, scale: keeperSize(half), length: null, tint: 'none', variant: k % 2 })
  /** The middle of a pen, or of a ride's stairs. */
  const middle = (park: FbPark, id: number): Spot | null => {
    const p = penById(park, id), doors = p ? [] : rideById(park, id)?.stops.map((s) => cellCentre(s.door)) ?? []
    if (p) return { x: (xOf(p.corner) + sideOf(p) / 2) * M, z: (yOf(p.corner) + sideOf(p) / 2) * M }
    return doors.length ? { x: doors.reduce((n, d) => n + d.x, 0) / doors.length, z: doors.reduce((n, d) => n + d.z, 0) / doors.length } : null
  }

  return {
    still, moving,
    keys: () => ({ still: `walk${stood?.n ?? 0}`, moving: `walk${floats.size ? nth : 0}` }),
    called: () => calling,
    cheers: () => cheer,
    rocket: (x, z) => sky.launch(x, z),
    sent: () => sky.sent(),
    opened: () => sky.opened(),
    frame(run, frac, seconds, half, poses, train) {
      calling = []
      cheer = 0
      sky.frame(seconds, half)
      const day = run.stage === 'closing' ? lastDayNow(run) : null, lay = day && somebodyGoes(run.park, day) ? layOf(run.park, day) : null
      if (!day || !lay) { strike(); from.clear(); calls.clear(); steps.clear(); pools.visible = false; rockets = 0; town.frame(null, seconds); return null }
      time += seconds
      if (stood?.of !== lay) raise(lay)
      const t = ofMonth(run.tick) + frac, { line, stand } = lay, of = lineUp(run.park, day), moved = new Map<string, Partial<EntityView> | null>(), more: EntityView[] = [], walkers: WalkerAt[] = [], passing: Passing[] = []
      build(run.park, of)
      const k = Math.min(1.22, Math.max(1, half / 46)), out = t >= EVENING.away && t < MONTH_TICKS, { nose } = noseAt(lay, of, t)
      const goesIn = Math.max(0, (t - EVENING.goes[0]) / (EVENING.goes[1] - EVENING.goes[0])) * (line.long - stand + 40)
      // Those before the last go on into the tent while it stands.
      const on = Math.max(0, (t - EVENING.stands) / (EVENING.over - EVENING.stands)) * 130
      // The platforms by the way are down for the evening: what goes by goes where they stand.
      if (t >= EVENING.fetched) for (const id of lay.past) { const p = penById(run.park, id)!; moved.set(`pen:${id}:view:${TURNS.indexOf(p.turn)}`, null) }
      if (cheers.length && cheers[0]! <= time) { cheers.shift(); cheer = 1.2 }
      let lit = 0
      const finale = finaleAt(run.park, day, t)
      of.forEach((w, i) => {
        const pen = penById(run.park, w.pen)!, animal = `pen:${pen.id}:animal`, sign = `pen:${pen.id}:sign`, last = i === of.length - 1, asset = floats.get(w.pen)
        if (asset) asset.root.visible = false
        if (t < EVENING.fetched) return
        if (!out) return fetched(pen, animal, (t - EVENING.fetched) / (EVENING.away - EVENING.fetched), poses, moved)
        const s = nose - w.behind + (last ? goesIn : on), waits = s + w.fore < MOUTH - 1, isIn = s - w.aft * 0.4 > line.long - MOUTH + 4, stands = last && t >= EVENING.stands && goesIn === 0
        const p = lies(line, s, w.deck ? w.deck.long * 0.8 : w.long)
        walkers.push({ pen: pen.id, name: pen.name, last, is: waits ? 'waits' : isIn ? 'in' : stands ? 'stands' : 'goes', x: p.x, z: p.z })
        // In the tents they are there and far off: whoever comes and goes has the shadows of all that moves cast anew, a tenth of a second of standing still each time (measured, 2026-12-26).
        if (waits || isIn) {
          moved.set(animal, { key: `pen:${pen.id}:walk`, at: { ...OFF, y: 0 }, scale: w.size, clip: 'idle', clipTime: 0 })
          moved.set(sign, { at: { ...OFF, y: 0 } })
          for (const who of w.deck ? ['after'] : ['board-1', 'by-1', 'board1', 'by1']) more.push(person(`walk:${pen.id}:${who}`, OFF, 0, null, half, who === 'after' ? i : i + Number(who.replace(/[a-z]+/, '')) + Number(who.startsWith('by'))))
          return
        }
        // Out of the tent and into it: a little smaller while the cloth is over it, so that nothing of it stands out behind.
        const whole = w.fore + w.aft, share = (m: number): number => Math.min(1, 0.72 + 0.28 * Math.min(1, Math.max(0, m / whole)))
        const size = k * share(s + w.fore - MOUTH) * (last && goesIn === 0 ? 1 : share(line.long - MOUTH + w.aft - s)), ux = Math.sin(p.facing), uz = Math.cos(p.facing)
        const ahead = (m: number, side = 0): Spot => ({ x: p.x + ux * m * size - uz * side * size, z: p.z + uz * m * size + ux * side * size })
        // The last of them turns to the town once it stands.
        const turns = !stands ? 0 : finale ? Math.min(1, finale.at / TURNS_IN) : 1, to = LOOKS_TO, by = Math.atan2(Math.sin(to - p.facing), Math.cos(to - p.facing)), facing = p.facing + (w.deck ? 0 : by * eased(turns))
        // Its steps by the ground it goes over, at the size it is drawn; and it steps round as it turns.
        if (seconds > 0 && !steps.has(pen.id) && s < 40) cheer = i === 0 || last ? 1 : 0.6
        const was = steps.get(pen.id), went = was && Math.abs(s - was.s) < 12 ? Math.max(0, s - was.s) : 0, swung = was ? Math.abs(Math.atan2(Math.sin(facing - was.facing), Math.cos(facing - was.facing))) * w.long * 0.2 : 0
        const step = { s, facing, walk: (was?.walk ?? i * 1.3) + (went + (stands && !w.deck ? swung : 0)) / (w.size * size * WALKS_AT[w.species]), trot: (was?.trot ?? i * 0.3) + went / (keeperSize(half) * TROTS) }, goes = !stands || (turns < 1 && !w.deck), trots = went > 0 ? step.trot : null
        steps.set(pen.id, step)
        // Now and then one calls to them; the last as it has turned.
        const key = `${pen.id}:${stands ? `stands${Math.floor((finale?.at ?? 0) / 20)}` : Math.floor((s + i * 31) / 95)}`
        if (s > 12 && !calls.has(key) && (!stands || turns >= 1)) { calls.set(key, time); calling.push({ pen: pen.id, x: p.x, z: p.z }); if (stands) cheers.push(time + 1.6) }
        const since = time - (calls.get(key) ?? -Infinity), roars = since < 2.4 && (w.deck !== null || stands)
        moved.set(animal, {
          key: `pen:${pen.id}:walk`, at: { x: p.x, y: w.deck ? FLOAT.deckM * size : 0.12, z: p.z }, facing, scale: w.size * size,
          clip: roars ? 'roar' : w.deck || !goes ? 'idle' : 'walk', clipTime: roars ? since : w.deck || !goes ? time + i * 1.7 : step.walk,
        })
        if (asset) {
          asset.root.visible = true
          asset.root.position.set(p.x, 0.1, p.z)
          asset.root.rotation.set(0, p.facing, 0)
          asset.root.scale.setScalar(size)
        }
        // Its board goes before it: on the float's front rail, or carried.
        // As the last of them turns to the town they step back with it, that nothing stands before its head.
        const back = stands ? eased(turns) : 0, front = w.long / 2 + 6, board = w.deck ? ahead(w.deck.long / 2 - 0.4) : ahead(front - back * (w.long + 12))
        moved.set(sign, { at: { x: board.x, y: w.deck ? FLOAT.deckM * size + 1.2 : FB_VIEW.signLift * 0.62, z: board.z } })
        if (!w.deck) for (const side of [-1, 1]) more.push(person(`walk:${pen.id}:board${side}`, ahead(front - back * (w.long + 12), side * 1.9), p.facing, stands && turns < 1 ? time * 0.8 : trots, half, i + side), person(`walk:${pen.id}:by${side}`, ahead(w.long * 0.12, side * (w.wide / 2 + 2.2)), p.facing, trots, half, i + side + 1))
        else more.push(person(`walk:${pen.id}:after`, ahead(-w.deck.long / 2 - 4), p.facing, trots, half, i))
        passing.push({ x: p.x, z: p.z, near: stands ? 60 : 20 + w.long * 0.6 })
        // Drawn over the plan as a round place of it: up the picture by half the animal's height, that its back and head are in it.
        const wide = (w.deck ? w.deck.long * 0.62 : w.long * 0.62) + 4 + (stands ? 6 * eased(turns) : 0), up = (w.deck ? FLOAT.deckM : 0) * size + w.long * 0.12
        pools.setMatrixAt(lit++, matrix.makeScale(wide, 1, wide).setPosition(p.x - up * 0.6, 0.7, p.z - up * 0.6))
      })
      /** How far the view has drawn off, 0 to 1. */
      const drawn = finale?.part === 'all' && day.sky.length ? eased((finale.at - finale.of.all[0] - OFF_TO.from) / OFF_TO.takes) : 0
      const hour = lightHour(run, frac), dark = Math.min(1, lampsAt(hour) * 1.15), wash = washOf(hour)
      pools.count = lit; pools.visible = lit > 0 && dark > 0; pools.instanceMatrix.needsUpdate = true
      // What the evening takes from their colours the lamp gives back, a little warmer.
      const back = (w: number, warm: number): number => Math.min(1, Math.max(0, warm / w - 1))
      lamp.color.setRGB(back(wash[0], 1.04), back(wash[1], 0.97), back(wash[2], 0.84), SRGBColorSpace)
      // Under many rockets it is light enough.
      lamp.opacity = Math.min(1, dark * 1.6) * (1 - 0.3 * drawn)

      // The rockets: over each place in turn; by the train as it goes its last round; and over the last of them all at once.
      const places = day.sky.flatMap((id) => middle(run.park, id) ?? []), end = line.at(stand), seen = [...places, ...(day.water ?? []).map(cellCentre)]
      if (finale && places.length && seconds > 0 && !run.escape && (nextRocket -= seconds) <= 0) {
        let sent = 0
        const { part, of: { all } } = finale, since = finale.at - (part === 'sky' ? finale.of.sky![0] : part === 'ride' ? finale.of.ride![0] : all[0]), full = pictureAt(day)
        // Each part's first ones wait until the view is there.
        if (part === 'sky' && since > 1.6 && finale.at < finale.of.sky![1] - 1.5) {
          // Two at a time where there are two places.
          sent = Math.min(2, places.length)
          for (let k = 0; k < sent; k++) { const p = places[(rockets + k) % places.length]!; sky.launch(p.x, p.z) }
          nextRocket = sent > 1 ? 0.8 : 0.5
        } else if (part === 'ride' && since > 3 && train) {
          // Up the picture from the train, that it goes before them.
          sky.launch(train.x - 34 + (rockets % 3) * 12, train.z - 34 - (rockets % 3) * 12, 20)
          sent = 1
          nextRocket = 1.7
        } else if (part === 'all' && since > 1.8 && since < full + 1.2) {
          // Over the last of them, across the whole of the picture and in the upper half of it; and all at once for the photograph.
          const last = since > full - 1.6, n = last ? 7 : 1
          for (let k = 0; k < n; k++) {
            const m = rockets + k, across = last ? (k - 3) * 17 : ((m * 37) % 100) - 50, high = last ? 24 + ((k * 5) % 3) * 7 : 27 + ((m * 7) % 5) * 5.5
            sky.launch(end.x - 22 + across * Math.SQRT1_2, end.z - 22 - across * Math.SQRT1_2, high)
          }
          sent = n
          nextRocket = last ? 9 : 0.36
        }
        rockets += sent
      }

      // Before anybody has come out they look to where they will.
      const first = line.at(MOUTH), there = run.escape ? 0 : Math.max(0, Math.min(1, (t - EVENING.comes[0]) / (EVENING.comes[1] - EVENING.comes[0]), (EVENING.goes[1] - t) / (EVENING.goes[1] - EVENING.goes[0])))
      town.frame(there > 0 ? { people: lay.town, there, passing: passing.length ? passing : [{ x: first.x, z: first.z, near: 0 }], size: Math.max(PEOPLE, guestScale(half)), lit: dark, all: finale !== null || [...calls.values()].some((c) => time - c < 2) } : null, seconds)

      const near = closeOn(of.at(-1)!), walks = finale ? null : lineFocus(lay, of, t)
      const focus = finale?.part === 'sky' && seen.length ? wideOn(seen) : walks ? { ...line.at(walks.s), half: walks.half }
        : { x: end.x - OFF_TO.up * drawn, z: end.z - OFF_TO.up * drawn, half: near * (1 - 0.1 * eased((finale!.at - 1) / 7)) * (1 - drawn) + OFF_TO.half * drawn }
      return { moved, more, aside: (e) => ABOUT.has(e.asset) && (line.off(e.at.x, e.at.z) < HALF + 1 || byItsHead(line, stand, e.at, 7)), lit: litWith, walkers, focus, part: finale?.part ?? null, since: finale ? finale.at - finale.of.all[0] : -Infinity, off: t >= EVENING.comes[0] ? line.off : () => Infinity }
    },
    dispose() {
      strike()
      town.dispose()
      sky.dispose()
      pools.removeFromParent()
      pools.dispose()
      for (const x of [lamp, disc, map]) x.dispose()
    },
  }

  /** From where it stood to the keepers' gate at the back of its pen, and out by it. */
  function fetched(pen: FbPen, key: string, share: number, poses: Map<string, AnimalPose>, moved: Map<string, null | Partial<EntityView>>): void {
    const now = poses.get(key), at = from.get(pen.id) ?? (now ? { x: now.x, z: now.z } : null)
    if (!at) return
    from.set(pen.id, at)
    const { front, back } = penEnds(pen), gate = cellCentre(back >= 0 ? back : front), d = Math.hypot(gate.x - at.x, gate.z - at.z) || 1
    // The gate is in the fence, half a square before the lane's middle.
    const to = d - 14, go = Math.min(1, share * 1.15)
    if (go >= 1) return void moved.set(key, null)
    poses.set(key, { x: at.x + ((gate.x - at.x) / d) * to * go, z: at.z + ((gate.z - at.z) / d) * to * go, facing: Math.atan2(gate.x - at.x, gate.z - at.z), clip: 'walk', held: true })
  }
}

/** The view that has all of these places in it, with the sky over them. */
function wideOn(of: readonly Spot[]): Spot & { half: number } {
  // Along the screen: right is +x -z, up is -x -z, and the ground is seen at half its depth.
  const r = of.map((p) => (p.x - p.z) * Math.SQRT1_2), v = of.map((p) => (-(p.x + p.z) * Math.SQRT1_2) / 2), mid = (a: readonly number[]): number => (Math.min(...a) + Math.max(...a)) / 2, wide = (a: readonly number[]): number => Math.max(...a) - Math.min(...a)
  const cr = mid(r), along = -(mid(v) + 12) * 2
  return { x: (along + cr) * Math.SQRT1_2, z: (along - cr) * Math.SQRT1_2, half: Math.min(120, Math.max(52, wide(r) / 3.2 + 26, wide(v) / 2 + 38)) }
}
