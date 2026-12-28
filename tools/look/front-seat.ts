// Usage: node tools/look/front-seat.ts <out dir> --kept <file> [--at 0.6,12,45:-40:-10,...] [--size 480x270] [--coaster 0] [--states]
// R438, the front seat of his own coaster by night, through his own eyes on the built page, in a player's own kept night (`SAVE{...}END`): he throws the lever, gets in and rides.
//   --at   seconds since the bar's click, each a picture; `:yaw:pitch`, his head turned so many degrees to the left and up from the way the car goes. `beside`: on the platform by the brake; `car`: before the front car, his hand out to it;
//          `bite0.3`: so many seconds after the big one has begun on the pane beside him; `sits12`: he sits on, so many seconds after it stands; `paper`: up again, his paper unfolded;
//          `:big`, `:spring`, `:near`: his head turned to the night's big one, to what springs at him, to the hunter nearest to him; `gate`: over the gate; `home`: a second after it stands; `fall`, `sky`: at the head of the largest fall, and half a second into the light before it
//   --states only writes dist/look-states/seat-AT.json, to be played from (tools/proof/hand.ts)
// DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { coastersOf } from '../../src/core/breach/train.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { driveBuild, root } from '../drive.ts'
import { atBrake, ride } from '../play/frontSeat.ts'

const args = process.argv.slice(2), flag = (name: string, or = ''): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const out = args[0] ?? 'shots/front-seat', [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number], coaster = Number(flag('--coaster', '0'))
const text = readFileSync(flag('--kept'), 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>, { stands } = JSON.parse(all['dinopark.game']!) as { stands: { isle: string; night: string } }
const { isle } = openIsle(stands.isle)!.run, act: BreachAct = atBrake(openNight(stands.night, layLeg(isle, journeyIn(stands.night, isle)!))!, coaster)
const asked = flag('--at', 'beside,car,0.6,12,45,sky,fall,91,96,121,150,home').split(',').map((a) => { const [when, yaw = '0', pitch = '0'] = a.split(':') as [string, string?, string?]; return { name: a.replaceAll(':', '_'), when, look: yaw, yaw: ((Number(yaw) || 0) * Math.PI) / 180, pitch: (Number(pitch) * Math.PI) / 180 } })

const moments = new Map<string, BreachAct>(), c = coastersOf(act.level)[coaster]!, fall = c.ride.find((p) => p.m >= c.falls.m)!.t
let click = -1, off = -1
/** Where a look `at` something goes to: the night's big one, what springs at him, or the hunter nearest to him; null: as asked. */
const seen = (at: string, now: BreachAct): { readonly x: number; readonly z: number; readonly y: number } | null => {
  const b = now.breach, { actor } = b.coasters![coaster]!.springs ?? { actor: -1 }, off = (a: { at: { x: number; z: number } }): number => Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z)
  if (at === 'big') return { ...b.headline.at, y: groundAt(now.level, b.headline.at) + 3.4 }
  const a = at === 'spring' ? b.actors.find((x) => x.id === actor) : at === 'near' ? b.actors.filter((x) => x.mode !== 'dead' && x.pack !== null && x.kind !== 'compy').sort((x, y) => off(x) - off(y))[0] : undefined
  return a === undefined ? null : { ...a.at, y: groundAt(now.level, a.at) + (at === 'spring' ? 2.6 : 1) }
}
const take = (when: string, now: BreachAct): void => {
  for (const a of asked) if (a.when === when && !moments.has(a.name)) {
    const p = now.breach.player, to = seen(a.look, now), by = to === null ? null : { yaw: Math.atan2(-(to.x - p.at.x), -(to.z - p.at.z)), pitch: Math.atan2(to.y - (p.feet ?? 0) - 1.62, Math.hypot(to.x - p.at.x, to.z - p.at.z)) }
    if (by !== null) console.log(`${a.name}: ${(((Math.atan2(Math.sin(by.yaw - p.yaw), Math.cos(by.yaw - p.yaw))) * 180) / Math.PI).toFixed(0)} degrees to the left, ${((by.pitch * 180) / Math.PI).toFixed(0)} up`)
    moments.set(a.name, { ...now, breach: { ...now.breach, player: { ...p, yaw: by?.yaw ?? p.yaw + a.yaw, pitch: by?.pitch ?? p.pitch + a.pitch } } })
  }
}
take('beside', act)
const sits = Math.max(0, ...asked.map((a) => (a.when.startsWith('sits') ? Number(a.when.slice(4)) : 0)))
const end = ride(act, { coaster, up: sits === 0 }, ({ now, n, events }) => {
  if (sits > 0 && now.breach.coasters![coaster]!.phase === 'fills' && now.breach.tick - now.breach.coasters![coaster]!.since > (sits + 0.5) * TICK_HZ) return true
  const b = now.breach, up = b.player.up?.on === 'seat' ? b.player.up : null
  if (up === null && b.coasters![coaster]!.phase === 'rings' && b.tick - (b.coasters![coaster]!.since as number) > 24) take('car', now)
  if (up?.does === 'in' && b.tick - (up.since as number) === 14) take('gate', now)
  for (const e of events) if (e.kind === 'coaster') { if (e.what === 'bar') click = n; if (e.what === 'off') off = n; console.log(`${click < 0 ? '-' : ((n - click) / TICK_HZ).toFixed(1)} s ${e.what}`) }
  if (click >= 0) for (const a of asked) if (/^[\d.]+$/.test(a.when) && n === click + Math.round(Number(a.when) * TICK_HZ)) take(a.when, now)
  if (off >= 0 && n === off + Math.round((fall + 0.1) * TICK_HZ)) take('fall', now)
  const { sky, phase, since } = b.coasters![coaster]!
  if (sky !== undefined && b.tick - sky === 14) take('sky', now)
  if (phase === 'fills' && b.tick - since === TICK_HZ) take('home', now)
  // `bite0.3`: so many seconds after the night's big one has begun on the pane beside him.
  const bites = b.coasters![coaster]!.bites
  if (bites !== undefined) for (const a of asked) if (a.when.startsWith('bite') && b.tick - (bites.at as number) === Math.round(Number(a.when.slice(4)) * TICK_HZ)) take(a.when, now)
  // `sits12`: he sits on, so many seconds after it stands.
  if (phase === 'fills') for (const a of asked) if (a.when.startsWith('sits') && b.tick - since === Math.round(Number(a.when.slice(4)) * TICK_HZ)) take(a.when, now)
})
// `paper`: on his feet on the platform again, with it unfolded.
take('paper', end)

mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
for (const [name, state] of moments) writeFileSync(join(root, 'dist', 'look-states', `seat-${name}.json`), JSON.stringify(state))
if (!args.includes('--states')) {
  mkdirSync(out, { recursive: true })
  await driveBuild(3711, async (page, url) => {
    page.on('pageerror', (e) => console.log('page error', e.message))
    await page.setViewportSize({ width, height })
    for (const { name } of asked) {
      if (!moments.has(name)) { console.log(`never came to ${name}`); continue }
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/seat-${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
      // A few ticks for what the page eases (the hands, the haze); the moment itself is a sixth of a second later than its name.
      // The printed map is loaded beside the game, and drawn by pieces: till then he holds a stand-in.
      if (name.startsWith('paper')) for (let k = 0; k < 40; k++) { await page.evaluate(() => { window.__dino!.act({ hold: { map: true } } as never); window.__dino!.step(1 / 30) }); await page.waitForTimeout(500) }
      const cost = await page.evaluate((map) => {
        for (let i = 0; i < (map ? 90 : 5); i++) { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, map } } as never); window.__dino!.step(1 / 30) }
        return (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.() ?? null
      }, name.startsWith('paper'))
      await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86, timeout: 300_000 })
      console.log(name, cost === null ? '' : `${cost.calls} calls, ${cost.triangles} triangles`)
    }
  })
}
