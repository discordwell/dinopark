// Run by holds.ts beside this, whose options these are.
import { Group, type Mesh, PerspectiveCamera, Vector3 } from 'three'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import type { Chamber, OwnHands } from '../../src/contract/ownHands.ts'
import { lookStock } from '../../src/assets/looks/brochure/index.ts'
import { Cut, loft, PI, tau, type V } from '../../src/assets/looks/brochure/ink.ts'
import { DIGITS, framesOf, type Digit, type HandPose } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import { createHand } from '../../src/assets/looks/brochure/ownHands.ts'
import { createHands } from '../../src/assets/looks/brochure/ownhands/rig.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { BINDING, tookFor } from '../../src/core/data/ownHands.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withNoScreen } from '../../src/core/breach/ownHands.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { referencePark } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { createOwnHandsLayer } from '../../src/game/fp/ownHands.ts'
import { REST } from '../../src/lookspage/own-hands/states.ts'
import { handSolid, NEAR, solidsOf, type Solid } from '../../src/assets/looks/brochure/ownhands/measure.ts'

type Off = Partial<Record<Digit, number>>
export interface Row {
  readonly kind: string
  readonly what: string
  readonly hand: 'left' | 'right'
  readonly steps: number
  readonly deepest: { readonly mm: number; readonly what: string }
  /** Steps with anything deeper than a millimetre. */
  readonly over: number
  /** How far the ball of each finger that holds is off what it holds, at its worst step; null: it holds nothing here. */
  readonly holds: Off | null
  readonly all?: readonly string[]
}

/** Which corners of a hand's mesh are the ball of each digit: they are the same however it is bent, so they are looked for on a straight one. */
function ballsOf(side: 1 | -1): Readonly<Record<Digit, readonly number[]>> {
  const own = createHand(lookStock('breach'), side).balls as Readonly<Record<Digit, readonly number[]>> | undefined
  if (own !== undefined) return own
  const straight = { index: [0, 0, 0, 0], middle: [0, 0, 0, 0], ring: [0, 0, 0, 0], little: [0, 0, 0, 0], thumb: [0.9, 0.3, 0, 0, 0] } as unknown as HandPose
  const hand = createHand(lookStock('breach'), side), F = framesOf(straight), at = hand.mesh.geometry.getAttribute('position'), p = new Vector3()
  hand.write(straight)
  return Object.fromEntries(DIGITS.map((d) => {
    const b = F[d].bones[2], long = F[d].tip.distanceTo(b.at), on: number[] = []
    for (let i = hand.digits[d][0]; i < hand.digits[d][1]; i++) {
      p.fromBufferAttribute(at, i)
      p.x *= side
      p.sub(b.at)
      const along = p.dot(b.along) / long
      if (along > 0.35 && along < 0.98 && p.dot(b.back) < -0.004) on.push(i)
    }
    return [d, on]
  })) as Record<Digit, number[]>
}

/** What is held at a step: by which hand, what (a name begins so), with which balls. */
interface Hold { readonly hand: 'left' | 'right'; readonly thing: string; readonly digits: readonly Digit[]; /** He lets go of it now and then. */ readonly maybe?: true }
interface Step { readonly at: string; readonly holds: readonly Hold[] }
const ALL: readonly Digit[] = DIGITS
const isHand = (m: Mesh): boolean => m.name === 'left hand' || m.name === 'right hand'
/** Cloth gives, smoke and flame are nothing, and blood lies on him. */
const NOT = /sleeve|smoke|flash|dressing$|cloth/
const STILL = /^(frame|hammer|trigger|yoke|rod|drum|stock and barrel|magazine|hand lamp|hand lamp, lit|bottle|fixture.*)$/

/** Measures one movement: `next` poses the rig and says what is held, null at its end. */
function follow(kind: string, what: string, root: Group, balls: Record<'left' | 'right', Readonly<Record<Digit, readonly number[]>>>, next: (i: number) => Step | null, every: number | null): Row[] {
  const said = { left: { steps: 0, mm: 0, what: 'nothing', over: 0, holds: {} as Off, all: [] as string[], held: false }, right: { steps: 0, mm: 0, what: 'nothing', over: 0, holds: {} as Off, all: [] as string[], held: false } }
  const p = new Vector3(), known = new Map<string, Found>()
  /** The deepest a hand and a thing are in one another. What has not moved in the hand since it was last asked is not asked again. */
  const between = (h: Mesh, mine: Solid, thing: Solid, which: 'left' | 'right'): Found => {
    const key = `${which} ${thing.name} ${lieOf(h, thing)}`, was = known.get(key)
    if (was !== undefined) return was
    let deep = 0, where = ''
    // His skin in the thing, and the thing's corners in his flesh.
    for (const c of mine.corners) { const d = -thing.distance(c); if (d > deep) { deep = d; where = `${partOf(h, c, which)} in ${thing.name}` } }
    for (const c of thing.corners) { const d = -mine.distance(c); if (d > deep && d < 0.005) { deep = d; where = `${thing.name} in ${partOf(h, c, which)}` } }
    const now = { deep, where }
    known.set(key, now)
    return now
  }
  for (let i = 0; ; i++) {
    const step = next(i)
    if (step === null) break
    root.updateMatrixWorld(true)
    const hands: Mesh[] = []
    root.traverseVisible((o) => { if (isHand(o as Mesh)) hands.push(o as Mesh) })
    hands.forEach((h) => h.updateMatrix())
    const things = solidsOf(root, (m) => STILL.test(m.name), (m) => isHand(m) || NOT.test(m.name) || isHand((m.parent ?? m) as Mesh)), solid = new Map(hands.map((h) => [h, handSolid(h)]))
    for (const h of hands) {
      const which = h.name === 'left hand' ? 'left' : 'right', to = said[which], mine = solid.get(h)!, at = h.geometry.getAttribute('position')
      to.steps++
      let deep = 0, where = ''
      // His own forearm runs on into his hand.
      const others: Solid[] = [...things.filter((t) => t.name !== `${which} forearm`), ...hands.filter((o) => o !== h).map((o) => solid.get(o)!)]
      for (const thing of others) { const f = between(h, mine, thing, which); if (f.deep > deep) { deep = f.deep; where = f.where } }
      if (deep * 1000 > to.mm) { to.mm = deep * 1000; to.what = `${where}, at ${step.at}` }
      if (deep > 0.001) to.over++
      if (every !== null && deep * 1000 > every) to.all.push(`${(deep * 1000).toFixed(1)} mm ${where}, at ${step.at}`)
      for (const hold of step.holds) if (hold.hand === which) {
        to.held = true
        const holds = others.filter((o) => o.name.startsWith(hold.thing))
        if (holds.length === 0 && hold.maybe === true) continue
        if (holds.length === 0) throw new Error(`${kind} ${what}, at ${step.at}: nothing called ${hold.thing} is there, only ${others.map((o) => o.name).join(', ')}`)
        for (const d of hold.digits) {
          let off = Infinity
          for (const k of balls[which][d]) { p.fromBufferAttribute(at, k).applyMatrix4(h.matrix); for (const t of holds) off = Math.min(off, Math.abs(t.distance(p))) }
          to.holds[d] = Math.max(to.holds[d] ?? 0, Number.isFinite(off) ? off * 1000 : NEAR * 1000 + 0.9)
        }
      }
    }
  }
  return (['left', 'right'] as const).filter((h) => said[h].steps > 0).map((h) => ({ kind, what, hand: h, steps: said[h].steps, deepest: { mm: said[h].mm, what: said[h].what }, over: said[h].over, holds: said[h].held ? said[h].holds : null, ...(every === null ? {} : { all: said[h].all }) }))
}
interface Found { readonly deep: number; readonly where: string }
/** How a thing lies in a hand as it is bent now, to a hundredth of a millimetre: some corners of each, told from the hand. */
function lieOf(h: Mesh, thing: Solid): string {
  const at = h.geometry.getAttribute('position'), back = h.matrix.clone().invert(), q = new Vector3(), out: number[] = []
  for (let i = 0; i < at.count; i += 97) out.push(Math.round(at.getX(i) * 1e5), Math.round(at.getY(i) * 1e5), Math.round(at.getZ(i) * 1e5))
  for (let i = 0; i < thing.corners.length; i += Math.max(1, Math.floor(thing.corners.length / 7))) { q.copy(thing.corners[i]!).applyMatrix4(back); out.push(Math.round(q.x * 1e5), Math.round(q.y * 1e5), Math.round(q.z * 1e5)) }
  return out.join()
}
const digitsNow = new WeakMap<Mesh, Readonly<Record<Digit, readonly [number, number]>>>()
function partOf(h: Mesh, c: Vector3, which: 'left' | 'right'): string {
  const at = h.geometry.getAttribute('position'), p = c.clone().applyMatrix4(h.matrix.clone().invert()), q = new Vector3(), D = digitsNow.get(h) ?? DIGITS_OF[which]
  let best = Infinity, i = 0
  for (let k = 0; k < at.count; k++) { const d = q.fromBufferAttribute(at, k).distanceToSquared(p); if (d < best) { best = d; i = k } }
  return `${which} ${DIGITS.find((d) => i >= D[d][0] && i < D[d][1]) ?? 'palm'}`
}
const DIGITS_OF = Object.fromEntries(([['left', -1], ['right', 1]] as const).map(([n, s]) => [n, createHand(lookStock('breach'), s).digits])) as Record<'left' | 'right', Readonly<Record<Digit, readonly [number, number]>>>

const FROM: Readonly<Record<string, readonly Chamber[]>> = {
  empty: ['spent', 'spent', 'spent', 'spent', 'spent', 'spent'], two: ['live', 'live', 'spent', 'spent', 'spent', 'spent'], one: ['live', 'spent', 'spent', 'spent', 'spent', 'spent'], full: ['live', 'live', 'live', 'live', 'live', 'live'],
}
const GRIPPED: Hold = { hand: 'right', thing: 'frame', digits: ['thumb', 'middle', 'ring', 'little'] }
const STOCK: Hold = { hand: 'right', thing: 'stock', digits: ['thumb', 'middle', 'ring', 'little'] }

/** The revolver opened, emptied, loaded and shut by the night's own rules, sixty pictures a second as the screen has them. */
function loading(from: string, every: number | null): Row[] {
  const chambers = FROM[from]!, found = referencePark('compact'), step = (act: BreachAct, input: Partial<FirstPersonInput>) => {
    const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    return { act: next.state, events: next.events }
  }
  let act = withNoScreen(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map'))
  while (act.breach.opening !== null) act = step(act, {}).act
  for (let i = 0; i < 2 * TICK_HZ; i++) act = step(act, {}).act
  const live = chambers.filter((c) => c === 'live').length
  act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((x) => ({ ...x, mode: 'dead' as const })), rounds: live, hands: { ...act.breach.hands!, chambers, loose: 6 } } }
  const eye = new Group(), camera = new PerspectiveCamera(52, 16 / 9, 0.09, 40), layer = createOwnHandsLayer(eye, () => {}, () => {}), balls = { left: ballsOf(-1), right: ballsOf(1) }
  camera.add(eye)
  let hands: OwnHands | null = null, shown: ReturnType<typeof breachView> | null = null
  /** The next of the rules' thirty ticks a second; and a picture, of which the screen draws two to each. */
  const tick = (open: boolean): void => {
    const s = step(act, open ? { open: true } : {})
    act = s.act
    shown = breachView(act, s.events)
    camera.position.set(shown.camera.at.x, shown.camera.at.y, shown.camera.at.z)
    camera.rotation.set(shown.camera.pitch, shown.camera.yaw, 0, 'YXZ')
    camera.updateMatrixWorld(true)
    hands = shown.hands as unknown as OwnHands
  }
  const draw = (): void => layer.draw(shown!.hands ?? null, camera, 0.5 / TICK_HZ)
  for (let i = 0; i < TICK_HZ; i++) { tick(false); draw(); draw() }
  // Held till all six are in and it is shut again.
  let shut = 0
  return follow('loading', `from ${from}`, layer.root as Group, balls, (n) => {
    const i = Math.floor(n / 2)
    if (n % 2 === 0) {
      if (i > 14 * TICK_HZ || shut > 8) return null
      tick(i < 12 * TICK_HZ)
      if (i > TICK_HZ && hands!.open === 0) shut++
    }
    draw()
    const l = hands!.loading, holds: Hold[] = [hands!.open > 0 && hands!.open < 0.4 ? { ...GRIPPED, digits: ['middle', 'ring', 'little'] } : GRIPPED]
    // Taken out of the palm, between its fingers till it is let go of in its chamber; then the thumb on its rim.
    if (l?.of === 'round' && l.share > 0.24 && l.share <= 0.66) holds.push({ hand: 'left', thing: 'round in his fingers', digits: ['thumb', 'index'] })
    if (l?.of === 'round' && l.share > 0.82) holds.push({ hand: 'left', thing: 'round in his fingers', digits: ['thumb'] })
    return { at: `${(n / 2 / TICK_HZ).toFixed(2)} s, open ${hands!.open.toFixed(2)}${l === null ? '' : `, ${l.of} ${l.share.toFixed(2)}`}, turn ${hands!.turn.toFixed(2)}, ${hands!.palm} in the palm`, holds }
  }, every)
}

/** A movement of the hands alone, from 0 to 1 in so many steps. */
interface Moves { readonly what: string; /** Its length; it is asked sixty times a second, as the screen draws it. `still`: nothing in it moves but his breath, and ten steps do. */ readonly seconds: number; readonly still?: true; readonly h: (k: number) => Partial<OwnHands>; readonly holds?: (k: number) => readonly Hold[]; /** What stands in the world where his hand goes, eye space. */ readonly fixture?: (k: number) => Group }

const at = (x: number, y: number, z: number): { readonly x: number; readonly y: number; readonly z: number } => ({ x, y, z })
/** A thing of the world as it is drawn, cut anew here: `draw` in its own frame, stood at a place. */
function fixture(name: string, draw: (m: Cut) => void): (x: number, y: number, z: number, turn?: readonly [number, number, number]) => Group {
  const m = new Cut(lookStock('breach'))
  draw(m)
  const mesh = m.finish(false), g = new Group()
  mesh.name = `fixture ${name}`
  g.add(mesh)
  return (x, y, z, turn = [0, 0, 0]) => { g.position.set(x, y, z); g.rotation.set(turn[0], turn[1], turn[2], 'YXZ'); return g }
}
const bar = (name: string, r: number, long: number, sides = 6) => fixture(name, (m) => loft(m, [[-long / 2, 0, r, r], [long / 2, 0, r, r]], '#808080', sides))
const square = (name: string, w: number, long: number) => fixture(name, (m) => m.box('#808080', 0, 0, 0, w, w, long))
const ring = (name: string, mid: number, half: number, deep: number, sides: number) => fixture(name, (m) => {
  const p = (k: number, r: number, z: number): V => [Math.sin((tau * k) / sides) * r, Math.cos((tau * k) / sides) * r, z]
  for (let i = 0; i < sides; i++) {
    const [a, b] = [mid - half, mid + half], [f, k] = [deep / 2, -deep / 2]
    m.quad('#808080', p(i, b, f), p(i, a, f), p(i + 1, a, f), p(i + 1, b, f))
    m.quad('#808080', p(i + 1, b, k), p(i + 1, a, k), p(i, a, k), p(i, b, k))
    m.quad('#808080', p(i, b, k), p(i, b, f), p(i + 1, b, f), p(i + 1, b, k))
    m.quad('#808080', p(i, a, f), p(i, a, k), p(i + 1, a, k), p(i + 1, a, f))
  }
})
/** The way a jeep's rim runs under his hands, at ten and at two. */
const JEEP_WAYS = { left: at(0.54, 0.73, -0.418), right: at(0.54, -0.73, 0.418) }
const HALF_PI = PI / 2
const FOUR: readonly Digit[] = ['index', 'middle', 'ring', 'little']
const held = (hand: 'left' | 'right', thing: string, digits: readonly Digit[]) => (): readonly Hold[] => [{ hand, thing, digits }]

const MOVES: Readonly<Record<string, readonly Moves[]>> = {
  gun: [
    { what: 'to the eye', seconds: 0.35, h: (k) => ({ raised: k }), holds: (k) => (k < 0.9 ? [GRIPPED] : [GRIPPED, { hand: 'left', thing: 'right hand', digits: FOUR }]) },
    { what: 'at the eye', still: true, seconds: 1, h: () => ({ raised: 1 }), holds: () => [GRIPPED, { hand: 'left', thing: 'right hand', digits: FOUR }] },
    { what: 'cocked by the thumb', seconds: 0.3, h: (k) => ({ raised: 1, hammer: k }) },
    { what: 'trigger drawn', seconds: 0.25, h: (k) => ({ raised: 1, trigger: k }), holds: (k) => (k > 0.2 ? [{ hand: 'right', thing: 'trigger', digits: ['index'] }] : []) },
    { what: 'the shot', seconds: 0.6, h: (k) => ({ raised: 1, shot: 0.6 * k }), holds: () => [GRIPPED] },
    { what: 'crouched', seconds: 0.4, h: (k) => ({ low: k }), holds: () => [GRIPPED] },
    { what: 'drawn in at a wall', seconds: 0.6, h: (k) => ({ ahead: 0.95 - 0.75 * k }), holds: () => [GRIPPED] },
  ],
  rifle: [
    { what: 'at the hip', still: true, seconds: 1, h: () => ({ gun: 'rifle' }), holds: () => [STOCK, { hand: 'left', thing: 'stock', digits: ALL }] },
    { what: 'to the eye', seconds: 0.4, h: (k) => ({ gun: 'rifle', raised: k }), holds: () => [STOCK, { hand: 'left', thing: 'stock', digits: ALL }] },
    { what: 'crouched', seconds: 0.4, h: (k) => ({ gun: 'rifle', low: k }), holds: () => [STOCK, { hand: 'left', thing: 'stock', digits: ALL }] },
    { what: 'the shot', seconds: 0.5, h: (k) => ({ gun: 'rifle', raised: 1, shot: 0.5 * k }), holds: () => [STOCK] },
    { what: 'its magazine out', seconds: 0.9, h: (k) => ({ gun: 'rifle', open: k, magazine: { out: k, rounds: 7, holds: 12 } }), holds: (k) => (k > 0.42 ? [STOCK, { hand: 'left', thing: 'magazine', digits: ALL }] : [STOCK]) },
    { what: 'its magazine in', seconds: 0.7, h: (k) => ({ gun: 'rifle', open: 1 - k, magazine: { out: 1 - k, rounds: 7, holds: 12 } }), holds: (k) => (k < 0.58 ? [STOCK, { hand: 'left', thing: 'magazine', digits: ALL }] : [STOCK]) },
  ],
  took: (['rounds', 'box', 'roll', 'treats', 'lamp', 'pen'] as const).map((what): Moves => {
    const all = tookFor(what), own = what === 'pen'
    return { what, seconds: all, h: (k) => ({ took: { seconds: k * all, what, rounds: what === 'box' ? 6 : what === 'rounds' ? 4 : 0, ...(own ? { own: true as const } : {}) }, ...(what === 'lamp' ? { lamp: { on: true, seconds: 5, asks: false } } : {}) }), ...(own ? { holds: (k: number): readonly Hold[] => (k > 0.25 && k < 0.8 ? [{ hand: 'left', thing: 'pen', digits: ['thumb', 'index', 'middle'] }] : []) } : {}) }
  }).concat([{ what: 'his own roll', seconds: 2.6, h: (k) => ({ took: { seconds: k * tookFor('roll', true), what: 'roll', rounds: 0, own: true } }) }]),
  dressing: [
    { what: 'wound round his arm', seconds: BINDING.seconds, h: (k) => ({ drawn: 0, binding: k, hurt: k < 0.8 }), holds: (k) => (k > BINDING.from + 0.05 && k < BINDING.to - 0.02 ? [{ hand: 'left', thing: 'roll', digits: ['thumb', 'index'], maybe: true }] : []) },
  ],
  carried: [
    { what: 'the lamp', still: true, seconds: 2, h: () => ({ lamp: { on: true, seconds: 5, asks: false }, walk: { metres: 1.2, pace: 'walk' } }), holds: held('left', 'hand lamp', FOUR) },
    { what: 'the bottle', still: true, seconds: 2, h: () => ({ gun: null, bottle: { parts: 2, took: 3 } }), holds: held('left', 'bottle', ALL) },
    { what: 'the bottle held out', seconds: 1, h: (k) => ({ gun: null, bottle: { parts: 2, took: 3, held: { at: at(0.02, -0.16, -0.62), way: at(0.55, -0.2, -0.8), share: k } } }), holds: held('left', 'bottle', ALL) },
    { what: 'the wires', seconds: 1.5, h: (k) => ({ torn: { seconds: 0.05 + 1.4 * k, at: at(-0.12, -0.25, -0.5) } }) },
  ],
  reach: [
    // Waiting, then the hand comes to it and works it, sixty steps.
    ...([['a coaster\'s brake', () => square('bar', 0.075, 1.19), 0.0375], ['a hall\'s pull', () => bar('bar', 0.079, 0.6, 8), 0.079], ['a dinner lift\'s lever', () => square('bar', 0.056, 0.22), 0.028], ['a gondola\'s bar', () => fixture('bar', (m) => m.box('#808080', 0, 0, 0, 0.197, 0.249, 1.07)), 0.125]] as const).map(([what, make, half]): Moves => { const f = make(); return { what, seconds: 1.2, h: (k) => ({ reach: { grip: 'lever', at: at(-0.12, -0.16 - 0.3 * k, -0.62), across: at(1, 0, 0), half, share: 1, done: 0.02 + 0.9 * k, strain: 0.3 } }), holds: (k) => (k > 0.2 ? [{ hand: 'left', thing: 'fixture', digits: FOUR }] : []), fixture: (k) => f(-0.12, -0.16 - 0.3 * k, -0.62, [0, HALF_PI, 0]) } }),
    { what: 'a bar he only tapped at', seconds: 1.4, h: (k) => ({ reach: { grip: 'lever', at: at(-0.12, -0.2, -0.62), across: at(1, 0, 0), half: 0.0375, share: 1, done: null, strain: 0.6 * (1 - k), tries: { grip: 1 - Math.min(1, k * 1.8), slip: Math.min(1, k * 1.8), pull: 0 } } }), fixture: ((f) => () => f(-0.12, -0.2, -0.62, [0, HALF_PI, 0]))(square('bar', 0.075, 1.19)) },
    { what: 'the tunnel door\'s wheel', seconds: 3, h: (k) => ({ gun: null, reach: { grip: 'wheel', at: at(0.02, -0.05, -0.62), across: at(1, 0, 0), rim: 0.3065, half: 0.0245, share: 1, done: 0.05 + 0.6 * k, strain: 0.5 } }), holds: (k) => ((0.05 + 0.6 * k) * 6 % 1 < 0.68 && (0.05 + 0.6 * k) * 6 % 1 > 0.05 ? [{ hand: 'left', thing: 'fixture', digits: FOUR }] : []), fixture: ((f) => () => f(0.02, -0.05, -0.62))(ring('rim', 0.3065, 0.0305, 0.049, 16)) },
    { what: 'a crank', seconds: 2, h: (k) => ({ reach: { grip: 'crank', at: at(-0.1 + 0.13 * Math.sin(tau * k), -0.12 + 0.13 * Math.cos(tau * k), -0.6), across: at(0, 0, 1), half: 0.039, share: 1, done: k, strain: 0.5 } }), holds: held('left', 'fixture', ALL), fixture: ((f) => (k: number) => f(-0.1 + 0.13 * Math.sin(tau * k), -0.12 + 0.13 * Math.cos(tau * k), -0.6))(bar('handle', 0.039, 0.12, 9)) },
    { what: 'the rail of the well', still: true, seconds: 2, h: () => ({ reach: { grip: 'crank', at: at(-0.345, -0.14, -0.632), across: at(0, 1, 0), half: 0.0225, share: 1, done: 0, strain: 0.25 } }), holds: held('left', 'fixture', ALL), fixture: ((f) => () => f(-0.345, -0.14, -0.632, [HALF_PI, 0.5, 0]))(square('rail', 0.045, 1.4)) },
    { what: 'a door\'s plate', seconds: 1, h: (k) => ({ reach: { grip: 'push', at: at(-0.05, -0.05, -0.52 - 0.05 * k), share: 1, done: 0.1 + 0.8 * k, strain: 0.3 } }), holds: held('left', 'fixture', FOUR), fixture: ((f) => (k: number) => f(-0.05, -0.05, -0.52 - 0.05 * k - 0.02))(fixture('plate', (m) => m.box('#808080', 0, 0, 0, 0.34, 0.5, 0.04))) },
  ],
  hold: [
    { what: 'a jeep\'s wheel', still: true, seconds: 2, h: () => ({ gun: null, wheel: { left: at(-0.168, -0.246, -0.4837), right: at(0.168, -0.246, -0.4837), share: 1, key: false, half: 0.017, ways: JEEP_WAYS } }), holds: () => [{ hand: 'left', thing: 'fixture', digits: FOUR }, { hand: 'right', thing: 'fixture', digits: FOUR }], fixture: ((f) => () => f(0, -0.34, -0.5 + 0.07, [-0.52, 0, 0]))(ring('rim', 0.2, 0.0185, 0.03, 18)) },
    { what: 'a trolley\'s bar', still: true, seconds: 2, h: () => ({ gun: null, wheel: { left: at(-0.24, -0.3, -0.52), right: at(0.24, -0.3, -0.52), share: 1, key: false, half: 0.046 } }), holds: () => [{ hand: 'left', thing: 'fixture', digits: FOUR }, { hand: 'right', thing: 'fixture', digits: FOUR }], fixture: ((f) => () => f(0, -0.3, -0.52, [0, HALF_PI, 0]))(bar('bar', 0.046, 0.65)) },
    { what: 'the bar over his knees', still: true, seconds: 2, h: () => ({ gun: null, wheel: { left: at(-0.2, -0.3, -0.5), right: at(0.2, -0.3, -0.5), share: 1, key: false, half: 0.0375 } }), holds: () => [{ hand: 'left', thing: 'fixture', digits: FOUR }, { hand: 'right', thing: 'fixture', digits: FOUR }], fixture: ((f) => () => f(0, -0.3, -0.5, [0, HALF_PI, 0]))(square('bar', 0.075, 0.7)) },
  ],
}

export function measure(kind: string, every: number | null): Row[] {
  if (kind in FROM) return loading(kind, every)
  const balls = { left: ballsOf(-1), right: ballsOf(1) }
  return MOVES[kind]!.flatMap(({ what, seconds, still, h, holds, fixture: stands }) => {
    const steps = still === true ? 10 : Math.round(seconds * 60)
    const rig = createHands(lookStock('breach')), root = rig.root as Group
    let there: Group | null = null
    // Come to where it begins.
    rig.pose({ ...REST, ...h(0) })
    for (let i = 0; i < 40; i++) rig.pose({ ...REST, ...h(0) }, 0.1)
    const rows = follow(kind, what, root, balls, (i) => {
      if (i > steps) return null
      const k = i / steps
      rig.pose({ ...REST, seconds: 3 + k * seconds, ...h(k) }, seconds / steps)
      if (stands !== undefined) { if (there !== null) root.remove(there); there = stands(k); root.add(there) }
      return { at: k.toFixed(2), holds: holds?.(k) ?? [] }
    }, every)
    rig.dispose()
    return rows
  })
}
