// How long nights take to lay, and whether they are the same nights: the one thing a change that makes the laying faster may not change.
//
//   node tools/play/laying.ts --cuts=DIR [--nights=follower:1:built,...]        writes what each night is laid from (minutes a zoo), once
//   node tools/play/laying.ts --lay=DIR [--nights=...] [--times=1] [--src=TREE] [--jobs=1]  lays them with TREE's rules (this checkout's), a line each:
//                                                                               its name, seconds of the processor each time, the print of the night, of its ground
//
// A night: `follower|careful|optimiser:<seed>:bare|built|full` (finish.ts), `park:<name>`, `heart:<id>:<seed>`, `leg:<seed>:<days>:<n>` (the n-th area of the journey, or `r<n>`: the road after it).
// Without --nights those of NIGHTS. Two trees measured at one moment on one machine: --src=A,B lays each night with both, by turns.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import type { Journey, Laying } from '../../src/contract/journey.ts'
import type { Cuttable } from '../../src/core/areas/night.ts'
import type { Isle } from '../../src/core/areas/state.ts'

/** The four of the cost first, then zoos of every kind, parks, the island's other areas and the journey. */
const FOUR = ['follower:1:built', 'careful:5:full', 'optimiser:16:built', 'follower:16:built']
const NIGHTS = [
  ...FOUR, ...[2, 3, 4, 7, 11, 28].map((s) => `follower:${s}:${['bare', 'built', 'full'][s % 3]}`), ...[1, 4, 8, 13, 29, 32].map((s) => `careful:${s}:${['built', 'full', 'bare'][s % 3]}`),
  ...[3, 8, 10, 12, 17, 30].map((s) => `optimiser:${s}:${['full', 'built', 'full'][s % 3]}`), ...['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced'].map((p) => `park:${p}`),
  'heart:stables:1', 'heart:aviary:3', 'heart:hatchery:5', 'heart:cliffs:7', 'heart:safari:9', 'leg:3:14:0', 'leg:3:14:r0', 'leg:3:14:1', 'leg:5:24:0', 'leg:5:24:1', 'leg:5:24:2',
]
type Kept = { readonly act: BreachAct } | { readonly isle: Cuttable; readonly journey: Journey } | { readonly act: BreachAct; readonly how: Laying }

const arg = (name: string, or = ''): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const fileOf = (dir: string, night: string): string => join(dir, `${night.replaceAll(':', '-')}.bin`)

async function cutOf(night: string): Promise<Kept | null> {
  const [what, a, b, c] = night.split(':') as [string, string, string, string]
  const { atTheDoor } = await import('../../src/core/testing/cut.ts')
  const { nightOf } = await import('../../src/core/frontback/night.ts')
  if (what === 'park') {
    const found = (await import('../../src/core/testing/referenceParks.ts')).referencePark(a as never)
    return { act: atTheDoor(nightOf(found.park, found.seed as Seed).act) }
  }
  const { playIsle } = await import('../../src/core/areas/play.ts')
  const { landingZoo } = await import('../../src/core/areas/zoo.ts')
  if (what === 'heart') {
    const { cutArea } = await import('../../src/core/areas/night.ts'), { newArea } = await import('../../src/core/areas/site.ts'), { areaOf } = await import('../../src/core/areas/state.ts')
    const { isle } = playIsle(Number(b), landingZoo(Number(b)), 'sensible', 22)
    const cut = cutArea(areaOf(isle, a as never) === undefined ? { ...isle, areas: [...isle.areas, newArea(Number(b), a as never, 0)] } : isle, a as never)
    return cut === null ? null : { act: atTheDoor(cut.act) }
  }
  if (what === 'leg') {
    const { startJourney } = await import('../../src/core/journey/areas.ts'), { legAfter } = await import('../../src/core/journey/legs.ts')
    const isle: Isle = playIsle(Number(a), landingZoo(Number(a)), 'sensible', Number(b), { desk: 'good' }).isle
    let journey = startJourney(isle)
    // On by the first arm of every road, as `onToLeg` walks it.
    for (let n = 0; n < Number(c.replace('r', '')) * 2 + (c.startsWith('r') ? 1 : 0); n++) {
      const { leg } = journey
      if (leg.kind === 'road' && leg.road.to[0] === 'town') return null
      journey = legAfter(isle, leg.kind === 'area' ? { ...journey, done: [...journey.done, leg.area] } : journey, leg.kind === 'area' ? 'road' : leg.road.to[0]!)
    }
    return { isle, journey }
  }
  const { playRunning } = await import('../../src/core/running/play.ts'), { withoutRides } = await import('../../src/core/frontback/rides.ts'), { furnished } = await import('../../src/core/testing/ownZoo.ts')
  const { park } = playRunning(Number(a), what as 'follower', { days: { follower: 16, careful: 11, optimiser: 14 }[what]!, leaves: true, lines: 'good', coasters: 'good' }).run
  return { act: atTheDoor(nightOf(b === 'bare' ? withoutRides({ ...park, decor: [] }) : b === 'full' ? furnished(park) : park, Number(a) as Seed).act) }
}

/** What it is to the bit, in the order it is written, with what JSON leaves out written too. */
const print = (thing: unknown): string => createHash('sha256').update(JSON.stringify(thing, (_key, v: unknown) =>
  v instanceof Set ? { set: [...v] } : v instanceof Map ? { map: [...v] } : ArrayBuffer.isView(v) ? { of: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') }
    : v === undefined ? 'undefined' : typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0)) ? `n${Object.is(v, -0) ? '-0' : v}` : v)).digest('hex').slice(0, 12)

async function lay(night: string, dir: string, src: string, times: number): Promise<string> {
  if (!existsSync(fileOf(dir, night))) return `${night} not cut`
  const from = (p: string): Promise<any> => import(join(src, p))
  const { withOneNight } = await from('src/core/breach/oneNight.ts'), { layLeg } = await from('src/core/journey/legs.ts'), { nightMade } = await from('src/core/ground/made.ts')
  const took: string[] = [], prints = new Set<string>()
  for (let i = 0; i < times; i++) {
    const cut = deserialize(readFileSync(fileOf(dir, night))) as Kept
    const t = process.cpuUsage(), w = performance.now()
    const act = ('isle' in cut ? layLeg(cut.isle, cut.journey) : withOneNight(cut.act, 'how' in cut ? { how: cut.how } : {})) as BreachAct
    const { user, system } = process.cpuUsage(t)
    took.push(`${((user + system) / 1e6).toFixed(2)}/${((performance.now() - w) / 1e3).toFixed(2)}`)
    const { net: { fields: _f, ...net }, ground, nav } = nightMade(act.level)
    prints.add(`${print(act)} ${print({ net, ground, nav })}`)
  }
  return `${night.padEnd(20)} ${took.join(' ')} | ${[...prints].join(' AND THEN ')}`
}

const cuts = arg('cuts'), dir = arg('lay'), nights = arg('nights') === '' ? NIGHTS : arg('nights') === 'four' ? FOUR : arg('nights').split(',')
if (process.argv.includes('--one')) {
  if (cuts !== '') { const cut = await cutOf(nights[0]!); if (cut !== null) writeFileSync(fileOf(cuts, nights[0]!), serialize(cut)); console.log(nights[0], cut === null ? 'none there' : 'cut') }
  else console.log(await lay(nights[0]!, dir, arg('src'), Number(arg('times', '1'))))
} else if (cuts !== '' || dir !== '') {
  if (cuts !== '') mkdirSync(cuts, { recursive: true })
  else console.log(`${readdirSync(dir).length} cuts; processor seconds/seconds, the night's print, its ground's`)
  const srcs = arg('src', '.').split(',').map((s) => resolve(s))
  // Each in a process of its own, so that nothing is remembered from the one before; two trees by turns.
  const todo = nights.filter((n) => cuts === '' || !existsSync(fileOf(cuts, n)))
  await Promise.all(Array.from({ length: Number(arg('jobs', '1')) }, async () => {
    for (let n = todo.shift(); n !== undefined; n = todo.shift()) for (const [i, src] of (cuts === '' ? srcs : ['.']).entries()) {
      const child = spawn(process.execPath, [import.meta.filename, '--one', `--nights=${n}`, `--src=${src}`, ...process.argv.filter((a) => /^--(cuts|lay|times)=/.test(a))], { stdio: ['ignore', 'pipe', 'inherit'] })
      let out = ''
      child.stdout.on('data', (d) => { out += d })
      await new Promise((done) => child.on('close', done))
      process.stdout.write(`${srcs.length > 1 && cuts === '' ? `${i} ` : ''}${out === '' ? `${n} DIED\n` : out}`)
    }
  }))
}
