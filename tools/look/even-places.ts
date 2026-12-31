// The six places tools/look/even.ts measures at, each set up in a page of the game: the zoo full of what a player can have by its last year, from above; the fullest zone of an island, from above; on foot
// in that zone's corner, where three more stand within 60 m; the ride by gondola over an island; the zoo's evening by lamplight, from above; and a minute of a night in which he runs with hunters about him
// (tools/look/even-night.ts). Set up, `__hand(dt)` moves whoever is at the mouse and the keys, and `__step(dt)` the page where it does not go by itself (`headless`).
import { existsSync, readFileSync } from 'node:fs'
import type { Page } from 'playwright'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import { areaAct } from '../../src/core/areas/acts.ts'
import { ISLAND, postBy } from '../../src/core/areas/farGround.ts'
import { farWays } from '../../src/core/areas/farPlayers.ts'
import { areaUnder, type FarPost, type Isle } from '../../src/core/areas/state.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import { archWays } from '../../src/core/testing/archWays.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { zonesRound } from '../../src/game/areas/nearby.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'

export type Hooked = Window & { __areas: AreasHooks; __run: RunHooks; __hand: (dt: number) => void; __step: (dt: number) => void }
export interface EvenPlace { readonly name: string; readonly says: string; readonly query: string; stand(page: Page): Promise<string> }

const PARK = 'day=run&seed=5&played=careful&days=12&escape=none&coasters=good&lines=good'
export const NIGHT = { file: process.env.EVEN_NIGHT ?? '.audit/night.json', at: 'even-night.json' } as const
/** A moment of a night that stands still: any state the page can open. tools/look/below-frames.ts --only=grate leaves one in dist/look-states, under a pen's grate with an animal over it. */
export const STILL = { file: process.env.EVEN_STILL ?? '.audit/still.json', at: 'even-still.json', /** So many ticks go by first: whoever is about has gone on by then. */ ticks: Number(process.env.EVEN_STILL_TICKS ?? 24) } as const
/** The islands of round 15's first measuring of a crossing: the fullest landing, and a ride of 374 m over land that is nobody's. */
const FULL = { seed: 39, days: 34 }
const OVER = { seed: 21, days: 34 }

const zoo = async (page: Page, evening: boolean): Promise<string> => {
  await page.waitForFunction(() => (window as unknown as Hooked).__run !== undefined)
  return page.evaluate((evening) => {
    const w = window as unknown as Hooked, run = w.__run
    /** To the lamps: the light has gone, and people are about. */
    const lamps = (): boolean => {
      const { park } = run.run(), up = run.enter({ kind: 'evening', pen: park.pens[0]!.id, ride: park.lines?.find((l) => l.open)?.id ?? null, ahead: 0 } as never)
      run.skip(Math.max(0, 810 - (run.run().tick % 1080)))
      return up
    }
    if (evening) { if (!lamps()) throw new Error('no night by lamplight can be put on in this zoo') } else run.skip(380)
    for (let i = 0; i < 20; i++) run.step(0.1)
    let up = false
    w.__hand = () => {
      if (!evening) return
      const at = run.run().tick % 1080
      // The next one, as this one's lamps go out.
      if (at > 1015) { run.skip(1080 - at); up = lamps() }
    }
    w.__step = (dt) => run.step(dt)
    const r = run.run()
    return `${r.park.pens.length} pens, ${r.parties.reduce((n, p) => n + p.size, 0)} guests, tick ${r.tick % 1080}${up ? '' : ''}`
  }, evening)
}

/** The line from zone to zone that goes the farthest over land that is nobody's, of those that are no longer than he sits through in a minute. */
function overland(isle: Isle): readonly FarPost[] {
  const rich = { ...isle, cashM: 1e5 }, ids = isle.areas.map((a) => a.id), at = (p: FarPost): { readonly x: number; readonly z: number } => { const q = postAt(postBy(isle, p.post, p.zone, ISLAND)); return { x: q.x * CELL, z: q.y * CELL } }
  let best: { readonly posts: readonly FarPost[]; readonly off: number } | null = null
  for (const from of ids) for (const to of ids) for (const posts of from === to ? [] : farWays(rich, from, to, 1, 1)) {
    const spots = posts.map(at)
    let long = 0, off = 0
    for (let i = 1; i < spots.length; i++) { const [p, q] = [spots[i - 1]!, spots[i]!], d = Math.hypot(p.x - q.x, p.z - q.z), n = Math.ceil(d / 8); long += d; for (let k = 0; k < n; k++) if (!areaUnder(isle, { x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n })) off += d / n }
    if (long < LONGEST && posts[0]!.post.what === 'station' && off > (best?.off ?? -1) && areaAct(rich, { do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } }).ok) best = { posts, off }
  }
  if (!best) throw new Error('no line over that island')
  return best.posts
}
/** Metres of a cell, and of the longest line. */
const CELL = 24, LONGEST = 560

/** The island with that line laid on it, guests about, and every zone's hills worked out: beside the page, so on a busy machine it takes longer (EVEN_WAIT, ms). */
const island = async (page: Page, wait = Number(process.env.EVEN_WAIT ?? 22_000)): Promise<{ readonly says: string; readonly posts: readonly FarPost[] }> => {
  await page.waitForFunction(() => '__areas' in window)
  await page.evaluate(() => { const g = (window as unknown as Hooked).__areas; for (let k = 0; k < 7; k++) { g.skip(100); while (g.run().escape) { g.answer(); for (let i = 0; i < 60; i++) g.step(1 / 30) } } })
  const posts = overland(await isleOf(page)), says = await page.evaluate((posts) => {
    const w = window as unknown as Hooked, g = w.__areas, r = g.run() as unknown as { isle: Isle }, calm = (): void => { while (g.run().escape) { g.answer(); for (let i = 0; i < 60; i++) g.step(1 / 30) } }
    const cash = r.isle.cashM
    r.isle = { ...r.isle, cashM: 900 }
    g.act({ do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } } as never)
    r.isle = { ...r.isle, cashM: cash, big: { on: r.isle.day, came: r.isle.day } }
    for (let i = 0; i < 480; i++) { g.step(1 / 30); calm() }
    w.__step = (dt) => g.step(dt)
    w.__hand = () => {}
    const about = g.isle().areas.map((a) => g.parties(a.id).reduce((n, p) => n + p.size, 0))
    return `month ${g.isle().day}, ${about.length} zones, ${g.isle().guests.toFixed(0)} guests a month, ${about.reduce((n, a) => n + a, 0)} about now`
  }, posts)
  await page.waitForTimeout(wait)
  return { says, posts }
}
const isleOf = async (page: Page): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify((window as unknown as Hooked).__areas.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle

/** Not measured unless it is named: the zone with an animal's card open, whose window draws the scene once more through a lens of its own. */
export const CARD: EvenPlace = {
  name: 'card', says: "an animal's card open over the zone", query: `areas=1&seed=${FULL.seed}&days=${FULL.days}&headless=1`,
  async stand(page) {
    const says = await PLACES.find((p) => p.name === 'zone')!.stand(page), { x, z } = areaSpec('landing'), at = await page.evaluate((o) => {
      const g = (window as unknown as Hooked).__areas, p = g.isle().areas.find((q) => q.id === 'landing')!.site.pens[2]!
      return g.pageOf(o.x + (p.corner % 30) * 24 + 24, o.z + Math.floor(p.corner / 30) * 24 + 24)
    }, { x, z })
    await page.mouse.move(at.x, at.y)
    await page.evaluate(() => { for (let i = 0; i < 6; i++) (window as unknown as Hooked).__areas.step(1 / 60) })
    await page.mouse.click(at.x, at.y)
    await page.evaluate(() => { for (let i = 0; i < 30; i++) (window as unknown as Hooked).__areas.step(1 / 60) })
    return `${says}; clicked at ${at.x.toFixed(0)},${at.y.toFixed(0)}: ${await page.evaluate(() => (document.querySelector('.run-animal:not([hidden])')?.textContent ?? 'no card').slice(0, 40))}`
  },
}

export const PLACES: readonly EvenPlace[] = [
  { name: 'zoo', says: 'the full zoo from above', query: `${PARK}&headless=1`, stand: (page) => zoo(page, false) },
  {
    name: 'zone', says: "an island's fullest zone from above", query: `areas=1&seed=${FULL.seed}&days=${FULL.days}&headless=1`,
    async stand(page) {
      const { says } = await island(page)
      await page.evaluate(() => { const g = (window as unknown as Hooked).__areas; g.enter('landing'); for (let i = 0; i < 120; i++) g.step(1 / 60) })
      return says
    },
  },
  {
    name: 'corner', says: "on foot in the landing's corner", query: `areas=1&seed=${FULL.seed}&days=${FULL.days}&headless=1`,
    async stand(page) {
      // The paving before that arch of the landing round which the other zones lie nearest: the rules grow another island from the same number now and then.
      const { says } = await island(page), isle = await isleOf(page), long = (way: readonly { readonly x: number; readonly z: number }[]): number => way.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - way[i]!.x, q.z - way[i]!.z), 0)
      const ways = archWays(isle, 3).filter((w) => w.arch.a.id === 'landing' || w.arch.b.id === 'landing').map((w) => { const all = w.arch.a.id === 'landing' ? w.way : [...w.way].reverse(), way = all.slice(0, all.indexOf(w.arch.at)); return { at: w.arch.at, way, near: zonesRound(isle, w.arch.at).slice(0, 5).reduce((n, z) => n + z.metres, 0) } }).filter((w) => long(w.way) > 45)
      const { way, at } = ways.sort((p, q) => p.near - q.near)[0]!, { x, z } = areaSpec('landing')
      await page.evaluate(({ way, o }) => {
        const w = window as unknown as Hooked, g = w.__areas
        g.look({ x: way[0]!.x, z: way[0]!.z, half: 70 })
        for (let i = 0; i < 90; i++) g.step(1 / 60)
        g.seat.stand(way[0]!.x - o.x, way[0]!.z - o.z, 0)
        for (let i = 0; i < 400; i++) g.step(1 / 60)
        let k = 1, on = 1, yaw = Math.atan2(way[1]!.x - way[0]!.x, way[1]!.z - way[0]!.z)
        g.seat.press('KeyW', true)
        w.__hand = (dt) => {
          const s = g.seat.where()
          if (!s) return
          const px = s.x + o.x, pz = s.z + o.z
          if (Math.hypot(way[k]!.x - px, way[k]!.z - pz) < 2) { if (k + on < 0 || k + on >= way.length) on = -on; k += on }
          const want = Math.atan2(way[k]!.x - px, way[k]!.z - pz)
          yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw))))
          g.seat.faces(yaw, 0)
        }
      }, { way: way.map(({ x, z }) => ({ x, z })), o: { x, z } })
      return `${says}; ${long(way).toFixed(0)} m of paving before the arch at ${at.x},${at.z}`
    },
  },
  {
    name: 'ride', says: 'the ride over the island', query: `areas=1&seed=${OVER.seed}&days=${OVER.days}&headless=1`,
    async stand(page) {
      const { says, posts } = await island(page), first = posts[0]!, s = areaSpec(first.zone as HeartId), q = postAt(first.post), t = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[(first.post as { turn: 'south' }).turn], by = (m: number): { x: number; z: number } => ({ x: q.x * 24 + Math.sin(t) * m, z: q.y * 24 + Math.cos(t) * m })
      const got = await page.evaluate(({ at, s, yaw }) => {
        const w = window as unknown as Hooked, g = w.__areas, asks = (t: string): boolean => [...document.querySelectorAll<HTMLElement>('.seat-says b.on')].some((e) => (e.textContent ?? '').includes(t)), steps = (n: number): void => { for (let i = 0; i < n; i++) g.step(1 / 60) }
        g.look({ x: at.x + s.x, z: at.z + s.z, half: 70 }); steps(90)
        g.seat.stand(at.x, at.z, yaw); steps(400)
        g.seat.faces(yaw, 0); g.seat.press('KeyW', true); steps(300); g.seat.press('KeyW', false)
        for (let i = 0; i < 800 && asks('get on'); i++) steps(30)
        for (let i = 0; i < 800 && !asks('get on'); i++) steps(30)
        g.seat.press('KeyE', true); steps(150)
        let clock = 0
        w.__hand = (dt) => { clock += dt; g.seat.faces(Math.sin(clock / 4) * 1.6, -0.15) }
        return asks('get off')
      }, { at: by(23.6), s: { x: s.x, z: s.z }, yaw: t + Math.PI })
      if (!got) throw new Error('nothing takes him over the island')
      return says
    },
  },
  { name: 'evening', says: "the zoo's evening from above", query: `${PARK}&headless=1`, stand: (page) => zoo(page, true) },
  {
    name: 'still', says: 'a moment of a night, and no time goes by', query: `headless=1&seed=1&state=${STILL.at}`,
    async stand(page) {
      if (!existsSync(STILL.file)) throw new Error(`first a state in ${STILL.file} (EVEN_STILL)`)
      await page.waitForFunction(() => window.__dino?.ready === true)
      return page.evaluate((ticks) => {
        const w = window as unknown as Hooked
        // Its lamps and what is built bit by bit come up first, as below-frames.ts has it.
        for (let i = 0; i < ticks; i++) window.__dino!.step(1 / 30)
        for (let i = 0; i < 24; i++) window.__dino!.step(0)
        w.__hand = () => {}
        w.__step = () => window.__dino!.step(0)
        const q = window.__dino!.state().game
        return q.act === 'breach' ? `at ${q.breach.player.at.x.toFixed(1)}, ${q.breach.player.at.z.toFixed(1)}, feet ${(q.breach.player.feet ?? 0).toFixed(2)}` : q.act
      }, STILL.ticks)
    },
  },
  {
    name: 'night', says: "the night's level, on the run", query: `headless=1&seed=1&state=${NIGHT.at}`,
    async stand(page) {
      if (!existsSync(NIGHT.file)) throw new Error(`first: node tools/look/even-night.ts ${NIGHT.file}`)
      const inputs = JSON.parse(readFileSync(NIGHT.file.replace(/\.json$/, '-inputs.json'), 'utf8')) as readonly FirstPersonInput[]
      await page.waitForFunction(() => window.__dino?.ready === true)
      return page.evaluate((inputs) => {
        const w = window as unknown as Hooked
        for (let i = 0; i < 4; i++) window.__dino!.step(0)
        let clock = 0, had = -1
        w.__hand = (dt) => {
          // An input a tick: what is due is held till the tick after it.
          const k = Math.floor(clock * 30 + 1e-6)
          if (k !== had && k < inputs.length) { had = k; window.__dino!.act({ hold: { aim: false, open: false, ...inputs[k]!, map: false } } as never) }
          clock += dt
        }
        w.__step = (dt) => window.__dino!.step(dt)
        return `${inputs.length / 30} s of a night`
      }, inputs)
    },
  },
]
