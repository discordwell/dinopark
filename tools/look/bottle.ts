// Usage: node tools/look/bottle.ts <out dir> (--kept <file> | --isle <seed> [--days 16]) [--young <species>] [--coat <coat>] [--named <name>] [--size 480x270] [--only hand,taken,...]
// R433, a feeding bottle in the hatchery's hall: his hand at the shelf, one in it, the young one coming, drinking, pushing, wiping its head on him, going behind him, asleep by a warm tub; and the cold tub's label.
// `--kept`: a player's own night as bin/keep-save.sh keeps it (`SAVE{...}END`), stood before the shelf. `--young`: whose yard it is said to be in. ISLES: the folder the islands are kept in. DRIVE_NO_BUILD=1 serves the dist/ already built.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { furnitureOf } from '../../src/core/breach/roomFurniture.ts'
import { hallPoint } from '../../src/core/breach/roomPlace.ts'
import { SHELF } from '../../src/core/data/bottles.ts'
import { TUBS } from '../../src/core/data/halls.ts'
import { add, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or = ''): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const out = args[0] ?? 'shots/bottle', [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]

/** The hatchery's leg of a player's kept night, as he left it; or of a scripted island's night, nobody on it yet. */
function laid(): BreachAct {
  const file = flag('--kept')
  if (file !== '') {
    const text = readFileSync(file, 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>, { stands } = JSON.parse(all['dinopark.game']!) as { stands: { isle: string; night: string } }
    const { isle } = openIsle(stands.isle)!.run
    return openNight(stands.night, layLeg(isle, journeyIn(stands.night, isle)!))!
  }
  const seed = Number(flag('--isle', '1')), days = Number(flag('--days', '16')), kept = `${process.env.ISLES}/${seed}-${days}.v8`
  const isle = process.env.ISLES && existsSync(kept) ? (deserialize(readFileSync(kept)) as Isle) : playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
  if (process.env.ISLES && !existsSync(kept)) writeFileSync(kept, serialize(isle))
  const journey = startJourney(isle), at = journey.areas.indexOf('hatchery')
  if (at < 0) throw new Error(`the night of island ${seed} does not go to the hatchery: ${journey.areas.join()}`)
  return layLeg(isle, { ...journey, seen: journey.areas.slice(0, at + 1), done: journey.areas.slice(0, at), leg: { kind: 'area', area: 'hatchery' } } as never)
}

const whole = laid(), young = flag('--young'), act: BreachAct = young === '' ? whole : { ...whole, level: { ...whole.level, yard: { species: young as SpeciesId, name: flag('--named', 'Pip'), coat: flag('--coat', 'rust'), genes: {}, who: 1 } } }
const { level, breach: b } = act, room = level.rooms!.find((r) => r.hall === 'hatchery')!, shelf = furnitureOf(room).find((f) => f.kind === 'own' && f.own === SHELF.own)!
console.log(`the one of the yard: ${JSON.stringify(level.yard ?? null)?.slice(0, 160)}; kept: ${JSON.stringify(b.young ?? null)}, siren ${b.rooms?.zones.map((z) => z.thrownAt ?? '-').join()}`)
const before = add(shelf.at, scale(shelf.front, 1.55)), tub = hallPoint(room, TUBS.dark)
const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const { peek: _p, move: _m, ride: _r, ...rooms } = b.rooms!, { jeep: _j, up: _u, feet: _f, ...you } = b.player
const stands = (at: Vec2, yaw: number, pitch: number): object => ({ ...act, breach: { ...b, rooms, opening: null, phase: 'crossing', armed: true, useHeld: false, map: { raisedSeconds: 0, circle: null, notes: [] }, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' })),
  player: { ...you, at, yaw, pitch, underground: b.player.underground ?? room.hatches[0]!.pen, inside: null, stance: 'walk' } } })

/** The page's own side: ticks with keys, his look going to what it is told to. */
type Look = 'keep' | 'young' | 'shelf'
interface Now { readonly tick: number; readonly young?: { readonly at: Vec2; readonly fed?: number; readonly lies?: number; readonly out?: true }; readonly bottles?: { readonly held?: { readonly milk: number; readonly sucks?: number; readonly empty?: number } }; readonly player: { readonly at: Vec2; readonly yaw: number; readonly pitch: number } }

mkdirSync(out, { recursive: true })
await driveBuild(3700, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  const open = async (state: object, n: string): Promise<void> => {
    writeFileSync(join(root, 'dist', 'look-states', 'bottle.json'), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/bottle.json&n=${n}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
  }
  /** `seconds` at the most, or till what is asked for is so. */
  const step = (keys: object, seconds: number, look: Look = 'keep', till = ''): Promise<Now> => page.evaluate(([k, s, l, t]) => {
    const now = (): Now => (window.__dino!.state().game as never as { breach: Now }).breach, wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a)), most = (x: number, by: number): number => Math.max(-by, Math.min(by, x))
    const is: Record<string, (x: Now) => boolean> = { '': () => false, near: (x) => x.young?.out === true && Math.hypot(x.young.at.x - x.player.at.x, x.young.at.z - x.player.at.z) < 4.5, sucks: (x) => x.bottles?.held?.sucks !== undefined, third: (x) => (x.bottles?.held?.milk ?? 1) < 0.45, last: (x) => (x.bottles?.held?.milk ?? 1) < 0.12, fed: (x) => x.young?.fed !== undefined, lies: (x) => x.young?.lies !== undefined }
    for (let i = 0; i < (s as number) * 30 && !is[t as string]!(now()); i++) {
      const x = now(), { at, yaw, pitch } = x.player, to = l === 'young' ? x.young?.at : undefined, far = to === undefined ? 1 : Math.hypot(to.x - at.x, to.z - at.z)
      const turn = to === undefined ? { yawDelta: 0, pitchDelta: 0 } : { yawDelta: most(wrap(Math.atan2(-(to.x - at.x), -(to.z - at.z)) - yaw), 0.09), pitchDelta: far < 2.6 ? 0 : most(Math.atan2(-0.75, far) - pitch, 0.03) }
      window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, ...turn, ...(k as object) } } as never)
      window.__dino!.step(1 / 30)
    }
    return now()
  }, [keys, seconds, look, till] as const)
  let i = 0
  const shot = async (name: string): Promise<void> => { const x = await step({}, 0); await page.screenshot({ path: join(out, `${++i}-${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 }); console.log(name, JSON.stringify({ tick: x.tick, young: x.young, held: x.bottles?.held })) }
  await open(stands(before, yawTo(before, shelf.at), -0.12), 'shelf')
  await step({}, 1)
  await shot('hand')
  await step({ use: true }, 0.1)
  await step({}, 0.7)
  await shot('taken')
  await step({}, 14, 'young', 'near')
  await shot('comes')
  await step({}, 8, 'young', 'sucks')
  await step({}, 0.9, 'young')
  await shot('drinks')
  // The top of its first push.
  await step({}, 0.77, 'young')
  await shot('pushes')
  await step({}, 9, 'young', 'last')
  await shot('last')
  await step({}, 3, 'young', 'fed')
  await step({}, 1.1, 'young')
  await shot('wipes')
  await step({}, 3, 'young')
  // He goes a few steps over the hall, and looks round.
  await step({ moveZ: 1, yawDelta: 0.012 }, 2.4)
  await step({}, 2.4, 'young')
  await shot('behind')
  await step({}, 60, 'young', 'lies')
  await step({}, 3, 'young')
  await shot('sleeps')
  const by = add(tub, scale({ x: Math.sin(shelfYaw()), z: Math.cos(shelfYaw()) }, 1.7))
  await open(stands(by, yawTo(by, tub), -0.55), 'label')
  await step({}, 1.5)
  await shot('label')
})
/** The way the cold tub's label looks: along the hall. */
function shelfYaw(): number { const a = hallPoint(room, { x: 0, z: 0 }), z = hallPoint(room, { x: 0, z: 1 }); return Math.atan2(z.x - a.x, z.z - a.z) }
