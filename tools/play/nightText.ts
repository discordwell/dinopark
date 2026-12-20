/**
 * The night's ops as plain text an agent reads in a few seconds: `lookText` (what is in sight, heard and on the screen),
 * `mapText` (the held map's face, as the view draws it), and `truthOf` (the whole state, for an analyst).
 */
import type { BreachAct } from '../../src/contract/game.ts'
import type { MapGround, MapView } from '../../src/contract/view.ts'
import { SITE, TICK_HZ } from '../../src/core/data/scale.ts'
import { helpLine } from '../../src/core/view/help.ts'
import { IDLE_UI } from '../../src/core/view/screen.ts'
import type { Held, LookData } from './nightPlay.ts'
import { bearingOf, type Bearing } from './perceive.ts'

const clockOf = (ticks: number): string => {
  const s = ticks / TICK_HZ
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
}
const where = (b: Bearing): string => `${b.clock} o'clock, ${Math.round(b.metres)} m`

/** The keys held, in words. */
export function heldWords(h: Held): string {
  const parts: string[] = []
  if (h.moveX !== 0 || h.moveZ !== 0) {
    const deg = (Math.atan2(h.moveX, h.moveZ) * 180) / Math.PI
    const hour = Math.round((((deg % 360) + 360) % 360) / 30) % 12
    parts.push(`${h.sprint ? 'running' : h.crouch ? 'sneaking' : 'walking'} toward ${hour === 0 ? 12 : hour} o'clock`)
  } else parts.push(h.crouch ? 'crouched still' : 'standing still')
  if (h.use) parts.push('holding E')
  if (h.map) parts.push('map raised')
  return parts.join(', ')
}

export function lookText(d: LookData, reactionMs: number): string {
  const lines: string[] = []
  if (d.state.act !== 'breach' || d.view === null || d.seen === null) {
    lines.push(`Night clock ${clockOf(d.tick)} from the door. The night is over${d.state.act === 'ending' ? `: ${d.state.card.ending}` : ''}. op=end gives the summary.`)
    return lines.join('\n') + '\n'
  }
  const { view, seen, state } = d
  const hud = view.hud
  lines.push(`Night clock ${clockOf(d.tick)} from the door (${(d.sinceTicks / TICK_HZ).toFixed(1)} s since your last look). Your acts take effect ${reactionMs} ms after this look.`)
  lines.push(`You: ${heldWords(d.held)}.${d.pending.length ? ` Not yet done: ${d.pending.length} act(s), the next in ${((d.pending[0]!.inTicks) / TICK_HZ).toFixed(2)} s.` : ''}`)
  const gun = view.way?.gun ?? 'rifle'
  const hands = hud.crosshair ? `${gun}, ${hud.rounds} of ${hud.roundsMax} rounds` : hud.roundsMax > 0 ? `${gun}, ${hud.rounds} rounds` : 'no gun'
  const map = hud.map === null ? 'no map yet' : hud.map.raisedSeconds > 0 ? `map raised (${hud.map.raisedSeconds.toFixed(1)} s)` : `map in hand, down${d.held.map ? ' though M is held (let go of it to raise it again)' : ''}`
  lines.push(`Hands: ${hands}; ${map}.${hud.hold !== null ? ` Holding: ${Math.round(hud.hold * 100)}% done.` : ''}`)
  lines.push(view.hurt ? `You are hurt (${view.hurt.seconds.toFixed(1)} s ago). Another hit will bring a man in or end you.` : 'You are well.')
  if (hud.detail.length) lines.push(`Detail: ${hud.detail.map((m) => `${m.name} ${m.state === 'withYou' ? 'with you' : m.state}`).join(', ')}.`)
  if (hud.jobs) lines.push(`Shelter door: ${hud.jobs.jobs.filter((j) => j.done).length} of ${hud.jobs.sockets} sockets filled (${hud.jobs.jobs.length} jobs marked).`)
  if (view.opening) lines.push(`The opening: ${view.opening.beat}${view.opening.mapRaised ? ', the map held up' : ''}.`)
  if (view.boarding) lines.push(`Boarding the helicopter: ${view.boarding.seconds.toFixed(1)} of ${view.boarding.of} s.`)
  const way = view.way
  if (way) {
    lines.push(`Gun: ${way.gun}${way.lowered ? ', lowered while the map is up (it does not fire, and you cannot run)' : ''}${way.holstered ? `; holstered: ${way.holstered.gun}, ${way.holstered.rounds} rounds` : ''}.`)
    if (way.scene) lines.push(`The checkpoint: ${way.scene.seconds.toFixed(1)} of ${way.scene.of} s; the hands take the pistol at ${way.scene.pistolAt} s and the map at ${way.scene.mapAt} s.`)
  }

  const words: string[] = []
  if (hud.caption) words.push(`"${hud.caption}"`)
  if (hud.prompt) words.push(`prompt "${hud.prompt.text}" (${hud.prompt.key === 'interact' ? 'hold E' : hud.prompt.key === 'press' ? 'press E' : hud.prompt.key === 'choose' ? `choose: ${hud.prompt.options.join(' or ')}` : 'any key'})${hud.prompt.rack ? `, rack holds ${hud.prompt.rack.holds}, rifle takes ${hud.prompt.rack.takes}` : ''}`)
  const help = helpLine(state, IDLE_UI, 'keys')
  if (help) words.push(`"${help}"`)
  const eye = { x: view.camera.at.x, z: view.camera.at.z }
  for (const k of view.keycaps ?? []) {
    const on = k.at === null ? 'in the frame' : `on something at ${where(bearingOf(eye, view.camera.yaw, k.at))}`
    words.push(`key ${k.keys.join('+')}${k.hold ? ' (hold)' : ''} ${on}`)
  }
  for (const t of hud.strikeTells ?? []) {
    const b = bearingOf(eye, view.camera.yaw, t.at)
    words.push(`a mark at the ${b.degrees < 0 ? 'left' : 'right'} edge of the screen: something may strike in ${t.inSeconds.toFixed(1)} s`)
  }
  if (hud.headlineNear) words.push('the big one has called and is coming')
  if (way?.prompt) words.push('the folded map and its key M, small in a corner')
  if (way?.lockdown) words.push(`the lockdown at the ${way.lockdown.at}${way.lockdown.line ? `: "${way.lockdown.line}"` : ''}`)
  if (way?.answer) words.push(`the radio: "${way.answer.line}"`)
  lines.push(words.length ? `On screen: ${words.join('; ')}.` : 'On screen: nothing written.')

  // The tool's choice (2026-12-20), to keep a look short: every animal and person, the ten nearest built things, the six
  // nearest lamps, the last twelve sounds.
  lines.push(seen.animals.length ? 'Animals in sight:' : 'Animals in sight: none.')
  for (const a of seen.animals) lines.push(`  ${a.what}, ${where(a.bearing)}, ${a.doing}${a.how === 'eyes' ? '' : `, facing ${a.facing === 'you' ? 'you' : a.facing === 'away' ? 'away' : 'across'}`}`)
  if (seen.people.length) lines.push('People in sight:', ...seen.people.map((p) => `  ${p.what}, ${where(p.bearing)}${p.state ? `, ${p.state}` : ''}`))
  lines.push(seen.built.length ? 'Built things in sight:' : 'Built things in sight: none.')
  for (const t of seen.built.slice(0, 10)) lines.push(`  ${t.what}${t.state ? ` (${t.state})` : ''}, ${where(t.bearing)}`)
  const lamps = seen.lamps.slice(0, 6).map((l) => `${where(l)}${l.way ? ' (bright)' : ''}`)
  if (lamps.length) lines.push(`Lit lamps in sight (${seen.lamps.length}): ${lamps.join('; ')}.`)
  const jobs = seen.jobLights.map((j) => `${j.state === 'next' ? 'pulsing' : j.state === 'todo' ? 'low' : j.state === 'done' ? 'amber' : j.state === 'way' ? 'over the shelter door' : 'off'} at ${where(j)}`)
  if (jobs.length) lines.push(`Lights over jobs: ${jobs.join('; ')}.`)

  const ago = (t: number): string => `${((d.tick - t) / TICK_HZ).toFixed(1)} s ago`
  // The same sound from the same side in the same tick (a man's boots, a pack's feet) is one line with its count.
  const heard: { line: string; n: number }[] = []
  for (const h of d.heard) {
    const line = `${ago(h.tick)}: ${soundWords(h.sound)}, ${h.side}, ${h.near ? 'near' : 'far'}`
    const last = heard.at(-1)
    if (last?.line === line) last.n++
    else heard.push({ line, n: 1 })
  }
  lines.push(heard.length ? 'Heard since your last look:' : 'Heard since your last look: nothing.')
  for (const h of heard.slice(-12)) lines.push(`  ${h.line}${h.n > 1 ? ` (x${h.n})` : ''}`)
  if (heard.length > 12) lines.push(`  (and ${heard.length - 12} earlier)`)
  const shown = d.shown.filter((s) => s.text !== hud.caption)
  if (shown.length) lines.push(`Shown since your last look: ${shown.map((s) => `"${s.text}" ${ago(s.tick)}`).join('; ')}.`)
  return lines.join('\n') + '\n'
}

/** Sounds in plain words; one not listed is said by its cue name. */
const SOUND_WORDS: Readonly<Record<string, string>> = {
  'animal.hiss': 'a hiss', 'pack.chitter': 'chittering', 'animal.roar': 'a roar', 'animal.call': 'a call', 'big.call': 'a huge call',
  'animal.step': 'heavy footfalls', 'animal.feed': 'feeding', 'animal.near': 'something close', 'animal.charge': 'a charge',
  'animal.hurt': 'an animal hurt', 'animal.die': 'an animal dying', 'animal.flinch': 'a round landing in an animal', 'animal.settle': 'an animal settling',
  'animal.turn': 'an animal turning', 'animal.fall': 'a heavy fall', 'animal.rise': 'something heavy getting up', 'pack.follow': 'a low chuckle',
  'pack.rise': 'a pack rising', 'pack.flee': 'something running off', 'pack.cry': 'a cry over a body', 'pack.wound': 'a wounded cry and yelps',
  'rifle.shot': 'your rifle', 'rifle.dry': 'a dry click', 'rifle.reload': 'the rifle loaded', 'job.horn': 'a horn', 'job.done': 'a bolt going home',
  'relay.breaker': 'a breaker thrown', 'relay.already': 'a lever already down', 'door.open': 'a heavy door opening', 'door.barred': 'a barred door',
  'station.save': 'a station door', 'station.dead': 'a dead click', 'rack.empty': 'an empty rack', 'rack.take': 'rounds taken from a rack',
  'night.siren': 'a siren', 'member.shout': 'a man shouting', 'member.step': 'boots', 'member.die': 'a man dying', 'member.hit': 'a man hit',
  'member.rifle': "a man's rifle", 'member.boot': 'boots running', 'player.die': 'your death', 'player.wake': 'waking', 'player.hurt': 'you are hit',
  'player.mend.station': 'your wound dressed', 'player.mend.quiet': 'your breath steadying', 'step.bump': 'you bump into something',
  'step.bump.water': 'you wade into water', 'sting.strike': 'a sting', 'sting.ending': 'the ending', 'radio.rollCall': 'the radio roll call',
  'radio.chatter': 'radio chatter', 'contain.failed': 'the contain failed',
}
export const soundWords = (sound: string): string => SOUND_WORDS[sound] ?? sound.replace('.', ' ')

const GROUND: Readonly<Record<MapGround, string>> = { meadow: '.', walk: '=', road: '-', forest: '^', water: '~', pen: ',', building: '#' }
const MARK: Readonly<Record<string, string>> = { relay: 'R', relayOn: 'r', station: 'S', member: 'm', strongpoint: 'H', player: '@', pack: 'k', territory: 't', tunnel: 'T' }
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']

/**
 * The map's face as the view draws it, when it is raised; a line saying why not, when it is not. The tool's choice
 * (2026-12-20): only a raised map is read, as only a raised map is seen, so reading it costs the game time it costs a person.
 */
export function mapText(act: BreachAct, map: MapView | null): string {
  if (map === null) return 'You have no map yet.\n'
  if (map.raisedSeconds <= 0) return 'The map is down. Raise it first (op=act&do=raise), then op=map.\n'
  const rows = Array.from({ length: SITE.height }, (_, y) => Array.from({ length: SITE.width }, (_, x) => GROUND[map.ground[y * SITE.width + x] ?? 'meadow']))
  for (const p of map.pens) for (let y = p.y; y < p.y + p.side; y++) for (let x = p.x; x < p.x + p.side; x++) if (rows[y]?.[x] !== undefined) rows[y]![x] = p.loose ? 'L' : 'P'
  const put = (x: number, y: number, c: string): void => {
    const [cx, cy] = [Math.floor(x), Math.floor(y)]
    if (rows[cy]?.[cx] !== undefined) rows[cy]![cx] = c
  }
  for (const n of map.notes) put(n.x, n.y, 'x')
  for (const m of map.markers) put(m.x, m.y, MARK[m.kind] ?? '?')
  const lines = [`The map, raised ${map.raisedSeconds.toFixed(1)} s. North is up; one character a site cell (${act.level.cellWorldMetres} m).`]
  lines.push('   ' + Array.from({ length: SITE.width }, (_, x) => String(x % 10)).join(''))
  rows.forEach((r, y) => lines.push(`${String(y).padStart(2)} ${r.join('')}`))
  lines.push("Key: . meadow  = walk  - road  ^ forest  ~ water  , pen ground  # building  P pen  L pen broken open  x a note in blue ink")
  lines.push('     R relay off  r relay on  S station  H shelter  m man  @ you  k pack  t territory  T tunnel')
  const turn = ((-map.facing / (Math.PI / 4)) % 8 + 8) % 8
  lines.push(`The arrow for you faces ${COMPASS[Math.round(turn) % 8]}.`)
  if (map.circle) lines.push(`A circle closes on where you are: centre (${map.circle.x.toFixed(1)}, ${map.circle.y.toFixed(1)}), radius ${map.circle.radius.toFixed(1)} cells.`)
  const labelled = map.markers.filter((m) => m.label).map((m) => `${MARK[m.kind] ?? m.kind} (${m.x.toFixed(1)}, ${m.y.toFixed(1)}) ${m.label}${m.board ? ` #${m.board}` : ''}${m.progress ? ` ${Math.round(m.progress * 100)}%` : ''}`)
  if (labelled.length) lines.push(`Marks: ${labelled.join('; ')}.`)
  if (map.notes.length) lines.push(`Blue ink: ${map.notes.map((n) => `${n.kind} at (${n.x.toFixed(1)}, ${n.y.toFixed(1)})`).join('; ')}.`)
  if (map.route.length) lines.push(`The man's route in blue: ${map.route.map((r) => `${r.kind} (${r.x.toFixed(1)}, ${r.y.toFixed(1)})${r.done ? ' done' : ''}`).join(' then ')}.`)
  if (map.wake) lines.push(`Ticked: you would wake at the station at (${map.wake.x.toFixed(1)}, ${map.wake.y.toFixed(1)}).`)
  if (map.refuge) lines.push(`Lit: the nearest lit station at (${map.refuge.x.toFixed(1)}, ${map.refuge.y.toFixed(1)}).`)
  if (map.way) {
    const w = map.way
    const toward = COMPASS[Math.round(((-w.fan.yaw / (Math.PI / 4)) % 8 + 8) % 8) % 8]
    lines.push(`A fan from (${w.fan.x.toFixed(1)}, ${w.fan.y.toFixed(1)}) toward the ${toward}, ${Math.round((w.fan.halfAngle * 360) / Math.PI)} degrees wide.`)
    if (w.rings.length) lines.push(`Pencil rings: ${w.rings.map((r) => `${r.kind} at (${r.x.toFixed(1)}, ${r.y.toFixed(1)})${r.crossed ? ' crossed through' : ''}`).join('; ')}.`)
    if (w.points) lines.push(`Weapon stations: ${w.points.map((p) => `(${p.x.toFixed(1)}, ${p.y.toFixed(1)})${p.emptied ? ' emptied' : ''}`).join('; ') || 'none'}.`)
    if (w.lesson) lines.push("The margin's lesson shows on this raise.")
  }
  if (map.shelter) lines.push(`The shelter at (${map.shelter.x.toFixed(1)}, ${map.shelter.y.toFixed(1)}), ${map.shelter.jobs.jobs.filter((j) => j.done).length} of ${map.shelter.jobs.sockets} sockets filled; jobs: ${map.shelter.jobs.jobs.map((j) => `${j.shape}${j.done ? ' done' : ''}`).join(', ')}.`)
  return lines.join('\n') + '\n'
}

/** The whole truth, for an analyst: the breach's state without its save snapshot, the level's places, and the harness's own. */
export function truthOf(act: BreachAct, tick: number, held: Held): unknown {
  const { save: _save, ...breach } = act.breach
  const level = act.level
  return {
    tick,
    held,
    breach,
    level: {
      strongpoint: level.strongpoint,
      stations: level.stations,
      relays: level.relays.map((r) => ({ id: r.id, kind: r.kind, cell: r.cell, box: r.box })),
      packs: level.packs,
      headline: level.headline,
      animals: level.animals,
    },
  }
}
