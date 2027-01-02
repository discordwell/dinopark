/**
 * What is written for the night and never comes. His men were in no night for six days (2026-12-27 to 2027-01-02) and no test said so, for the tests put them in by hand. So whole nights are played by the real rules, from the
 * control room to the morning after, on islands as they are built by day and by different players, and everything the night can tell, sound, say, do or show (writtenFor.ts has the lists, out of the contracts and the data) is
 * counted as it comes.
 *
 *   ISLES=/tmp/isles node tools/play/neverComes.ts [--islands=1263-1265] [--builders=sensible,rich] [--ways=sneak,clever,shoot,turns] [--jobs=6] [--keep=ROWS.txt] [--all]
 *   node tools/play/neverComes.ts --read=ROWS.txt [--all]
 *
 * Each island once, its builder and its player by turns; three take some minutes. Three lists: what came in none of the nights, in fewer than one of ten, and more than ten times a night. Beside each of the first stands why
 * (neverWhy.ts): it waits for something rare or for a person's hand, or it is another night's. Two lines stand before them, and those are to be looked at: what was not even there on any leg of any night (thereTonight.ts), and what nobody has said why. `--all`: how often each came, in how many of the nights.
 * Advice: it ends well whatever it finds. A sound counts as it would be heard, by the game's own engine without a sound made (silent.ts); a thing as it is drawn within 30 metres of him, in his storey.
 */
import { execFile } from 'node:child_process'
import { appendFileSync, readFileSync, rmSync } from 'node:fs'
import type { BreachAct, EndingAct, GameEvent } from '../../src/contract/game.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { cameHome, memorials } from '../../src/core/areas/crew.ts'
import { dinedLastNight, fedLastNight, ledLastNight, rodeHome, trainLastNight } from '../../src/core/areas/deeds.ts'
import { enterIsle, type IsleRun } from '../../src/core/areas/run.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { cameBy } from '../../src/core/breach/field.ts'
import { moonNow } from '../../src/core/breach/moon.ts'
import { inTheRoom } from '../../src/core/breach/roomPlace.ts'
import { nightDeeds } from '../../src/core/journey/deeds.ts'
import { closedLeg } from '../../src/core/journey/gates.ts'
import { nextLeg } from '../../src/core/journey/legs.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { morningsOf } from '../../src/core/journey/morning.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { cardView } from '../../src/core/view/cardView.ts'
import { goodMorning } from '../../src/core/view/crewWords.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import { createEngine, type Listener } from '../../src/game/sound/engine.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import { installNullAudio, NullContext } from '../sound/nullAudio.ts'
import { HEARING } from './nightPlay.ts'
import { seedsOf } from './one-night.ts'
import { eveningOf, landed } from './pageNightFrom.ts'
import { keptIsle } from './tunnelDoors.ts'
import { player, type Way } from './waysPlayer.ts'
import { WHY } from './neverWhy.ts'
import { KNOWS, thereOn } from './thereTonight.ts'
import { lineName, nameOfEvent, WRITTEN, type List } from './writtenFor.ts'

const flag = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
/** He goes no farther than this, minutes of the night; the picture is looked at every so many ticks, and at each on which something happens. */
const MOST = 240, LOOKS = 6, SEES = 30

/** How often each thing came in a night, by its list and its name. */
export type Came = Record<string, number>
interface Row { /** What was there for him to do or to come to, and on how many legs (thereTonight.ts). */ readonly there: Came; readonly island: number; readonly builder: string; readonly way: string; readonly ended: string; readonly minutes: number; readonly zones: number; readonly came: Came }

/** One night from its first moment to the morning after it. */
export function played(built: Isle, way: Way, seed: number): Omit<Row, 'island' | 'builder' | 'way'> {
  installNullAudio()
  const run = eveningOf(built), { isle } = run
  const ctx = new NullContext(), engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, seed), moments = createOpeningSounds(), came: Came = {}
  const there: Came = {}, sees = (a: BreachAct): void => { for (const k of thereOn(a)) there[k] = (there[k] ?? 0) + 1 }
  const comes = (list: List, name: string): void => { const k = `${list} ${name}`; came[k] = (came[k] ?? 0) + 1 }
  /** What goes on for a while comes once, as it begins. */
  let going = new Set<string>()
  let act = landed(isle, true), plays = player(way), stood = { at: act.breach.player.at, since: 0 }, leg = 0, ticks = 0
  const done = (ended: string, over?: EndingAct): Omit<Row, 'island' | 'builder' | 'way'> => { if (over !== undefined) morning(run, act, over, comes); return { ended, minutes: Math.round(ticks / TICK_HZ / 6) / 10, zones: act.journey!.areas.length, came, there } }
  sees(act)
  for (; ticks < MOST * 60 * TICK_HZ; ticks++) {
    const next = advanceBreach(act, plays(act, leg - stood.since))
    if (!next.ok) throw new Error('the rules refused a step')
    leg++
    const t = ticks / TICK_HZ
    for (const e of next.events as readonly GameEvent[]) for (const name of nameOfEvent(e)) comes('event', name)
    if (next.state.act === 'ending') return done(next.state.card.out ?? next.state.card.ending, next.state)
    if (next.state.act !== 'breach') return done(next.state.act)
    act = next.state
    const { breach: b } = act
    if (next.events.length > 0 || ticks % LOOKS === 0) {
      ctx.currentTime = t
      const view = viewOf(act, IDLE_UI, next.events), now = new Set<string>(), goes = (list: List, name: string): void => { now.add(`${list} ${name}`); if (!going.has(`${list} ${name}`)) comes(list, name) }
      if (view.screen === 'firstPerson') {
        const v = view.view, listener: Listener = { ...v.camera.at, yaw: v.camera.yaw }, scene = sceneOf(act, view)
        for (const h of engine.update(scene, listener, t)) if (!h.key.endsWith(':stop') && h.gain >= HEARING.leastGain) comes('sound', h.key.split(':')[0]!)
        for (const cue of [...v.sounds, ...moments(view)] as readonly SoundCue[]) {
          if (cue.line !== undefined) comes('line', lineName(cue.line))
          const h = engine.cue(cue, scene, listener, t)
          if (h && h.gain >= HEARING.leastGain) comes('sound', cue.sound)
        }
        // By his own eyes' height: in a hall the rules have him on the ground over it.
        for (const e of v.entities) if (Math.abs(e.at.y - v.camera.at.y) < 5 && distance(e.at, v.camera.at) < SEES) goes('thing', e.asset)
      }
      for (const a of b.actors) if (a.mode !== 'dead' && distance(a.at, b.player.at) < SEES) { goes('act', `mode ${a.mode}`); if (a.penned !== undefined) goes('act', `penned ${a.penned}`); if (a.prowl !== undefined) goes('act', `does ${a.prowl.does}`) }
      for (const m of b.prowl ?? []) { goes('act', `knows ${m.knows}`); if (m.ends !== undefined) goes('act', `ends ${m.ends.how}`); if (m.gun?.plan !== undefined) goes('act', `plan ${m.gun.plan}`) }
      goes('act', `big ${b.headline.phase}`)
      for (const x of b.passed?.met ?? []) goes('scene', `passing ${x.what}`)
      for (const x of cameBy(act.level, b)) goes('scene', `field ${x}`)
      for (const d of b.dears ?? []) if (d.came !== undefined) goes('scene', `dear ${d.does}`)
      for (const h of b.homes ?? []) goes('scene', `home ${h.does}`)
      if (b.felt !== undefined) goes('scene', `felt ${b.felt.way}`)
      for (const s of act.level.land?.stands ?? []) if (s.kind === 'place' && distance(s.at, b.player.at) < SEES / 2) goes('scene', `place ${s.place}`)
      for (const s of act.level.road?.stubs ?? []) if (distance(s.at, b.player.at) < SEES) goes('scene', `shut ${s.by}`)
      const room = b.player.underground === null || b.rooms?.move !== undefined ? undefined : act.level.rooms?.find((r) => inTheRoom(r, b.player.at))
      if (room !== undefined) goes('hall', room.plan ?? room.hall ?? 'landing')
      if (b.tide !== undefined) {
        goes('tide', 'they are gone')
        if (b.tide.one !== undefined) { goes('tide', 'one stands before the gate'); if (b.tide.one.seen !== undefined) goes('tide', 'he sees it'); if (b.tide.one.goes !== undefined) goes('tide', 'it goes') }
        if (act.level.tide?.wire !== undefined) goes('tide', 'wire lies by the gate')
      }
      if (moonNow(b) !== null) goes('tide', 'the moon is out')
      going = now
    }
    if (distance(b.player.at, stood.at) > 9) stood = { at: b.player.at, since: leg }
    if (leg - stood.since > 7 * 60 * TICK_HZ || leg > 30 * 60 * TICK_HZ) return done('stuck')
    if (!legOver(act)) continue
    act = nextLeg(isle, act)
    sees(act)
    plays = player(way)
    leg = 0
    stood = { at: act.breach.player.at, since: 0 }
  }
  return done('too long')
}

/** The card, and the first morning after it, as the page has them (game/areas/isleDay.ts). */
function morning(r: IsleRun, act: BreachAct, over: EndingAct, comes: (list: List, name: string) => void): void {
  const { isle } = r, { card } = over, journey = closedLeg(act)!, view = cardView(over) as { readonly living?: string; readonly deaths?: readonly string[] }
  for (const f of card.fates) comes('morning', `card ${f.fate}`)
  if (view.living !== undefined) comes('morning', 'card says who lives')
  if ((view.deaths ?? []).length > 0) comes('morning', 'card says who died')
  const [first, ...others] = morningsOf(isle, journey, card)
  if (first === undefined) return
  enterIsle(r, { tick: r.tick, kind: 'morning', report: first.report, others, deeds: nightDeeds(isle, journey, card, isle.day), crew: cameHome(card, journey), ...(journey.litter ? { litter: journey.litter } : {}) })
  for (const d of r.isle.deeds ?? []) if (d.day === r.isle.day || d.day === isle.day) comes('morning', `deed ${d.what}`)
  for (const m of r.isle.crew?.lost ?? []) comes('morning', `lost ${m.how}`)
  for (const m of memorials(r.isle)) comes('morning', `memorial ${m.kind}`)
  for (const l of journey.litter ?? []) comes('morning', `litter ${l.what}`)
  for (const [name, is] of [['led', ledLastNight], ['dined', dinedLastNight], ['fed', fedLastNight], ['rode', rodeHome], ['train', trainLastNight]] as const) if (is(r.isle)) comes('morning', `told of ${name}`)
  if (r.isle.crew !== undefined && goodMorning(r.isle.crew, 0) !== null) comes('morning', 'greeted')
}

const BUILDERS = flag('builders', 'sensible,rich').split(','), WAYS = flag('ways', 'sneak,clever,shoot,turns').split(',') as Way[]
if (process.argv[1] === import.meta.filename) {
  const one = flag('one', ''), read = flag('read', '')
  if (one !== '') {
    const [seed, builder, way] = one.split(':') as [string, string, Way]
    console.log(JSON.stringify({ island: Number(seed), builder, way, ...played(await keptIsle(Number(seed), builder), way, Number(seed)) } satisfies Row))
  } else if (read !== '') say(readFileSync(read, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row))
  else {
    const todo = seedsOf(flag('islands', '1263-1265')).map((seed, i) => `${seed}:${BUILDERS[i % BUILDERS.length]}:${WAYS[i % WAYS.length]}`), rows: Row[] = [], keep = flag('keep', '')
    if (keep !== '') rmSync(keep, { force: true })
    await Promise.all(Array.from({ length: Number(flag('jobs', '6')) }, async () => {
      for (let task = todo.shift(); task !== undefined; task = todo.shift()) {
        const said = await new Promise<string>((ok) => execFile(process.execPath, [import.meta.filename, `--one=${task}`], { maxBuffer: 1 << 26 }, (e, out, err) => ok(e === null ? out.trim() : `${task}: ${err.slice(-600)}`)))
        if (keep !== '') appendFileSync(keep, `${said}\n`)
        if (!said.startsWith('{')) { console.error(said); continue }
        const row = JSON.parse(said) as Row
        rows.push(row)
        console.error(`island ${row.island} of ${row.builder}, ${row.way}: ${row.ended} after ${row.minutes} minutes and ${row.zones} zones`)
      }
    }))
    say(rows)
  }
}

/** The three lists. */
function say(rows: readonly Row[]): void {
  const n = rows.length
  if (n === 0) return console.log('no night')
  const all = (Object.keys(WRITTEN) as List[]).flatMap((list) => WRITTEN[list]().map((name) => ({ list, name, key: `${list} ${name}` }))), nights = (key: string): number => rows.filter((r) => (r.came[key] ?? 0) > 0).length, mean = (key: string): number => rows.reduce((s, r) => s + (r.came[key] ?? 0), 0) / n
  /** In how many nights it was there to be had: itself, or whatever it is a part of. */
  const there = (key: string): number => rows.filter((r) => [key, key.replace(/ \w+=.*$/, ''), key.replace(/^(scene \w+) .*$/, '$1')].some((k) => (r.there?.[k] ?? 0) > 0)).length
  const was = rows.some((r) => r.there !== undefined), absent = (key: string): boolean => was && KNOWS.test(key) && there(key) === 0
  const why = (key: string): string | undefined => (absent(key) ? undefined : WHY.find(([of]) => of.test(key))?.[1] ?? (there(key) > 0 ? 'it was there, and none of these players does it or came to it' : undefined))
  console.log(`${n} nights (${rows.filter((r) => r.ended === 'town').length} to the morning), ${all.length} things written`)
  const never = all.filter((x) => nights(x.key) === 0), gone = never.filter((x) => absent(x.key)), unsaid = never.filter((x) => !absent(x.key) && why(x.key) === undefined)
  console.log(`\nNEVER: ${never.length}`)
  // Of a kind of which there are many a few nights have not each one; of which not one was there, that has gone altogether.
  console.log(`  AND IT WAS THERE ON NO LEG OF ANY NIGHT: ${gone.length}${gone.length === 0 ? '' : `: ${gone.map((x) => x.key).join(', ')}`}`)
  console.log(`  AND NOBODY HAS SAID WHY: ${unsaid.length}${unsaid.length === 0 ? '' : `: ${unsaid.map((x) => x.key).join(', ')}`}`)
  const by = new Map<string, string[]>()
  for (const x of never) { const w = why(x.key); if (w !== undefined) by.set(w, [...(by.get(w) ?? []), x.key]) }
  for (const [w, of] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${w}: ${of.join(', ')}`)
  const seldom = all.filter((x) => { const k = nights(x.key); return k > 0 && k < n / 10 })
  console.log(`\nIN FEWER THAN ONE NIGHT OF TEN: ${seldom.length}${n < 11 ? ' (of fewer than eleven nights nothing can be said)' : ''}`)
  for (const x of seldom) console.log(`  ${x.key}: ${nights(x.key)} of ${n}${why(x.key) === undefined ? '' : `; ${why(x.key)}`}`)
  const often = all.filter((x) => mean(x.key) > 10).sort((a, b) => mean(b.key) - mean(a.key))
  console.log(`\nMORE THAN TEN TIMES A NIGHT: ${often.length}`)
  console.log(`  ${often.map((x) => `${x.key} ${Math.round(mean(x.key))}`).join(', ')}`)
  // And what came and stands on no list: the lists are made wrong.
  const known = new Set(all.map((x) => x.key)), strange = [...new Set(rows.flatMap((r) => Object.keys(r.came)))].filter((k) => !known.has(k)).sort()
  console.log(`\nCAME, AND STANDS ON NO LIST: ${strange.length}${strange.length === 0 ? '' : `: ${strange.join(', ')}`}`)
  if (process.argv.includes('--all')) { console.log('\nALL'); for (const x of all) console.log(`  ${x.key}: ${nights(x.key)} of ${n}, ${mean(x.key).toFixed(1)} a night`) }
}
