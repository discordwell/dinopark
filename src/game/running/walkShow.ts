/**
 * The walk of the town's last day as the plan draws it (core/running/lastDay.ts, R382). His own animals are what goes round: each leaves its pen by
 * the keepers' gate when the park has shut, comes out of the tent at one end of the way (walkLine.ts), and goes past his rails between two rows of
 * lamps with its board before it, on a float with a piece of its pen under it or on its own feet between two keepers. The last of them stops before
 * the tent at the other end, turns to the town and stays. Where each is hangs on the clock's tick alone, so that a game opened again in the middle
 * of it goes on there; the clock itself goes slower meanwhile (`walkPace`).
 */
import { AdditiveBlending, CanvasTexture, CircleGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, SRGBColorSpace, type Scene } from 'three'
import { guestScale, lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { animalRoom, planScale } from '../../assets/looks/brochure/day-pen.ts'
import { FLOAT, TENT, float, floatLamps, stringBulbs, strewn, tent, wayGlass, wayLamp, wayString } from '../../assets/looks/brochure/lastday/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { EntityView } from '../../contract/view.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { drawnScale } from '../../core/data/genes.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { LAST_DAY, RUN_CLOCK } from '../../core/data/running.ts'
import { SPECIES } from '../../core/data/species.ts'
import { TURNS, penById, penEnds, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { DAY_TICKS, hourAt, ofDay, OPEN_TICKS, tickAt } from '../../core/running/clock.ts'
import { lastDayNow } from '../../core/running/lastDay.ts'
import type { LastDay, Run, Walks } from '../../core/running/state.ts'
import { walkWay } from '../../core/running/walkWay.ts'
import { cellCentre } from '../builder/fbScene.ts'
import { standsOpen } from './eveningCrowd.ts'
import type { AnimalPose } from '../builder/roam.ts'
import { lampsAt, type Light } from './dusk.ts'
import { createTownCrowd, type Passing } from './townCrowd.ts'
import { HALF, lampsAlong, townAlong, walkLine, type Stood, type WalkLine } from './walkLine.ts'

/** Ticks of its day: the first is fetched, all are gone from their pens, they set out, the last of them stands, and goes in when the town has gone home. */
export const WALK_TICKS = { fetched: tickAt(LAST_DAY.fetched[0]), away: tickAt(LAST_DAY.fetched[1]), sets: tickAt(LAST_DAY.setsOut), stands: tickAt(LAST_DAY.stands) } as const
const nightTick = (hour: number): number => OPEN_TICKS + ((hour - RUN_CLOCK.night) / (24 - RUN_CLOCK.night + RUN_CLOCK.dawn)) * RUN_CLOCK.nightTicks
const COMES = [tickAt(16.6), tickAt(18.1)] as const, SKY_TILL = nightTick(24), GOES = [nightTick(25.6), nightTick(28.6)] as const
/** Metres a second they go, on the page at the first speed; and no shorter or longer than so many seconds, whatever the way. */
const GOES_BY = 10.5, SECONDS = [45, 95] as const
/** Seconds the last of them stands under the rockets before the clock goes on as ever. */
const SKY_SECONDS = 22
/** Metres between two of them, and more before the last. */
const GAP = 13, LAST_GAP = 26
/** The tents' mouths, metres from the ends of the way; and how far before the second the last of them stops. */
const MOUTH = 9, STOPS = 27
/** The town at the most. */
const TOWN = 2200
/** Metres a second a walk's clip goes at life size. */
const STRIDE = 2.7

interface InLine extends Walks {
  readonly pen: number
  /** How large it is drawn there, close in. */
  readonly size: number
  readonly long: number
  readonly wide: number
  readonly deck: { readonly long: number; readonly wide: number } | null
  /** Metres from its middle to its foremost, and to its hindmost. */
  readonly fore: number
  readonly aft: number
  /** Metres its middle is behind where the first of them has its nose. */
  readonly behind: number
}
export function lineUp(park: FbPark, day: Pick<LastDay, 'walk'>): readonly InLine[] {
  let behind = 0
  return day.walk.flatMap((w, i, all): InLine[] => {
    const p = penById(park, w.pen)
    if (!p) return []
    const born = p.genes ? drawnScale(p.genes) : 1, size = planScale(p.species, 0) * born, long = animalRoom(p.species)[0] * 2 * born, wide = assetSpec(SPECIES[p.species].asset).size[0] * size
    const deck = w.float ? { long: long * 0.92 + 5, wide: Math.min(12, Math.max(8.6, wide + 3)) } : null
    const fore = deck ? deck.long / 2 + FLOAT.towM : long / 2 + 9, aft = (deck?.long ?? long) / 2
    if (i > 0) behind += GAP + (i === all.length - 1 && all.length > 2 ? LAST_GAP : 0)
    behind += fore
    const at = behind
    behind += aft
    return [{ ...w, size, long, wide, deck, fore, aft, behind: at }]
  })
}
/** Metres the whole of it goes from the first nose out of the tent to the last one's stand. */
const goesM = ({ stand }: Pick<Laid, 'stand'>, of: readonly InLine[]): number => stand + (of.at(-1)?.behind ?? 0)
/** Seconds of the page the walk takes at the first speed. */
const secondsOf = (lay: Pick<Laid, 'stand'>, of: readonly InLine[]): number => Math.min(SECONDS[1], Math.max(SECONDS[0], goesM(lay, of) / GOES_BY))
/** The share of the way done at a share of the time: slow as they set out and as the last comes to its stand. */
function gone(t: number): number {
  const a = 0.05, b = 0.1, v = 1 / (1 - a / 2 - b / 2), u = Math.min(1, Math.max(0, t))
  return u < a ? (v * u * u) / (2 * a) : u < 1 - b ? v * (u - a / 2) : 1 - (v * (1 - u) * (1 - u)) / (2 * b)
}

/** Its way, its people and its lamps, once a park and a day. */
interface Laid { readonly park: FbPark; readonly on: number; readonly line: WalkLine; /** Metres along it where the last of them stops. */ readonly stand: number; readonly past: readonly number[]; readonly town: readonly Stood[]; readonly lamps: ReturnType<typeof lampsAlong> }
let laid: Laid | null = null
function layOf(run: Pick<Run, 'park'>, day: LastDay): Laid | null {
  if (laid && laid.on === day.on && laid.park.kind === run.park.kind && laid.park.pens === run.park.pens && laid.park.decor === run.park.decor) return laid
  const way = walkWay(run.park)
  if (!way) return null
  const line = walkLine(run.park, way), stand = standOf(run.park, line)
  return (laid = { park: run.park, on: day.on, line, stand, past: way.past, town: townAlong(run.park, line, stand, TOWN), lamps: lampsAlong(run.park, line, 16) })
}
/** The last of them stops where most people have room about it, on the side the plan is seen from above all, in the last part of the way. */
function standOf(park: FbPark, line: WalkLine): number {
  let best = line.long - MOUTH - STOPS, most = -Infinity
  for (let s = line.long - MOUTH - STOPS, back = 0; s > line.long * 0.45; s -= 4, back++) {
    const p = line.at(s)
    let room = -back * 1.2
    for (let r = 15; r <= 39; r += 6) for (let a = 0; a < 16; a++) { const x = Math.cos((a * Math.PI) / 8), z = Math.sin((a * Math.PI) / 8); if (standsOpen(park, p.x + x * r, p.z + z * r)) room += x + z > 0.2 ? 2 : 1 }
    if (room > most) { most = room; best = s }
  }
  return best
}

/** Ticks a second the clock goes at the first speed while they walk and while the last of them stands; null at any other time. */
export function walkPace(run: Run): number | null {
  const day = run.stage === 'closing' ? lastDayNow(run) : null, t = ofDay(run.tick)
  if (!day?.walk.length || t < WALK_TICKS.sets || t >= SKY_TILL) return null
  const lay = layOf(run, day)
  if (!lay) return null
  return t < WALK_TICKS.stands ? (WALK_TICKS.stands - WALK_TICKS.sets) / secondsOf(lay, lineUp(run.park, day)) : (SKY_TILL - WALK_TICKS.stands) / SKY_SECONDS
}

/** Where one of them is now, for the page: the name it is told by, and whether it is out of the tent, on its way or stands. */
export interface WalkerAt { readonly pen: number; readonly name: string; readonly last: boolean; readonly is: 'waits' | 'goes' | 'stands' | 'in'; readonly x: number; readonly z: number }
export interface WalkNow {
  /** The plan's own things that are elsewhere now, by their key: what is other about them, or null for one that is not to be seen. */
  readonly moved: ReadonlyMap<string, Partial<EntityView> | null>
  readonly more: readonly EntityView[]
  /** What gives light on the ground this evening, the zoo's own among it but for those on the way. */
  readonly lit: (own: readonly Light[]) => readonly Light[]
  /** The place of the line to look at: the first of them as they set out, then farther and farther back, and the last as it stands. */
  readonly focus: { readonly x: number; readonly z: number }
  readonly walkers: readonly WalkerAt[]
  /** Metres from the middle of the way; while the town stands there nobody else walks on it. */
  readonly off: (x: number, z: number) => number
  readonly stands: boolean
}
export interface WalkShow {
  readonly still: Group
  readonly moving: Group
  readonly keys: () => { readonly still: string; readonly moving: string }
  /** `poses`: where each animal's own day has it (life.ts): those on their way out of their pens are walked in it. `called`: pens whose animal has just called. */
  frame(run: Run, frac: number, seconds: number, half: number, poses: Map<string, AnimalPose>): WalkNow | null
  /** Those that call to the town in this frame. */
  called(): readonly { readonly pen: number; readonly x: number; readonly z: number }[]
  dispose(): void
}


export function createWalkShow(scene: Scene): WalkShow {
  const still = new Group(), moving = new Group(), stock = lookStock('builder'), town = createTownCrowd(scene)
  let stood: { readonly of: Laid; readonly assets: readonly AssetInstance[]; readonly lights: readonly Light[]; readonly n: number } | null = null
  let floats = new Map<number, AssetInstance>(), floatKey = '', nth = 0, time = 0
  /** Where each stood when it was fetched. */
  const from = new Map<number, { readonly x: number; readonly z: number }>()
  /** Who has called on this day, and when by the page's time. */
  const calls = new Map<string, number>()
  let calling: { pen: number; x: number; z: number }[] = []
  const cut = (draw: (m: Cut) => void, cast = true): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish(cast)) }

  // The light that goes with them, warm on the sand.
  const glow = document.createElement('canvas')
  glow.width = glow.height = 64
  const g = glow.getContext('2d')
  if (g) {
    const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    for (const [at, c] of [[0, 'rgba(255,206,130,.95)'], [0.45, 'rgba(255,170,84,.42)'], [1, 'rgba(255,140,50,0)']] as const) fade.addColorStop(at, c)
    g.fillStyle = fade
    g.fillRect(0, 0, 64, 64)
  }
  const map = new CanvasTexture(glow)
  map.colorSpace = SRGBColorSpace
  const warm = new MeshBasicMaterial({ map, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }), disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2)
  const pools = new InstancedMesh(disc, warm, LAST_DAY.walkers), matrix = new Matrix4()
  pools.frustumCulled = false
  pools.renderOrder = 9001
  pools.visible = false
  scene.add(pools)

  const strike = (): void => {
    for (const a of stood?.assets ?? []) { a.root.removeFromParent(); a.dispose() }
    for (const a of floats.values()) { a.root.removeFromParent(); a.dispose() }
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
    const lights = [...lamps.filter((l) => l.side > 0).map((l): Light => { const p = line.at(l.s); return { x: p.x, z: p.z, r: 12 } }), ...[first, last].map((p): Light => ({ x: p.x, z: p.z, r: 20 }))]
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
  const lies = (line: WalkLine, s: number, long: number): { x: number; z: number; facing: number } => {
    const a = line.at(s + long * 0.3), b = line.at(s - long * 0.3)
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, facing: Math.atan2(a.x - b.x, a.z - b.z) }
  }
  const person = (key: string, x: number, z: number, facing: number, walks: boolean, half: number, k: number): EntityView =>
    ({ key, asset: 'person.keeper', at: { x, y: 0.12, z }, facing, clip: walks ? 'walk' : 'idle', clipTime: time * 1.15 + k * 0.4, scale: Math.min(PLAN_LOOK.guestScale, Math.max(1.35, half / PLAN_LOOK.guestLifeSizeBelow)), length: null, tint: 'none', variant: k % 2 })

  return {
    still, moving,
    keys: () => ({ still: `walk${stood?.n ?? 0}`, moving: `walk${floats.size ? nth : 0}` }),
    called: () => calling,
    frame(run, frac, seconds, half, poses) {
      calling = []
      const day = run.stage === 'closing' ? lastDayNow(run) : null, lay = day?.walk.length ? layOf(run, day) : null
      if (!day || !lay) { strike(); from.clear(); calls.clear(); pools.visible = false; town.frame(null, seconds); return null }
      time += seconds
      if (stood?.of !== lay) raise(lay)
      const t = ofDay(run.tick) + frac, { line } = lay, of = lineUp(run.park, day), moved = new Map<string, Partial<EntityView> | null>(), more: EntityView[] = [], walkers: WalkerAt[] = [], passing: Passing[] = []
      build(run.park, of)
      const k = Math.min(1.22, Math.max(1, half / 46)), out = t >= WALK_TICKS.away && t < DAY_TICKS
      const u = (t - WALK_TICKS.sets) / (WALK_TICKS.stands - WALK_TICKS.sets), nose = gone(u) * goesM(lay, of), goesIn = Math.max(0, (t - GOES[0]) / (GOES[1] - GOES[0])) * (line.long - lay.stand + 40)
      // Those before the last go on into the tent while it stands.
      const on = Math.max(0, (t - WALK_TICKS.stands) / (SKY_TILL - WALK_TICKS.stands)) * 130
      // The platforms by the way are down for the evening: what goes by goes where they stand.
      if (t >= WALK_TICKS.fetched) for (const id of lay.past) { const p = penById(run.park, id)!; moved.set(`pen:${id}:view:${TURNS.indexOf(p.turn)}`, null) }
      let lit = 0
      of.forEach((w, i) => {
        const pen = penById(run.park, w.pen)!, animal = `pen:${pen.id}:animal`, sign = `pen:${pen.id}:sign`, last = i === of.length - 1, asset = floats.get(w.pen)
        if (asset) asset.root.visible = false
        if (t < WALK_TICKS.fetched) return
        if (!out) return fetched(pen, animal, (t - WALK_TICKS.fetched) / (WALK_TICKS.away - WALK_TICKS.fetched), poses, moved)
        moved.set(animal, null)
        const s = nose - w.behind + (last ? goesIn : on), waits = s + w.fore < MOUTH - 1, isIn = s - w.aft * 0.4 > line.long - MOUTH + 4
        const stands = last && t >= WALK_TICKS.stands && goesIn === 0
        const p = lies(line, s, w.deck ? w.deck.long * 0.8 : w.long)
        walkers.push({ pen: pen.id, name: pen.name, last, is: waits ? 'waits' : isIn ? 'in' : stands ? 'stands' : 'goes', x: p.x, z: p.z })
        if (waits || isIn) return
        // Out of the tent and into it: a little smaller while the cloth is over it, so that nothing of it stands out behind.
        const grown = Math.min(1, 0.72 + 0.28 * Math.min(1, Math.max(0, (s + w.fore - MOUTH) / (w.fore + w.aft)))) * (last ? 1 : Math.min(1, 0.72 + 0.28 * Math.min(1, Math.max(0, (line.long - MOUTH + w.aft - s) / (w.fore + w.aft)))))
        const size = k * grown, ux = Math.sin(p.facing), uz = Math.cos(p.facing), ahead = (m: number, side = 0): { x: number; z: number } => ({ x: p.x + ux * m * size - uz * side * size, z: p.z + uz * m * size + ux * side * size })
        // The last of them turns to the town once it stands.
        const turns = stands ? Math.min(1, (t - WALK_TICKS.stands) / 4) : 0, to = Math.PI / 4 + 0.25, by = Math.atan2(Math.sin(to - p.facing), Math.cos(to - p.facing)), facing = p.facing + (w.deck ? 0 : by * turns * turns * (3 - 2 * turns))
        const goes = !stands && t < WALK_TICKS.stands || (last && goesIn > 0)
        // Now and then one calls to them; the last as it has turned.
        const key = `${pen.id}:${stands ? 'stands' : Math.floor((s + i * 31) / 95)}`
        if (s > 12 && !calls.has(key) && (!stands || turns >= 1)) { calls.set(key, time); calling.push({ pen: pen.id, x: p.x, z: p.z }) }
        const since = time - (calls.get(key) ?? -Infinity), calls_ = since < 2.4 && (w.deck !== null || stands)
        moved.set(animal, {
          key: `pen:${pen.id}:walk`, at: { x: p.x, y: w.deck ? FLOAT.deckM * size : 0.12, z: p.z }, facing, scale: w.size * size,
          clip: calls_ ? 'roar' : w.deck || !goes ? 'idle' : 'walk', clipTime: calls_ ? since : w.deck || !goes ? time + i * 1.7 : (s + i * 9) / (w.size * STRIDE),
        })
        if (asset) {
          asset.root.visible = true
          asset.root.position.set(p.x, 0.1, p.z)
          asset.root.rotation.set(0, p.facing, 0)
          asset.root.scale.setScalar(size)
        }
        // Its board goes before it: on the float's front rail, or carried.
        const board = w.deck ? ahead(w.deck.long / 2 - 0.4) : ahead(w.long / 2 + 6)
        moved.set(sign, { at: { x: board.x, y: w.deck ? FLOAT.deckM * size + 1.2 : FB_VIEW.signLift * 0.62, z: board.z } })
        if (!w.deck) {
          for (const side of [-1, 1]) {
            const a = ahead(w.long / 2 + 6, side * 1.9), b = ahead(w.long * 0.12, side * (w.wide / 2 + 2.2))
            more.push(person(`walk:${pen.id}:board${side}`, a.x, a.z, p.facing, goes, half, i + side), person(`walk:${pen.id}:by${side}`, b.x, b.z, p.facing, goes, half, i + side + 1))
          }
        } else { const b = ahead(-w.deck.long / 2 - 4); more.push(person(`walk:${pen.id}:after`, b.x, b.z, p.facing, goes, half, i)) }
        passing.push({ x: p.x, z: p.z, near: 20 + w.long * 0.6 })
        pools.setMatrixAt(lit++, matrix.makeScale(w.long * 0.62 + 9, 1, w.long * 0.62 + 9).setPosition(p.x, 0.7, p.z))
      })
      const dark = lampsAt(hourAt(run.tick + frac))
      pools.count = lit
      pools.visible = lit > 0 && dark > 0
      pools.instanceMatrix.needsUpdate = true
      warm.opacity = dark * 0.55
      // Before anybody has come out they look to where they will.
      const first = line.at(MOUTH)
      const there = run.escape ? 0 : Math.max(0, Math.min(1, (t - COMES[0]) / (COMES[1] - COMES[0]), (GOES[1] - t) / (GOES[1] - GOES[0])))
      town.frame(there > 0 ? { people: lay.town, there, passing: passing.length ? passing : [{ x: first.x, z: first.z, near: 0 }], size: guestScale(half), lit: dark, all: t >= WALK_TICKS.stands && t < SKY_TILL || calls.size > 0 && [...calls.values()].some((c) => time - c < 2) } : null, seconds)
      const v = Math.min(1, Math.max(0, (u - 0.18) / 0.62)), near = of[0]!.behind + ((of.at(-1)!.behind) - of[0]!.behind) * v * v * (3 - 2 * v)
      return { moved, more, lit: litWith, focus: line.at(Math.min(lay.stand, Math.max(MOUTH + 9, nose - near))), walkers, off: t >= COMES[0] ? line.off : () => Infinity, stands: t >= WALK_TICKS.stands && t < GOES[0] }
    },
    dispose() {
      strike()
      town.dispose()
      pools.removeFromParent()
      pools.dispose()
      disc.dispose()
      warm.dispose()
      map.dispose()
    },
  }

  /** From where it stood to the keepers' gate at the back of its pen, and out by it. */
  function fetched(pen: FbPen, key: string, u: number, poses: Map<string, AnimalPose>, moved: Map<string, null | Partial<EntityView>>): void {
    const now = poses.get(key), at = from.get(pen.id) ?? (now ? { x: now.x, z: now.z } : null)
    if (!at) return
    from.set(pen.id, at)
    const { front, back } = penEnds(pen), gate = cellCentre(back >= 0 ? back : front), d = Math.hypot(gate.x - at.x, gate.z - at.z) || 1
    // The gate is in the fence, half a square before the lane's middle.
    const to = d - 14, go = Math.min(1, u * 1.15)
    if (go >= 1) return void moved.set(key, null)
    poses.set(key, { x: at.x + ((gate.x - at.x) / d) * to * go, z: at.z + ((gate.z - at.z) / d) * to * go, facing: Math.atan2(gate.x - at.x, gate.z - at.z), clip: 'walk', held: true })
  }
}
