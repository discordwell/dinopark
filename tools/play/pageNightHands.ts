/**
 * What pageNight.ts puts into the built page: a scripted player (waysPlayer.ts) who reads the night as it stands and answers with keys and the mouse, as events of the page, and eyes that watch the page meanwhile.
 * Bundled to `window.Night`. It uses nothing of the page's but `window.__dino.state()` and the hand clock (../proof/stepClock.ts), and changes nothing of the night but by the keys.
 */
import type { BreachState, FirstPersonInput } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { casingAt, wayOf } from '../../src/core/breach/roomPlace.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { onwardTo } from '../../src/core/ground/ways.ts'
import { feetOf } from '../../src/core/ground/world.ts'
import { veilOf } from '../../src/core/journey/clock.ts'
import { encodeNight } from '../../src/core/keep/nightKeep.ts'
import { player, type Way } from './waysPlayer.ts'

interface Window_ { readonly __wall: () => number; readonly __gl: GlCount; readonly __own: { waits: number; sounds: number }; readonly gc?: () => void }
const page = window as unknown as Window_
/** What of the card is held now: made and neither given back nor let go of by the browser. */
export interface GlCount { readonly textures: number; readonly buffers: number; readonly programs: number; readonly surfaces: number }

/** Radians a dot of the mouse turns him at the usual look speed (src/game/tech/input.ts). */
const PER_DOT = 0.0025
/** Ticks of a frame: where he goes straight on in the open, where he walks and turns, and where his hand is at something or something is at him. A page that is late has as many (loop.ts MAX_FRAME_SECONDS). */
const LONG = 6, WALKS = 3, SHORT = 1

// ---------------------------------------------------------------- his hands

/** One thing his hands did: the night's tick, and what. `w+`: the key goes down. `m12,-3`: the mouse goes. */
type Did = readonly [tick: number, what: string]
const NAMES: Readonly<Record<string, string>> = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyE: 'e', KeyC: 'c', KeyM: 'm', KeyR: 'r', KeyQ: 'q', KeyL: 'l', ShiftLeft: 'Shift', Digit1: '1', Digit2: '2' }

class Hands {
  private readonly down = new Set<string>()
  private readonly buttons = new Set<number>()
  /** Keys to let go of in the next frame. */
  private tapped: string[] = []
  private rest = { x: 0, y: 0 }
  private crouchAt = -99
  private mapAt = -99
  private frame = 0
  tape: Did[] = []
  tick = 0

  private did(what: string): void {
    this.tape.push([this.tick, what])
    if (this.tape.length > 40_000) this.tape = this.tape.slice(-30_000)
  }
  key(code: string, goes: boolean): void {
    if (goes === this.down.has(code)) return
    if (goes) this.down.add(code)
    else this.down.delete(code)
    this.did(`${NAMES[code] ?? code}${goes ? '+' : '-'}`)
    ;(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(goes ? 'keydown' : 'keyup', { code, key: NAMES[code] ?? code, bubbles: true, cancelable: true }))
  }
  tap(code: string): void { this.key(code, true); this.tapped.push(code) }
  button(n: number, goes: boolean): void {
    if (goes === this.buttons.has(n)) return
    if (goes) this.buttons.add(n)
    else this.buttons.delete(n)
    this.did(`mouse${n}${goes ? '+' : '-'}`)
    ;(document.pointerLockElement ?? document.body).dispatchEvent(new MouseEvent(goes ? 'mousedown' : 'mouseup', { button: n, bubbles: true, cancelable: true }))
  }
  /** Whole dots, as a mouse gives them; what is left over goes with the next. */
  mouse(x: number, y: number): void {
    this.rest = { x: this.rest.x + x, y: this.rest.y + y }
    const dx = Math.round(this.rest.x), dy = Math.round(this.rest.y)
    if (dx === 0 && dy === 0) return
    this.rest = { x: this.rest.x - dx, y: this.rest.y - dy }
    this.did(`m${dx},${dy}`)
    ;(document.pointerLockElement ?? document.body).dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: dy, bubbles: true }))
  }
  /** What the scripted player wants, by the keys a person has for it. */
  give(want: FirstPersonInput, b: BreachState): void {
    this.tick = b.tick
    this.frame++
    for (const code of this.tapped) this.key(code, false)
    this.tapped = []
    // Eight ways are all that four keys have.
    const long = Math.hypot(want.moveX, want.moveZ), to = (v: number): number => (long > 0.05 && Math.abs(v) / long > 0.38 ? Math.sign(v) : 0), x = to(want.moveX), z = to(want.moveZ)
    this.key('KeyW', z > 0)
    this.key('KeyS', z < 0)
    this.key('KeyD', x > 0)
    this.key('KeyA', x < 0)
    this.key('ShiftLeft', want.sprint)
    this.key('KeyE', want.use)
    this.key('KeyR', want.open === true)
    this.button(2, want.aim === true)
    // On a ladder C is a key that is held; else each press of it gets him down or up, and he sees which he is.
    if (b.rooms?.move !== undefined) this.key('KeyC', want.crouch)
    else {
      if (!this.tapped.includes('KeyC')) this.key('KeyC', false)
      if (want.crouch !== (b.player.stance === 'crouch') && !(want.sprint && !want.crouch) && this.frame - this.crouchAt > 4) { this.tap('KeyC'); this.crouchAt = this.frame }
    }
    // A press of M raises the map and another lowers it; it takes its time, and he sees whether it is up. (By the night's own ticks, which each leg begins anew, he had no map for the rest of a zone, and stood there.)
    if ((want.map === true) !== ((b.map?.raisedSeconds ?? 0) > 0) && b.opening === null && this.frame - this.mapAt > 6) { this.tap('KeyM'); this.mapAt = this.frame }
    if (want.swap === true) this.tap('KeyQ')
    if (want.lamp === true) this.tap('KeyL')
    if (want.choose === 'contain') this.tap('Digit1')
    if (want.choose === 'escape') this.tap('Digit2')
    this.mouse(-want.yawDelta / PER_DOT, -want.pitchDelta / PER_DOT)
    if (want.fire) { this.button(0, true); this.button(0, false) }
  }
  holds(): string { return [...this.down, ...this.buttons].join(' ') }
  letGo(): void {
    for (const code of [...this.down]) this.key(code, false)
    for (const n of [...this.buttons]) this.button(n, false)
    this.tapped = []
  }
}

// ---------------------------------------------------------------- what he does besides finding his way

/** What has been seen to on this leg. */
interface Errands { terminal: number; map: 'no' | 'up' | 'seen'; mapAt: number; dies: 'no' | 'goes' | 'did' | 'lives'; diesAt: number; again: number }
const turnOf = (b: BreachState, to: Vec2): number => { const d = Math.atan2(-(to.x - b.player.at.x), -(to.z - b.player.at.z)) - b.player.yaw; return Math.atan2(Math.sin(d), Math.cos(d)) }
const most = (v: number, m: number): number => Math.max(-m, Math.min(m, v))
/** Ticks he stands before a terminal and looks, the map is up, and he is after his own death at most. */
const LOOKS = TICK_HZ, MAP_UP = 2 * TICK_HZ, DIES_IN = 150 * TICK_HZ

const isFree = (b: BreachState): boolean => b.opening === null && b.player.inside === null && b.player.up === undefined && b.leaving === undefined && b.rooms?.move === undefined && b.player.jeep === undefined
/** His last shot is less than a second old. */
const fired = (b: BreachState): boolean => b.hands?.shotAt !== undefined && (b.tick as number) - (b.hands.shotAt as number) < TICK_HZ
const nearest = (b: BreachState): { readonly at: Vec2; readonly metres: number } | null =>
  b.actors.filter((a) => a.mode !== 'dead' && a.pack !== null && b.prowl?.some((m) => m.pack === a.pack) === true).map((a) => ({ at: a.at, metres: distance(a.at, b.player.at) })).sort((p, q) => p.metres - q.metres)[0] ?? null

function errand(act: BreachAct, e: Errands, dies: boolean): FirstPersonInput | null {
  const { breach: b, level } = act, tick = b.tick as number
  // Before the terminal of a hall, once in each: the words on it are made as it is first seen.
  const at = b.player.underground === null ? null : wayOf(level, b.player.underground), room = at === null ? undefined : level.rooms?.[at.zone]
  if (room !== undefined && b.rooms?.move === undefined && e.terminal >= 0 && distance(casingAt(room), b.player.at) < 3.4) {
    if (e.terminal === 0) e.terminal = tick
    if (tick - e.terminal < LOOKS) return { ...IDLE_INPUT, yawDelta: most(turnOf(b, room.lever.at), 0.3), pitchDelta: most(-0.12 - b.player.pitch, 0.1) }
    e.terminal = -1
  }
  if (!isFree(b)) return null
  const close = nearest(b)
  // Up with the map where nobody is about, a look at it, and down. The scripted player looks at it besides where he has lost his way.
  if (e.map === 'no' && b.player.underground === null && b.mapNight !== undefined && tick - e.mapAt > 8 * TICK_HZ && (close === null || close.metres > 30)) { e.map = 'up'; e.mapAt = tick }
  if (e.map === 'up') {
    if ((b.map?.raisedSeconds ?? 0) > 0) seenMap = true
    if (tick - e.mapAt < MAP_UP) return { ...IDLE_INPUT, map: true }
    e.map = 'seen'
  }
  // Once in a night he goes up to what hunts him, and lets it have him.
  if (e.dies === 'no' && dies && tick - e.diesAt > 20 * TICK_HZ && b.player.underground === null) { e.dies = 'goes'; e.diesAt = tick; e.again = b.reloads }
  if (e.dies === 'goes') {
    if (b.reloads > e.again) { e.dies = 'did'; return null }
    if (tick - e.diesAt > DIES_IN || close === null) { e.dies = 'lives'; return null }
    if (b.player.underground !== null) return null
    if (close.metres < 5) return { ...IDLE_INPUT, yawDelta: most(turnOf(b, close.at), 0.3) }
    // A shot calls them from far off; one each six seconds, into the air.
    if (close.metres > 25 && b.armed && (tick - e.diesAt) % (6 * TICK_HZ) < 24) return { ...IDLE_INPUT, pitchDelta: most(1 - b.player.pitch, 0.25), fire: b.player.pitch > 0.7 && (tick - e.diesAt) % (6 * TICK_HZ) < 20 && !fired(b) }
    const aim = onwardTo(level, { ...b.player.at, y: feetOf(level, b.player) }, { ...close.at, y: feetOf(level, b.player) })?.aim ?? close.at
    return { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: most(turnOf(b, aim), 0.4), pitchDelta: most(-b.player.pitch, 0.25) }
  }
  return null
}
let seenMap = false

// ---------------------------------------------------------------- his eyes

const SMALL = { w: 64, h: 36 }
const small = Object.assign(document.createElement('canvas'), { width: SMALL.w, height: SMALL.h }).getContext('2d', { willReadFrequently: true })!
interface Seen { readonly most: number; readonly mean: number; /** Of its bytes, how many are others than in the last one; none: it stands still. */ readonly moved: number }
let before: Uint8ClampedArray | null = null
/** The picture as it was just drawn, small: how light its lightest spot is, how light it is, and how much of it is another than the last one. */
function look(canvas: HTMLCanvasElement): Seen {
  small.drawImage(canvas, 0, 0, SMALL.w, SMALL.h)
  const { data } = small.getImageData(0, 0, SMALL.w, SMALL.h)
  let top = 0, sum = 0, moved = 0
  for (let i = 0; i < data.length; i += 4) {
    const v = (data[i]! * 3 + data[i + 1]! * 6 + data[i + 2]!) / 10
    top = Math.max(top, v)
    sum += v
  }
  if (before !== null) for (let i = 0; i < data.length; i++) if (data[i] !== before[i]) moved++
  before = data
  return { most: Math.round(top), mean: Math.round((sum * 40) / data.length) / 10, moved }
}

/** A step that took long: how long in all, and how long of that the page waited for its card. */
interface Slow { readonly tick: number; readonly leg: string; readonly ms: number; readonly card: number; readonly what: string; /** It was dark before his eyes: the next zone is made. */ readonly unseen: boolean }
/** What the page has to say after some steps. */
export interface Said {
  readonly act: string; readonly leg: string; readonly tick: number; readonly ticks: number; readonly at: readonly [number, number]; readonly hurts: number; readonly again: number
  /** Ticks since he last got nine metres on. */
  readonly stands: number
  /** The night did not go on in the last frames: its sign is up, or its screen is being made. */
  readonly waits: boolean; readonly sign: string | null
  readonly status: string | null; readonly veil: number; readonly where: string
  readonly slow: readonly Slow[]; readonly longest: number
  readonly looks: readonly (Seen & { readonly tick: number; /** Metres he got on since the last one; against a wall his steps go on and he does not. */ readonly walked: number; readonly veil: number; readonly dark: boolean })[]
  /** Milliseconds: what the scripted player thought, what the page's frames took, and how many of them there were. */
  readonly mind: number; readonly page: number; readonly frames: number
  readonly told: { readonly terminals: number; readonly maps: number; readonly died: Errands['dies'] | 'not asked'; readonly deaths: number }
  readonly out: string | null
  /** What he wants and how he is, for `--trace`. */
  readonly wants: string
}

export interface Plays { readonly ticks: number; readonly way: Way; /** A picture each so many frames. */ readonly every: number; /** From which zone on, counted from one, he goes to his death: in each leg once, till he has had it; 0: in none. */ readonly diesIn: number; /** And there not before he has stood at the terminal of its hall, so that nothing is walked twice; but on the road before it too, for there none of his men is near who takes the bite (R372; in a zone one did, and he lived on all of three islands, 2027-01-02). */ readonly diesLast: boolean; readonly longFrames: boolean; /** He looks at the map and the terminals and goes to his death; else he only finds his way. */ readonly errands: boolean }

const hands = new Hands()
let spells = 0, wanted: FirstPersonInput = IDLE_INPUT, mind = player('sneak'), legNow = '', errands: Errands, stood = { at: { x: 0, z: 0 } as Vec2, since: 0 }, frames = 0, looked: Vec2 = { x: 0, z: 0 }, terminals = 0, maps = 0, died: Said['told']['died'] = 'not asked', hurts = 0, deaths = 0
/** The night as it stood a while ago, each some seconds: a state is never changed, so that holding one costs nothing. */
let past: { readonly act: BreachAct; readonly did: number }[] = [], diedAt = -1e9
/** Ticks after a death in which it is dark before his eyes, and he lies. */
const LIES = 12 * TICK_HZ
const PAST_EVERY = 5 * TICK_HZ

export const legOf = (act: BreachAct): string => { const j = act.journey; return j === undefined ? 'one park' : `${j.seen.length}:${j.leg.kind === 'area' ? j.leg.area : `road to ${j.leg.road.to.join('/')}`}` }
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))
const whereOf = (b: BreachState): string => (b.opening !== null ? `opening ${b.opening.beat}` : b.leaving !== undefined ? 'through a gate' : b.player.jeep !== undefined ? 'in the jeep' : b.rooms?.move !== undefined ? 'on a ladder' : b.player.underground !== null ? 'in a hall' : b.player.up !== undefined ? 'up' : b.player.inside !== null ? 'inside' : 'on foot')

/** Plays so many ticks on, or till the leg or the night is over. */
export async function play({ ticks, way, every, diesIn, diesLast, longFrames, errands: sees }: Plays): Promise<Said> {
  // What is done with is let go once a minute of the night, as the browser does by itself at a person's pace: here the sounds that are over outran it, thousands in every second of the loudspeaker's.
  if (++spells % 6 === 0) page.gc?.()
  const dino = window.__dino!, clock = window.__handClock!, slow: Slow[] = [], looks: Said['looks'][number][] = [], canvas = document.querySelector('canvas')!
  let ran = 0, still = 0, mindMs = 0, pageMs = 0, drawn = 0, longest = 0
  const say = (): Said => {
    const { game } = dino.state(), act = game.act === 'breach' ? game : null, b = act?.breach, sign = document.querySelector<HTMLElement>('.lock')
    return {
      act: game.act, leg: act === null ? legNow : legOf(act), tick: b?.tick ?? 0, ticks: ran, at: [Math.round(b?.player.at.x ?? 0), Math.round(b?.player.at.z ?? 0)], hurts, again: deaths, stands: (b?.tick ?? 0) - stood.since,
      waits: still > 0, sign: sign === null || sign.hidden ? null : sign.innerText.split('\n')[0]!, status: document.getElementById('status')?.textContent ?? null, veil: act === null ? 0 : veilOf(act), where: b === undefined ? 'the card' : whereOf(b),
      slow, longest, looks, mind: mindMs, page: pageMs, frames: drawn, told: { terminals, maps, died, deaths }, out: game.act === 'ending' ? (game.card.out ?? game.card.ending) : null, wants: b === undefined ? '' : `${JSON.stringify(wanted, (_, v: unknown) => (v === false || v === 0 || v === null ? undefined : typeof v === 'number' ? Math.round(v * 100) / 100 : v))} ${b.player.stance}, map ${(b.map?.raisedSeconds ?? 0).toFixed(1)}, armed ${b.armed}, inside ${JSON.stringify(b.player.inside)}, yaw ${b.player.yaw.toFixed(2)}, errands ${JSON.stringify(errands)}, held ${hands.holds()}`,
    }
  }
  while (ran < ticks) {
    const { game } = dino.state()
    if (game.act !== 'breach') return say()
    const { breach: b } = game, leg = legOf(game)
    if (leg !== legNow) {
      legNow = leg
      mind = player(way)
      errands = { terminal: 0, map: 'no', mapAt: b.tick, dies: 'no', diesAt: b.tick, again: b.reloads }
      stood = { at: b.player.at, since: b.tick }
      // What he did last on the zone before is the way to whatever stops the page on this one.
      before_ = kept(wasWhole)
      zoneBefore = zoneNow === null ? null : { ...zoneNow, tape: hands.tape }
      zoneNow = { night: encodeNight(game, Date.now()), tick: b.tick }
      past = []
      diedAt = -1e9
      hands.tape = []
      if (ran > 0) return say()
    }
    if (past.length === 0 || b.tick - past.at(-1)!.act.breach.tick >= PAST_EVERY) past = [...past.slice(-4), { act: game, did: b.tick }]
    const thinks = page.__wall(), onRoad = game.journey?.leg.kind === 'road', dies = diesIn > 0 && died !== 'did' && ((game.journey?.seen.length ?? 1) >= diesIn ? !diesLast || onRoad || errands.terminal === -1 : diesLast && onRoad), was = errands.terminal, mapWas = errands.map
    const want = (sees ? errand(game, errands, dies) : null) ?? mind(game, b.tick - stood.since)
    wanted = want
    if (was > 0 && errands.terminal === -1) terminals++
    if (mapWas !== 'seen' && errands.map === 'seen' && seenMap) { maps++; seenMap = false }
    if (errands.dies === 'did' || errands.dies === 'lives') died = errands.dies
    hands.give(want, b)
    const from = page.__wall()
    mindMs += from - thinks
    // Long frames where he only walks: his hand is at nothing and nobody is at him.
    const near = nearest(b), busy = !longFrames || want.use || want.fire || want.aim === true || want.open === true || b.rooms?.move !== undefined || b.player.up !== undefined || (near !== null && near.metres < 9) || game.journey?.through !== undefined
    const long = busy ? SHORT : isFree(b) && b.player.underground === null && Math.abs(want.yawDelta) < 0.06 && (near === null || near.metres > 20) ? LONG : WALKS
    const seen = ++frames % every === 0 || (errands.terminal > 0 && b.tick - errands.terminal >= LOOKS - 3) || (errands.map === 'up' && b.tick - errands.mapAt === Math.round(MAP_UP) - 2)
    page.__own.waits = 0
    let took = 0
    if (seen) requestAnimationFrame(() => { const asks = page.__wall(), x = look(canvas); page.__own.waits += page.__wall() - asks; const d = distance(b.player.at, looked); looked = b.player.at; looks.push({ ...x, tick: b.tick, walked: Math.round(d * 10) / 10, veil: veilOf(game), dark: b.opening !== null || b.leaving !== undefined || b.rooms?.move !== undefined || b.tick - diedAt < LIES }) })
    await clock.run(1, seen ? 0 : 1, (long * 1000) / TICK_HZ)
    took = page.__wall() - from
    pageMs += took
    drawn++
    const card = page.__own.waits, now = dino.state().game
    if (!seen) longest = Math.max(longest, took - card)
    // Behind a gate he sees nothing, whether the night's clock stands there or goes on.
    const unseen = now.act === 'breach' && (now.breach.tick === b.tick || veilOf(now) >= 1)
    if (took > 500) slow.push({ tick: b.tick, leg, ms: Math.round(took), card: Math.round(card), what: `${whereOf(b)}${unseen ? ', the next zone being made in the dark' : seen ? ', a picture drawn' : ''}`, unseen })
    if (now.act !== 'breach') return say()
    const then = now.breach
    if (then.hits.length > b.hits.length) hurts += then.hits.length - b.hits.length
    if (then.reloads > b.reloads) { deaths++; diedAt = then.tick; stood = { at: then.player.at, since: then.tick } }
    if (then.tick === b.tick) { if (++still > 40) return say(); await wait(15); continue }
    still = 0
    // The next leg has a clock of its own.
    ran += Math.max(0, Math.min(LONG + 1, then.tick - b.tick))
    if (distance(then.player.at, stood.at) > 9 || then.player.jeep !== undefined) stood = { at: then.player.at, since: then.tick }
    // Between two legs the next is laid beside the page, in real time.
    if (now.journey?.through !== undefined) await wait(30)
  }
  return say()
}

interface Kept { readonly night: string; readonly tick: number; readonly tape: readonly Did[]; readonly last: readonly Did[] }
/** That of the zone before, till he has been some seconds on this one. */
let before_: Kept | null = null, wasWhole = false
/** The night as it stood some seconds ago, in the words the game keeps it in, and all his hands did since. `whole`: with its ground, for one of a zoo that falls, which is no kept game. */
export function kept(whole = false): Kept | null {
  wasWhole = whole
  const now = hands.tick, from = past.find((p) => now - p.did >= 5 * TICK_HZ)
  if (from === undefined && before_ !== null) return { ...before_, last: [...before_.last, ...hands.tape].slice(-20) }
  const has = from ?? past[0]
  if (has === undefined) return null
  return { night: whole ? JSON.stringify(has.act) : encodeNight(has.act, Date.now()), tick: has.did, tape: hands.tape.filter(([t]) => t >= has.did), last: hands.tape.slice(-20) }
}

/** The zone he is on as it began, and the one before. */
let zoneNow: Pick<Kept, 'night' | 'tick'> | null = null, zoneBefore: Omit<Kept, 'last'> | null = null
/** The same from where the zone began, with all his hands did on it: what the page itself remembers of it, as that he has stood at its terminal, no kept night has. In the first seconds of a zone it is the one before. */
export function zone(): Omit<Kept, 'last'> | null {
  if (zoneNow === null || (zoneBefore !== null && hands.tick - zoneNow.tick < 5 * TICK_HZ)) return zoneBefore
  return { ...zoneNow, tape: hands.tape }
}

/** What the page holds, once all it has let go of is gone. */
export function holds(): { readonly heap: number; readonly card: GlCount } {
  page.gc?.()
  return { heap: Math.round((performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize / 1e5) / 10, card: { ...page.__gl } }
}
export const letGo = (): void => hands.letGo()
/** He looks at another tab for so many seconds: no picture is drawn and the clock goes on. What the first one after it takes of the page, milliseconds, and how many sounds begin in it. */
export async function away(seconds: number): Promise<{ readonly ms: number; readonly sounds: number }> {
  hands.letGo()
  const from = page.__wall(), had = page.__own.sounds
  page.__own.waits = 0
  await window.__handClock!.run(1, 1, seconds * 1000)
  return { ms: Math.round(page.__wall() - from - page.__own.waits), sounds: page.__own.sounds - had }
}

/** What his hands did, done again at the same ticks: a fault's own way to it (pageNight.ts `again`). */
export async function again(tape: readonly Did[], ticks: number): Promise<{ readonly status: Said['status']; readonly longest: number; readonly at: number }> {
  const clock = window.__handClock!, codes = Object.fromEntries(Object.entries(NAMES).map(([code, name]) => [name, code])), left = [...tape]
  let longest = 0, at = 0
  const tickNow = (): number => { const { game } = window.__dino!.state(); return game.act === 'breach' ? game.breach.tick : Infinity }
  const legNow_ = (): string => { const { game } = window.__dino!.state(); return game.act === 'breach' ? legOf(game) : 'over' }, goes = (): boolean => { const { game } = window.__dino!.state(); return game.act === 'breach' && game.journey?.through !== undefined }
  const leg = legNow_(), began = page.__wall()
  // Through a gate it goes on till he has been some seconds behind it, or the page says something, or nothing comes.
  let end = tickNow() + ticks, on = leg
  while (tickNow() < end || (goes() && page.__wall() - began < 90_000)) {
    if (legNow_() !== on) { on = legNow_(); end = tickNow() + 4 * TICK_HZ; left.length = 0 }
    if (on !== leg && document.getElementById('status') !== null) break
    for (const t = tickNow(); left.length > 0 && left[0]![0] <= t;) {
      const what = left.shift()![1], mouse = /^m(-?\d+),(-?\d+)$/.exec(what), key = /^(.+)([+-])$/.exec(what)
      if (mouse) hands.mouse(Number(mouse[1]), Number(mouse[2]))
      else if (key?.[1]!.startsWith('mouse')) hands.button(Number(key[1]!.slice(5)), key[2] === '+')
      else if (key) hands.key(codes[key[1]!] ?? key[1]!, key[2] === '+')
    }
    const from = page.__wall(), tick = tickNow()
    page.__own.waits = 0
    await clock.run(1, 1, 1000 / TICK_HZ)
    const took = page.__wall() - from - page.__own.waits
    if (took > longest) { longest = took; at = tick }
    await wait(goes() ? 30 : 0)
  }
  clock.redraw()
  return { status: document.getElementById('status')?.textContent ?? null, longest: Math.round(longest), at }
}
