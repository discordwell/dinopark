/**
 * The night's ops as plain text an agent reads in a few seconds: `lookText` (what is in sight, heard and on the screen),
 * `mapText` (the held map's face, as the view draws it), and `truthOf` (the whole state, for an analyst).
 */
import type { BreachAct } from '../../src/contract/game.ts'
import type { MapGround, MapView } from '../../src/contract/view.ts'
import { NATIVE_LOOK } from '../../src/core/data/bot.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { SITE, TICK_HZ } from '../../src/core/data/scale.ts'
import * as exact from '../../src/core/geom/exactMath.ts'
import { helpLine } from '../../src/core/view/help.ts'
import { IDLE_UI } from '../../src/core/view/screen.ts'
import { hurtToldOf, strikeMarks, tellBearings } from '../../src/core/view/screenMarks.ts'
import type { Held, LookData } from './nightPlay.ts'
import { bearingOf, FRAME_ASPECT, type Bearing, type InTheWay } from './perceive.ts'

const clockOf = (ticks: number): string => {
  const s = ticks / TICK_HZ
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
}
const where = (b: Bearing): string => `${b.clock} o'clock, ${Math.round(b.metres)} m`
/** Where a thing in the frame stands, to aim by: the clock hour, whole degrees right or left of the sight, and metres. */
const aim = (b: Bearing): string => {
  const deg = Math.round(Math.abs(b.degrees))
  return `${b.clock} o'clock, ${deg === 0 ? 'dead ahead' : `${deg} deg ${b.degrees > 0 ? 'right' : 'left'}`}, ${Math.round(b.metres)} m`
}

/** The opening scene's beats (OpeningView.beat) in words. */
const OPENING_WORDS: Readonly<Record<string, string>> = {
  dome: 'inside the dome',
  tunnel: 'in the tunnel',
  door: 'at the tunnel door',
  outside: 'outside the door, the view turning',
  map: 'the map and the rifle coming into your hands',
  inHand: 'the map just in your hands',
}

/** Where on the frame's border a strike's claw stands (strikeMarks' x and y, 0 to 1 from the top left). */
function borderWords(x: number, y: number): string {
  const across = x < 1 / 3 ? 'left of the middle' : x > 2 / 3 ? 'right of the middle' : 'in the middle'
  const down = y < 1 / 3 ? 'high' : y > 2 / 3 ? 'low' : 'halfway down'
  if (y >= 0.999) return `bottom edge, ${across}`
  if (y <= 0.001) return `top edge, ${across}`
  return `${x < 0.5 ? 'left' : 'right'} edge, ${down}`
}

/** The edge a red wash glows on, from its bearing (degrees clockwise from ahead): ahead the top, behind the bottom. */
const WASH_EDGES = ['top edge', 'top right corner', 'right edge', 'bottom right corner', 'bottom edge', 'bottom left corner', 'left edge', 'top left corner']
const washWords = (bearing: number): string => WASH_EDGES[Math.round((((bearing % 360) + 360) % 360) / 45) % 8]!

/**
 * How fast you went since the last look, as the world going by shows it: the ground covered against PLAYER's paces. The
 * tool's choice (2026-12-20): under a third of a metre a second is standing; the paces meet halfway between their speeds.
 */
function paceWords(metres: number, seconds: number): string {
  const speed = metres / seconds
  if (speed < 0.3) return 'you barely moved'
  if (speed < (PLAYER.crouch + PLAYER.walk) / 2) return 'a sneaking pace'
  if (speed < (PLAYER.walk + PLAYER.sprint) / 2) return 'a walking pace'
  return 'a running pace'
}

/** The keys held, in words: what you hold down, not what the body manages (a spent run is held at a walking pace). */
export function heldWords(h: Held): string {
  const parts: string[] = []
  if (h.moveX !== 0 || h.moveZ !== 0) {
    const deg = (exact.atan2(h.moveX, h.moveZ) * 180) / Math.PI
    const hour = Math.round((((deg % 360) + 360) % 360) / 30) % 12
    parts.push(`${h.sprint ? 'run' : h.crouch ? 'sneak' : 'walk'} toward ${hour === 0 ? 12 : hour} o'clock`)
  } else if (h.crouch) parts.push('crouch')
  if (h.use) parts.push('E')
  if (h.map) parts.push('M')
  return parts.length ? `${parts.join(', ')} held` : 'nothing held'
}

export function lookText(d: LookData, reactionTicks: number): string {
  const lines: string[] = []
  if (d.state.act !== 'breach' || d.view === null || d.seen === null) {
    lines.push(`Night clock ${clockOf(d.tick)} from the door. The night is over${d.state.act === 'ending' ? `: ${d.state.card.ending}` : ''}. op=end gives the summary.`)
    return lines.join('\n') + '\n'
  }
  const { view, seen, state } = d
  const hud = view.hud
  lines.push(`Night clock ${clockOf(d.tick)} from the door (${(d.sinceTicks / TICK_HZ).toFixed(1)} s since your last look). Your acts take effect ${reactionTicks} ticks (${Math.round((reactionTicks * 1000) / TICK_HZ)} ms) after this look.`)
  const moved = d.moved && d.moved.seconds > 0 ? ` You moved ${d.moved.metres.toFixed(1)} m in the last ${d.moved.seconds.toFixed(1)} s: ${paceWords(d.moved.metres, d.moved.seconds)}.` : ''
  lines.push(`Keys: ${heldWords(d.held)}.${moved}${d.pending.length ? ` Not yet done: ${d.pending.length} act(s), the next in ${((d.pending[0]!.inTicks) / TICK_HZ).toFixed(2)} s.` : ''}`)
  const gun = view.way?.gun ?? 'rifle'
  const hands = hud.crosshair ? `${gun}, ${hud.rounds} of ${hud.roundsMax} rounds` : hud.roundsMax > 0 ? `${gun}, ${hud.rounds} rounds` : 'no gun'
  const map = hud.map === null ? 'no map yet' : hud.map.raisedSeconds > 0 ? `map raised (${hud.map.raisedSeconds.toFixed(1)} s)` : `map in hand, down${d.held.map ? ' though M is held (let go of it to raise it again)' : ''}`
  lines.push(`Hands: ${hands}; ${map}.${hud.hold !== null ? ` Holding: ${Math.round(hud.hold * 100)}% done.` : ''}`)
  lines.push(view.hurt ? 'You are hurt: blood rims the frame. Another hit brings a man in to take it, or ends you.' : 'You are well.')
  if (hud.detail.length) lines.push(`Detail: ${hud.detail.map((m) => `${m.name} ${m.state === 'withYou' ? 'with you' : m.state}`).join(', ')}.`)
  if (hud.jobs) lines.push(`Shelter door: ${hud.jobs.jobs.filter((j) => j.done).length} of ${hud.jobs.sockets} sockets filled (${hud.jobs.jobs.length} jobs marked).`)
  if (view.opening) lines.push(`The opening scene: ${OPENING_WORDS[view.opening.beat] ?? view.opening.beat}${view.opening.mapRaised ? ', the map held up to your eye' : ''}.`)
  if (view.boarding) lines.push(`Boarding the helicopter: ${view.boarding.seconds.toFixed(1)} of ${view.boarding.of} s.`)
  const way = view.way
  if (way) {
    lines.push(`Gun: ${way.gun}${way.lowered ? ', lowered while the map is up (it does not fire, and you cannot run)' : ''}${way.holstered ? `; holstered: ${way.holstered.gun}, ${way.holstered.rounds} rounds` : ''}.`)
    if (way.scene) lines.push(`The checkpoint: ${way.scene.seconds.toFixed(1)} of ${way.scene.of} s; the hands take the pistol at ${way.scene.pistolAt} s and the map at ${way.scene.mapAt} s.`)
  }

  // The page draws no caption (src/game/fp/hud.ts); its lines are the wake (in `shown`) and the first hurt's.
  const words: string[] = []
  const told = hurtToldOf(view)
  if (told) words.push(`"${told}"`)
  if (hud.prompt) words.push(`prompt "${hud.prompt.text}" (${hud.prompt.key === 'interact' ? 'hold E' : hud.prompt.key === 'press' ? 'press E' : hud.prompt.key === 'choose' ? `choose: ${hud.prompt.options.join(' or ')}` : 'any key'})${hud.prompt.rack ? `, rack holds ${hud.prompt.rack.holds}, rifle takes ${hud.prompt.rack.takes}` : ''}`)
  const help = helpLine(state, IDLE_UI, 'keys')
  if (help) words.push(`"${help}"`)
  const eye = { x: view.camera.at.x, z: view.camera.at.z }
  for (const k of view.keycaps ?? []) {
    const on = k.at === null ? 'in the frame' : `on something at ${where(bearingOf(eye, view.camera.yaw, k.at))}`
    words.push(`key ${k.keys.join('+')}${k.hold ? ' (hold)' : ''} ${on}`)
  }
  // The page's own marks at the frame's edge, read from the view as the page reads it (src/core/view/screenMarks.ts).
  const claws = strikeMarks(view, FRAME_ASPECT, 0)
  for (const c of claws) words.push(`a red claw mark on the ${borderWords(c.x, c.y)}, ${c.slashes} of 3 slashes, blinking`)
  if (claws.length === 0) {
    // Two animals coming from one side are two washes on one edge, a deeper red there.
    const glows = new Map<string, number>()
    for (const b of tellBearings(view, FRAME_ASPECT)) glows.set(washWords(b), (glows.get(washWords(b)) ?? 0) + 1)
    for (const [edge, n] of glows) words.push(`a red glow at the ${edge}${n > 1 ? `, ${n} deep` : ''}`)
  }
  if (way?.prompt) words.push('the folded map and its key M, small in a corner')
  if (way?.lockdown) words.push(`the lockdown at the ${way.lockdown.at}${way.lockdown.line ? `: "${way.lockdown.line}"` : ''}`)
  if (way?.answer) words.push(`the radio: "${way.answer.line}"`)
  lines.push(words.length ? `On screen: ${words.join('; ')}.` : 'On screen: nothing written.')

  // The tool's choice (2026-12-20), to keep a look short: every animal and person, the ten nearest built things, the six
  // nearest lamps, the last twelve sounds.
  lines.push(seen.animals.length ? 'Animals in sight:' : 'Animals in sight: none.')
  for (const a of seen.animals) lines.push(`  ${a.what}, ${aim(a.bearing)}, ${a.doing}${a.how === 'eyes' ? '' : `, facing ${a.facing === 'you' ? 'you' : a.facing === 'away' ? 'away' : 'across'}`}`)
  if (seen.people.length) lines.push('People in sight:', ...seen.people.map((p) => `  ${p.what}, ${aim(p.bearing)}${p.state ? `, ${p.state}` : ''}`))
  lines.push(seen.built.length ? 'Built things in sight:' : 'Built things in sight: none.')
  for (const t of seen.built.slice(0, 10)) lines.push(`  ${t.what}${t.state ? ` (${t.state})` : ''}${t.door ? `, its door on the ${t.door.compass} side, ${t.door.fromYou}` : ''}, ${aim(t.bearing)}`)
  // What stops a walk, within reach in the frame (perceive.ts wayAhead): its nearest point and the frame's span of it.
  const span = (w: InTheWay): string => {
    const side = (deg: number): string => (Math.round(deg) === 0 ? 'ahead' : `${Math.abs(Math.round(deg))} deg ${deg > 0 ? 'right' : 'left'}`)
    return Math.round(w.from) === Math.round(w.to) ? '' : `, from ${side(w.from)} to ${side(w.to)}`
  }
  lines.push(seen.way.length ? `In your way within ${NATIVE_LOOK.wayMetres} m:` : `In your way within ${NATIVE_LOOK.wayMetres} m: nothing.`)
  for (const w of seen.way) lines.push(`  ${w.what}, ${aim(w.bearing)}${span(w)}`)
  const lamps = seen.lamps.slice(0, 6).map((l) => `${where(l)}${l.way ? ' (bright)' : ''}`)
  if (lamps.length) lines.push(`Lit lamps in sight (${seen.lamps.length}): ${lamps.join('; ')}.`)
  const jobs = seen.jobLights.map((j) => `${j.state === 'next' ? 'pulsing' : j.state === 'todo' ? 'low' : j.state === 'done' ? 'amber' : j.state === 'way' ? 'over the shelter door' : 'off'} at ${where(j)}`)
  if (jobs.length) lines.push(`Lights over jobs: ${jobs.join('; ')}.`)

  const secondsAgo = (t: number): string => ((d.tick - t) / TICK_HZ).toFixed(1)
  const ago = (t: number): string => `${secondsAgo(t)} s ago`
  // The same sound from the same side and distance, heard again and again (your own wading, an animal's footfalls), is
  // one line with its count and its span, in the order last heard.
  const byWhat = new Map<string, { what: string; from: number; to: number; n: number }>()
  for (const h of d.heard) {
    const what = `${soundWords(h.sound)}, ${h.side}, ${h.near ? 'near' : 'far'}`
    const seen = byWhat.get(what)
    if (seen) {
      seen.n++
      seen.to = h.tick
    } else byWhat.set(what, { what, from: h.tick, to: h.tick, n: 1 })
  }
  const heard = [...byWhat.values()].sort((a, b) => a.to - b.to)
  lines.push(heard.length ? 'Heard since your last look:' : 'Heard since your last look: nothing.')
  for (const h of heard.slice(-12)) {
    const when = h.from === h.to ? ago(h.from) : `${secondsAgo(h.from)} to ${ago(h.to)}`
    lines.push(`  ${when}: ${h.what}${h.n > 1 ? ` (x${h.n})` : ''}`)
  }
  if (heard.length > 12) lines.push(`  (and ${heard.length - 12} earlier)`)
  const shown = d.shown.filter((s) => s.text !== told)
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
  'step.bump.water': 'a splash: the water stops you at its edge', 'sting.strike': 'a sting', 'sting.ending': 'the ending', 'radio.rollCall': 'the radio roll call',
  'radio.chatter': 'radio chatter', 'contain.failed': 'the contain failed',
}
export const soundWords = (sound: string): string => SOUND_WORDS[sound] ?? sound.replace('.', ' ')

const GROUND: Readonly<Record<MapGround, string>> = { meadow: '.', walk: '=', road: '-', forest: '^', water: '~', pen: ',', building: '#' }
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']

/**
 * The map's face as the page inks it (src/game/fp/mapFace.ts), when it is raised; a line saying why not, when it is not.
 * Today's night: the park's picture (ground, pens, buildings), each job in the shape of its socket and crossed once done,
 * the stations, the shelter, the lead's mark, you and the way you face, the nearest lit station's lamp when you are hurt,
 * and the circle that closes on you. The page inks nothing else: no men, packs, territories, notes, route or wake. The
 * map's night: the park as built and the pencil (the fan, the rings, the weapon stations). The tool's choice (2026-12-20):
 * only a raised map is read, as only a raised map is seen, so reading it costs the game time it costs a person.
 */
export function mapText(act: BreachAct, map: MapView | null): string {
  if (map === null) return 'You have no map yet.\n'
  if (map.raisedSeconds <= 0) return 'The map is down. Raise it first (op=act&do=raise), then op=map.\n'
  const rows = Array.from({ length: SITE.height }, (_, y) => Array.from({ length: SITE.width }, (_, x) => GROUND[map.ground[y * SITE.width + x] ?? 'meadow']))
  for (const p of map.pens) for (let y = p.y; y < p.y + p.side; y++) for (let x = p.x; x < p.x + p.side; x++) if (rows[y]?.[x] !== undefined) rows[y]![x] = 'P'
  const put = (x: number, y: number, c: string): void => {
    const [cx, cy] = [Math.floor(x), Math.floor(y)]
    if (rows[cy]?.[cx] !== undefined) rows[cy]![cx] = c
  }
  const at = (x: number, y: number): string => `(${x.toFixed(1)}, ${y.toFixed(1)})`
  const metres = act.level.cellWorldMetres
  const jobs = map.markers.filter((m) => m.board !== undefined)
  const stations = map.markers.filter((m) => m.kind === 'station')
  const me = map.way ? undefined : map.markers.find((m) => m.kind === 'player')
  const leads = map.way ? [] : (map.leads ?? [])
  const lead = leads.find((l) => l.why !== 'other') ?? leads[0]
  for (const m of stations) put(m.x, m.y, 'S')
  if (map.shelter) put(map.shelter.x, map.shelter.y, 'H')
  for (const m of jobs) put(m.x, m.y, m.kind === 'relayOn' ? 'r' : 'R')
  if (lead) put(lead.at.x / metres, lead.at.z / metres, 'V')
  if (me) put(me.x, me.y, '@')
  const lines = [`The map, raised ${map.raisedSeconds.toFixed(1)} s. North is up; one character a site cell (${metres} m).`]
  lines.push('   ' + Array.from({ length: SITE.width }, (_, x) => String(x % 10)).join(''))
  rows.forEach((r, y) => lines.push(`${String(y).padStart(2)} ${r.join('')}`))
  lines.push('Key: . meadow  = walk  - road  ^ forest  ~ water (all of it stops you: nobody wades in)  , pen ground  # building  P pen')
  if (!map.way) lines.push('     R a job to do  r a job done  S station  H shelter  V the lead  @ you (a mark hides what lies under it)')
  if (me) lines.push(`You at ${at(me.x, me.y)}, the arrow facing ${COMPASS[Math.round(((-map.facing / (Math.PI / 4)) % 8 + 8) % 8) % 8]}.`)
  if (jobs.length) lines.push(`Jobs, each in its socket's shape: ${jobs.map((m) => `${m.kind === 'relayOn' ? 'done' : 'to do'} at ${at(m.x, m.y)} (${m.shape ?? 'lever'})`).join('; ')}.`)
  if (stations.length) lines.push(`Stations: ${stations.map((m) => at(m.x, m.y)).join('; ')}.`)
  if (lead) lines.push(`The lead's mark: ${at(lead.at.x / metres, lead.at.z / metres)}, a ${lead.kind === 'goal' ? "shelter's door" : lead.kind}.`)
  if (map.circle && !map.way) lines.push(`A circle closes on where you are: centre ${at(map.circle.x, map.circle.y)}, radius ${map.circle.radius.toFixed(1)} cells.`)
  if (map.refuge) lines.push(`A lamp inked at the nearest lit station: ${at(map.refuge.x, map.refuge.y)}.`)
  if (map.way) {
    const w = map.way
    const toward = COMPASS[Math.round(((-w.fan.yaw / (Math.PI / 4)) % 8 + 8) % 8) % 8]
    lines.push(`A fan from ${at(w.fan.x, w.fan.y)} toward the ${toward}, ${Math.round((w.fan.halfAngle * 360) / Math.PI)} degrees wide: where you may be.`)
    if (w.rings.length) lines.push(`Pencil rings: ${w.rings.map((r) => `${r.kind} at ${at(r.x, r.y)}${r.crossed ? ' crossed through' : ''}`).join('; ')}.`)
    if (w.points) lines.push(`Weapon stations: ${w.points.map((p) => `${at(p.x, p.y)}${p.emptied ? ' emptied' : ''}`).join('; ') || 'none'}.`)
    if (w.lesson) lines.push("The margin's lesson shows on this raise.")
  }
  if (map.shelter) lines.push(`The shelter at ${at(map.shelter.x, map.shelter.y)}, ${map.shelter.jobs.jobs.filter((j) => j.done).length} of ${map.shelter.jobs.sockets} sockets filled; its door shows the jobs as ${map.shelter.jobs.jobs.map((j) => `${j.shape}${j.done ? ' (done)' : ''}`).join(', ')}.`)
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
