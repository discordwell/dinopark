// How much of a hunter goes through wire, gates, pillars and walls: over scripted nights and over stands at the pens' own gates, by the body as it is drawn (which way it lies, how long it is).
//
//   node tools/play/atFences.ts [--gates=compact,sprawling,exposed,built:2] [--nights=compact:3,sprawling:5] [--journeys=3:8] [--policy=sneak|stand] [--minutes=15] [--seconds=40] [--jobs=2] [--where] [--trace=PEN]
//
// --states: the stands are not played but written as dist/look-states/gate-<park>-<pen>.json, to be opened on the page (`?state=look-states/...`, tools/proof/hand.ts).
// gates: at every shut keepers' gate of a park he stands behind it, looking out, and a pair of hunters outside has seen him: `seconds` of each. nights and journeys as inThings.ts has them.
// A line each: seconds a hunter had something of that kind within its length and was within 30 m of him; of those, how many more than DEEP of it was beyond it; the most that was; by what.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import type { Actor, BreachState } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { across } from '../../src/core/breach/animals/longBody.ts'
import { COMES_ROUND, wantsToLie } from '../../src/core/breach/nightBody.ts'
import { huntsBySight } from '../../src/core/breach/sight.ts'
import { wrapAngle } from '../../src/core/breach/player.ts'
import { LONG } from '../../src/core/data/animals.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { inAJeep } from '../../src/core/journey/jeep.ts'
import { groundAt, isBore, isEdge, worldOf } from '../../src/core/ground/world.ts'
import { FRESH_DRIVER, nextDriverStep, type DriverMind } from '../../src/core/scripted/driverBot.ts'
import { startOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
/** A nose against the wire is as it should be: more of it than this past the wire is through it. */
const DEEP = 0.25
const kindOf = (id: string): string => id.replace(/#.*/, '').split(':').filter((s) => !/^-?[\d.,]+$/.test(s)).slice(0, 2).join(':')
const seconds = (n: number): string => (n / TICK_HZ).toFixed(1)

/** The way each hunter's body lies as the page has it (src/game/horror/index.ts `stand`), a tick at a time. */
function lies() {
  const had = new Map<number, { at: Vec2; v: Vec2; yaw: number }>()
  return (a: Actor): number => {
    const face = a.facing + Math.PI, was = had.get(a.id as number)
    const v = was === undefined ? { x: 0, z: 0 } : { x: was.v.x + ((a.at.x - was.at.x) * TICK_HZ - was.v.x) * (1 - Math.exp(-COMES_ROUND.pace / TICK_HZ)), z: was.v.z + ((a.at.z - was.at.z) * TICK_HZ - was.v.z) * (1 - Math.exp(-COMES_ROUND.pace / TICK_HZ)) }
    const want = a.mode === 'leap' || a.mode === 'crouch' ? face : wantsToLie(face, v)
    const yaw = was === undefined ? want : was.yaw + wrapAngle(want - was.yaw) * (1 - Math.exp(-COMES_ROUND.body / TICK_HZ))
    had.set(a.id as number, { at: a.at, v, yaw })
    return wrapAngle(yaw - Math.PI)
  }
}

interface Count { near: number; through: number; most: number; moved: number; turned: number; readonly by: Map<string, number>; readonly does: Map<string, number>; readonly worst: Map<string, { n: number; at: string }> }
const none = (): Count => ({ near: 0, through: 0, most: 0, moved: 0, turned: 0, by: new Map(), does: new Map(), worst: new Map() })
const add = <K>(m: Map<K, number>, k: K, n = 1): void => void m.set(k, (m.get(k) ?? 0) + n)

function counter(c: Count, trace?: (line: string) => void) {
  const lie = lies(), last = new Map<number, { at: Vec2; yaw: number }>()
  return (act: BreachAct, t: number): void => {
    const { level, breach: b } = act
    if (b.player.underground !== null) return
    for (const a of b.actors) {
      if (a.mode === 'dead' || !huntsBySight(a.kind) || !(a.kind in LONG)) continue
      const yaw = a.lies ?? lie(a), was = last.get(a.id as number), gap = distance(a.at, b.player.at)
      last.set(a.id as number, { at: a.at, yaw })
      if (gap > 30) continue
      const feet = a.feet ?? groundAt(level, a.at), reach = LONG[a.kind as keyof typeof LONG].tail
      const by = collidersIn(worldOf(level).set, { min: { x: a.at.x - reach, z: a.at.z - reach }, max: { x: a.at.x + reach, z: a.at.z + reach } }, (x) => x.blocksMove && x.lets === undefined && !isEdge(x) && !isBore(x) && (x.band === undefined || (x.band.from < feet + 1.4 && x.band.to > feet + 1)))
      const jeeps = b.jeeps?.some((j) => distance(j.at, a.at) < reach + 2) === true
      if (!jeeps && !by.some((x) => signedDistance(x.shape, a.at).distance < reach)) continue
      c.near++
      if (was !== undefined) { c.moved = Math.max(c.moved, distance(was.at, a.at)); c.turned = Math.max(c.turned, Math.abs(wrapAngle(yaw - was.yaw))) }
      const ends = ([1, -1] as const).map((way) => ({ way, hit: across(level, a, yaw, way, false) }))
      const jeep = b.jeeps?.some((j) => [1, -1].some((w) => { const m = w > 0 ? LONG[a.kind as keyof typeof LONG].nose - 0.3 : -reach + 0.3; return inAJeep(j, { x: a.at.x - Math.sin(yaw) * m, z: a.at.z - Math.cos(yaw) * m }) > 0.1 })) === true
      const past = Math.max(...ends.map((e) => e.hit?.past ?? 0), jeep ? 0.5 : 0)
      const at = ends.reduce((x, y) => ((y.hit?.past ?? 0) > (x.hit?.past ?? 0) ? y : x)), what = `${at.way > 0 ? 'nose' : 'tail'} ${at.hit === null ? 'jeep' : kindOf(at.hit.by)}`
      trace?.(`${(t / TICK_HZ).toFixed(1)} ${a.id} ${a.mode}/${b.prowl?.find((m) => m.pack === a.pack)?.knows ?? '-'}/${a.prowl?.does ?? '-'} at ${a.at.x.toFixed(2)},${a.at.z.toFixed(2)} faces ${a.facing.toFixed(2)} lies ${yaw.toFixed(2)} ${past > DEEP ? `THROUGH ${past.toFixed(2)} ${what}` : ''} him ${gap.toFixed(1)}`)
      if (past <= DEEP) continue
      c.through++
      c.most = Math.max(c.most, past)
      add(c.by, what)
      add(c.does, `${a.mode}/${a.prowl?.does ?? '-'}`)
      const k = `${a.id} ${at.hit?.by ?? 'jeep'}`, w = c.worst.get(k)
      c.worst.set(k, { n: (w?.n ?? 0) + 1, at: w?.at ?? `${(t / TICK_HZ).toFixed(0)} s, ${a.kind} at ${a.at.x.toFixed(1)},${a.at.z.toFixed(1)} ${a.mode}/${a.prowl?.does ?? '-'}` })
    }
  }
}
const rows = (m: Map<string, number>): string => [...m].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, n]) => `${k} ${seconds(n)}`).join(', ')
const said = (what: string, c: Count): void => {
  console.log(`${what}: beside something ${seconds(c.near)} s, through it ${seconds(c.through)} s (${((100 * c.through) / Math.max(1, c.near)).toFixed(1)}%), at most ${c.most.toFixed(2)} m; quickest tick ${(c.moved * TICK_HZ).toFixed(1)} m/s, ${((c.turned * TICK_HZ * 180) / Math.PI).toFixed(0)} deg/s\n   ${rows(c.by)}\n   ${rows(c.does)}`)
  if (process.argv.includes('--where')) for (const [k, v] of [...c.worst].sort((x, y) => y[1].n - x[1].n).slice(0, 8)) console.log(`     ${seconds(v.n)} s ${k.slice(0, 80)} from ${v.at}`)
  console.log(`= ${c.near} ${c.through}`)
}

/** Behind each shut keepers' gate, a pair outside that has seen him. */
function atGates(begun: BreachAct, c: Count, name: string): void {
  // Out of the tunnel with his gun and his map first.
  let act = begun, mind: DriverMind = FRESH_DRIVER
  for (let t = 0; t < 90 * TICK_HZ && (act.breach.opening !== null || t < 25 * TICK_HZ); t++) {
    const step = nextDriverStep(act, 0.7, mind, false), next = advanceBreach(act, step.input)
    mind = step.mind
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
  }
  const { level, breach } = act, only = arg('trace', '')
  const gates = level.geometry.colliders.filter((x) => /^gate:\d+:shut/.test(x.id) && x.shape.kind === 'wall')
  const pack = breach.prowl!.map((m) => m.pack).find((p) => breach.actors.some((a) => a.pack === p && a.kind === (arg('kind', 'dilophosaurus') as Actor['kind']) && a.mode !== 'dead')) ?? breach.prowl![0]!.pack
  let stood = 0
  for (const g of gates) {
    if (g.shape.kind !== 'wall' || (only !== '' && !g.id.startsWith(`gate:${only}:`))) continue
    const { a, b } = g.shape, mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, long = distance(a, b), n = { x: -(b.z - a.z) / long, z: (b.x - a.x) / long }
    const box = level.land?.pits.find((p) => p.pen === Number(g.id.split(':')[1]))?.box
    for (const side of [1, -1]) {
      // His side is the pen's.
      if (box !== undefined && Math.hypot(mid.x + n.x * side * 3 - (box.min.x + box.max.x) / 2, mid.z + n.z * side * 3 - (box.min.z + box.max.z) / 2) > Math.hypot(mid.x - n.x * side * 3 - (box.min.x + box.max.x) / 2, mid.z - n.z * side * 3 - (box.min.z + box.max.z) / 2)) continue
      const him = { x: mid.x + n.x * side * 1.3, z: mid.z + n.z * side * 1.3 }, out = (m: number, along: number): Vec2 => ({ x: mid.x - n.x * side * m + ((b.x - a.x) / long) * along, z: mid.z - n.z * side * m + ((b.z - a.z) / long) * along })
      const pair = breach.actors.filter((x) => x.pack === pack), y = groundAt(level, him)
      if (Math.abs(groundAt(level, out(3, 0)) - y) > 1) continue
      let now: BreachAct = { ...act, breach: { ...breach, tick: (breach.tick as number) as BreachState['tick'], player: { ...breach.player, at: him, feet: y, yaw: Math.atan2(n.x * side, n.z * side), underground: null, inside: null },
        actors: breach.actors.map((x) => { const k = pair.findIndex((p) => p.id === x.id); return k < 0 ? (huntsBySight(x.kind) ? { ...x, mode: 'dead' as const } : x) : { ...x, at: out(7, k === 0 ? -2 : 2), feet: groundAt(level, out(7, k === 0 ? -2 : 2)), mode: 'alert' as const, timer: 0.3 } }),
        prowl: breach.prowl!.map((m) => (m.pack === pack ? { ...m, knows: 'coming' as const, since: breach.tick, sure: 1 } : m)) } }
      if (process.argv.includes('--states')) {
        mkdirSync('dist/look-states', { recursive: true })
        writeFileSync(`dist/look-states/gate-${name}-${g.id.split(':')[1]}.json`, JSON.stringify(now))
        console.log(`   gate-${name}-${g.id.split(':')[1]}`)
        continue
      }
      const count = counter(c, only === '' ? undefined : (line) => console.log(line))
      stood++
      for (let t = 0; t < Number(arg('seconds', '40')) * TICK_HZ; t++) {
        const next = advanceBreach(now, { ...IDLE_INPUT })
        if (!next.ok || next.state.act !== 'breach') break
        now = next.state
        // He is held there whole: what is asked is where they stand.
        now = { ...now, breach: { ...now.breach, player: { ...now.breach.player, at: him } } }
        count(now, t)
      }
    }
  }
  console.log(`   ${stood} stands at ${gates.length} gates`)
}

if (process.argv.includes('--one')) {
  const [how, what] = arg('what', '').split('=') as [string, string], c = none()
  if (how === 'gates') { const [p, s] = what.split(':'); atGates(startOf(p!, s === undefined ? undefined : Number(s))!.act, c, p!) }
  else {
    const { playIsle } = await import('../../src/core/areas/play.ts'), { landingZoo } = await import('../../src/core/areas/zoo.ts'), { withOneNight } = await import('../../src/core/breach/oneNight.ts')
    const { cutJourney, layingOf, nextLeg } = await import('../../src/core/journey/legs.ts'), { legOver } = await import('../../src/core/journey/clock.ts'), { atTheDoor } = await import('../../src/core/testing/cut.ts')
    const [p, s] = what.split(':'), journey = how === 'journeys'
    let act: BreachAct, isle = null as ReturnType<typeof playIsle>['isle'] | null
    if (journey) {
      isle = playIsle(Number(p), landingZoo(Number(p)), 'sensible', Number(s), { desk: 'good' }).isle
      const cut = cutJourney(isle)!
      act = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
    } else act = startOf(p!, s === undefined ? undefined : Number(s))!.act
    let mind: DriverMind = FRESH_DRIVER, count = counter(c)
    for (let t = 0; t < Number(arg('minutes', '15')) * 60 * TICK_HZ; t++) {
      const step = nextDriverStep(act, 0.7, mind, journey)
      mind = step.mind
      const next = advanceBreach(act, step.input)
      if (!next.ok || next.state.act !== 'breach') break
      act = next.state
      count(act, t)
      if (journey && legOver(act)) { act = nextLeg(isle!, act); mind = FRESH_DRIVER; count = counter(c) }
    }
  }
  said(arg('what', ''), c)
  process.exit(0)
}

const todo = ['gates', 'nights', 'journeys'].flatMap((how) => arg(how, '').split(',').filter((w) => w !== '').map((w) => `${how}=${w}`))
let [near, through] = [0, 0]
await Promise.all(Array.from({ length: Number(arg('jobs', '2')) }, async () => {
  for (let what = todo.shift(); what !== undefined; what = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--what=${what}`, ...process.argv.slice(2).filter((a) => /^--(minutes|seconds|where|trace|kind|states)/.test(a))], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    process.stdout.write(out.replace(/^= .*\n/m, ''))
    const n = /^= (\d+) (\d+)/m.exec(out)
    near += Number(n?.[1] ?? 0)
    through += Number(n?.[2] ?? 0)
  }
}))
console.log(`beside something ${seconds(near)} s, through it ${seconds(through)} s, ${((100 * through) / Math.max(1, near)).toFixed(2)}%`)
