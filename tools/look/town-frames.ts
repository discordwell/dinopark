// Usage: node tools/look/town-frames.ts OUT [--at=dark,0.5,3,6.5,14] [--men=all,one,none] [--eyes=30;44;60;70;30,-4>0,0] [--after=quiet|big] [--seed=3] [--days=22] [--size=960x540] [--states] [--meshes]
// The town past the gate (R355, src/core/data/townEnd.ts) on the built page, he set down on the way; each picture with its draw calls and triangles.
//   --at    seconds since the first window was lit; `dark`: 3 s before it; `slam`: as the leaves meet; `call:N`: N seconds after the men began to call; `among:N`: N seconds after he came among them (R403), two of them heard on the radio and one on a pipe; `black:N`: after it grows dark
//   --men   who lives: all; `one`: one of them is dead; none
//   --eyes  metres down the way, on its middle, looking to the first lamp; `s,side` that far to the right of the gate's axis; `s,side>s,side,y` looks at a place y metres over its ground; `gate` back at the gate from 14 m
//   --ask=U,V  what is drawn at that place of each picture (0 to 1 from its left and its top), nearest first
//   --states  only writes dist/look-states/town-MEN-AT.json; `--at=before` 9 m before the gate, everything opened, to be played from (tools/proof/hand.ts, ?state=look-states/town-all-before.json), `--at=before-big` with the big one near
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { MemberId, Tick } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { darkFor } from '../../src/core/breach/townRoad.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { TOWN_END } from '../../src/core/data/townEnd.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, onToLeg } from '../../src/core/journey/legs.ts'
import { offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import { fromGate, pastGate } from '../../src/core/journey/townEnd.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'town-frames')
const ats = (flags.get('at') ?? 'dark,0.5,3,6.5,14').split(','), lives = (flags.get('men') ?? 'all').split(','), eyes = (flags.get('eyes') ?? '30;44;60;70').split(';')
const seed = Number(flags.get('seed') ?? 3), days = Number(flags.get('days') ?? 22), struck = flags.get('after') === 'big'

const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
/** On to the road that goes to the town. */
function toTheTown(): BreachAct {
  const first = layLeg(isle, startJourney(isle))
  for (let n = 1; n < 12; n += 2) { const act = onToLeg(isle, first, n); if (act.level.road?.town !== undefined) return JSON.parse(JSON.stringify(act)) as BreachAct }
  throw new Error('no road goes to the town')
}
const road = toTheTown(), town = road.level.road!.town!, gate = town.gate
const T0 = 400 * TICK_HZ

function men(act: BreachAct, who: string): BreachAct {
  const all = act.breach.withYou
  if (who === 'all') return act
  const dead = who === 'none' ? [...all] : [all[Math.min(1, all.length - 1)]!]
  return { ...act, breach: { ...act.breach, withYou: all.filter((m) => !dead.includes(m)), dead: [...act.breach.dead, ...dead] as MemberId[] } }
}
function stood(act: BreachAct, at: string, s: number, side: number): BreachAct {
  const b = act.breach, tick = T0 as Tick, ago = (sec: number): Tick => (T0 - Math.round(sec * TICK_HZ)) as Tick, into = gate.yaw + Math.PI, p = pastGate(gate, s, side)
  const him = { ...b.player, at: p, feet: groundAt(act.level, p), yaw: into, pitch: 0, inside: null, underground: null }
  const night = { ...b.mapNight!, armedAt: 1 as Tick, gateFound: ago(6), gateOpens: ago(5), gateUnlocked: ago(30), radioAt: ago(300) }
  if (at.startsWith('before')) return { ...act, breach: { ...b, men: { since: ago(300), calm: ago(300), heard: b.withYou.slice(1, 3) as number[] }, pipe: { at: ago(300), by: b.withYou[0]! as number, away: true as const }, tick, player: him, mapNight: { ...night, gateOpens: ago(0.5) }, ...(at === 'before' ? { actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' as const } } : { headline: { ...b.headline, phase: 'striking' as const, at: pastGate(gate, -26, 1), facing: into, unseenFor: 0 } }) } }
  const after = struck ? { after: 'headline' as const } : {}, dark = darkFor(after)
  const [what, n] = at.split(':'), num = Number(n ?? at)
  const call = TOWN_END.lampAt + TOWN_END.call.after + 1
  const woke = what === 'dark' || what === 'slam' ? null : what === 'call' ? call + num : what === 'among' ? call + 8 + num : what === 'black' ? call + 9 + num : num
  const since = what === 'slam' ? 3.2 : woke === null ? dark - 3 : dark + woke
  const leaving = { since: ago(since), from: { at: pastGate(gate, 1.6, 0), yaw: into, pitch: 0, pace: 3 }, free: true as const, ...after, ...(woke === null ? {} : { wakes: ago(woke) }), ...(what === 'call' || what === 'black' || what === 'among' ? { calls: ago(woke! - call) } : {}), ...(what === 'among' ? { among: ago(num) } : {}), ...(what === 'black' ? { goes: ago(num) } : {}) }
  return { ...act, breach: { ...b, ...(what === 'among' ? { men: { since: ago(300), calm: ago(300), heard: b.withYou.slice(1, 3) as number[] }, pipe: { at: ago(300), by: b.withYou[0]! as number, away: true as const } } : {}), tick, player: him, leaving, mapNight: { ...night, gateOpens: ago(since + 5) }, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...b.headline, phase: 'away' as const } } }
}
interface Eye { readonly s: number; readonly side: number; readonly x: number; readonly z: number; readonly y: number; readonly yaw: number; readonly pitch: number }
function eyeOf(name: string): Eye {
  const [from, to] = name === 'gate' ? ['14', '0,0,2.5'] : name.split('>') as [string, string | undefined], [s, off] = from.split(',').map(Number) as [number, number?]
  // On the way's own middle, unless told how far off the gate's axis.
  const line = town.way.at.map(([x, z]) => ({ x, z })), side = off ?? fromGate(gate, pointAlong(line, offLine(line, pastGate(gate, s, 0)).along).at).side
  const p = pastGate(gate, s, side), [ts, tside = 0, ty = 1.4] = (to ?? `${TOWN_END.lamp.s},${TOWN_END.lamp.side - 2},1.6`).split(',').map(Number) as [number, number?, number?], q = pastGate(gate, ts, tside)
  const y = groundAt(road.level, p) + 1.68, l = Math.hypot(q.x - p.x, q.z - p.z)
  return { s, side, x: p.x, z: p.z, y, yaw: Math.atan2(-(q.x - p.x), -(q.z - p.z)), pitch: Math.atan2(groundAt(road.level, q) + ty - y, l) }
}

const served = join(root, 'dist', 'look-states'), file = (who: string, at: string): string => `town-${who}-${at.replaceAll(':', '')}`
const write = async (): Promise<void> => {
  await mkdir(served, { recursive: true })
  for (const who of lives) for (const at of ats) await writeFile(join(served, `${file(who, at)}.json`), JSON.stringify(stood(men(road, who), at, at.startsWith('before') ? -9 : 30, at.startsWith('before') ? 0.5 : 0)))
}
console.log(`with him: ${road.breach.withYou.join(' ')}; the cut took ${road.level.detail.culled.join(' ')} (in the room ${road.level.detail.inRoom}), at home hurt ${road.level.detail.injured.join(' ')}`)
if (flags.has('states')) await write()
else {
  await mkdir(out, { recursive: true })
  const [width, height] = (flags.get('size') ?? '960x540').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await write()
    await page.setViewportSize({ width, height })
    page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
    page.on('console', (m) => { if (m.type() === 'error') console.log(`CONSOLE ${m.text().slice(0, 600)}`) })
    await page.addInitScript(() => { Object.assign(window, { __fpNoHeld: true }) })
    for (const who of lives) for (const at of ats) {
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${file(who, at)}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      for (const [i, name] of eyes.entries()) {
        const eye = eyeOf(name)
        await page.evaluate((e) => { ;(window as unknown as { __fpEye?: unknown }).__fpEye = e; window.__dino!.step(1 / 30); window.__dino!.step(0) }, eye)
        const to = join(out, `${who}-${at.replaceAll(':', '')}-${name.includes('>') ? `eye${i}` : name.replace(',', '_')}.jpg`)
        await page.screenshot({ path: to, type: 'jpeg', quality: 86, timeout: 300_000 })
        const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number; meshes: Record<string, number> } }).__fpCost?.() ?? null)
        console.log(`${who} ${at} ${name}: ${cost === null ? '' : `calls ${cost.calls} triangles ${cost.triangles}`}`)
        if (flags.has('ask')) { const [u, v] = flags.get('ask')!.split(',').map(Number) as [number, number]; console.log((await page.evaluate(([a, b]) => (window as unknown as { __fpAt: (u: number, v: number) => string[] }).__fpAt(a!, b!), [u, v])).slice(0, 5).join('\n')) }
        if (cost && flags.has('meshes')) console.log('   ', Object.entries(cost.meshes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '))
      }
    }
  })
}
