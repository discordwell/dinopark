import { CROSS, SIGN_INK, cutsTheFog, selectFrontage, stationFronts } from '../frontage.ts'
import { brassRack } from '../brass.ts'
import type { Light } from '../press.ts'
import { typeset } from '../lettering.ts'
import { armoury } from '../armoury.ts'
import { dutyPhoto } from '../duty.ts'
import { feedCable } from '../power.ts'
import {
  define,
  Cut,
  type V,
  PI,
  ink,
  sea,
  glass,
  blue,
  paper,
  cream,
  gold,
  red,
  tile,
  instance,
  course,
  light,
  lettering,
  shells,
} from '../kit.ts'

function shield(m: Cut, size: number) {
  m.at(
    [0, 0, 0],
    0,
    () => {
      for (const [r, z, col] of [
        [1, 0, paper],
        [0.91, 0.01, gold],
        [0.78, 0.02, ink],
      ] as const) {
        const p = (x: number, y: number): V => [x * r, y * r, z]
        m.quad(col, p(-0.78, 0.72), p(0, 1), p(0.78, 0.72), p(0.66, -0.31))
        m.tri(col, p(-0.78, 0.72), p(0.66, -0.31), p(-0.66, -0.31))
        m.tri(col, p(-0.66, -0.31), p(0.66, -0.31), p(0, -1))
      }
      const point = (i: number): V => {
        const r = i % 2 ? 0.23 : 0.52
        return [Math.sin((i * PI) / 5) * r, 0.07 + Math.cos((i * PI) / 5) * r, 0.034]
      }
      for (let i = 0; i < 10; i++) m.tri(gold, [0, 0.07, 0.034], point(i), point(i + 1))
    },
    size,
  )
}

function lampAt(t: number): V {
  const phase = 2 * PI * (t - .5) / 5
  return [.85 - 1.04 * Math.cos(phase), 1.99 + .088 * Math.sin(phase * 4) - .034 * Math.cos(phase * 7), 1.72]
}

/** The page of the watch's log on the bench, in the variant's thousands (STATION_ROOM.log in src/core/data/look.ts). */
const LOG = 1000
/**
 * What the watch wrote, an hour a line. A page lies on one hut in a night and on no other ("the cold went out of it", playtest far-2, 750, who met the first one twice);
 * the rest of the huts have a bare pad. The notice's type has no j, k, v, x or z, and no figures (lettering.ts).
 */
const LOGS: readonly (readonly string[])[] = [
  ['all quiet', 'all quiet', 'rain', 'no answer'],
  ['tea on', 'who is it', 'tea on', 'gone cold'],
  ['nine in', 'nine in', 'eight in', 'not again'],
  ['relief due', 'relief due', 'relief', 'still me'],
  ['two out', 'two out', 'one home', 'lamp on'],
  ['dog up', 'dog up', 'dog', 'quiet now'],
  ['gate shut', 'gate shut', 'not by me', 'listening'],
  ['rang home', 'rang home', 'line dead', 'rang home'],
  ['car by', 'car by', 'car again', 'empty'],
  ['heard it', 'heard it', 'bo went', 'heard it'],
  ['lights far', 'lights far', 'lights', 'nearer'],
  ['rain', 'rain', 'rain', 'not rain'],
]

/** Of a brass variant: rounds are held and none is shown (2026-12-23, STATION_HOLDS in src/core/view/ownHands.ts). */
const HOLDS = 17
/** R333: a brass variant this much higher has a dressing in its first-aid box (STATION_ROOM.aid). */
const AID = 96
/** The rounds on the rack of a brass variant (100 and up, 24 to a shelf of the armoury), HOLDS among them; undefined for the others. */
function roundsOf(shown: number): number | undefined {
  const member = shown % LOG
  const count = (member - 100) % 24
  return member >= 100 && member < 100 + 2 * AID && count <= HOLDS ? count : undefined
}
const aidOf = (member: number): boolean => member % LOG >= 100 + AID && roundsOf(member) !== undefined

export default define('station.security', (press, member) => {
  const log = member >= LOG ? Math.floor(member / LOG) : 1
  member %= LOG
  // Look, round fourteen (stranger J walked into a dead station through its open door and found nothing): at night a
  // station without power is dark with its door shut; variants from 48 (STATION_ROOM.open) swing that door open, as
  // the view asks while you stand at it, so you are never drawn walking through it.
  // Brass on the rack (100 and up, the night-core art) is told first: those numbers are not an open door.
  const aid = press.night && aidOf(member)
  const group = Math.floor((member-100)%AID/24)
  const rounds = press.night ? roundsOf(member) : undefined
  const open = rounds === undefined && member >= 48
  if (open) member -= 48
  const certified = rounds !== undefined ? group > 0 : member >= 24 && member < 48
  if (rounds !== undefined) member = 6
  else if (certified) member -= 24
  if (press.night) {
    const shift = (staffed: boolean) => {
      const m = new Cut(press)
      nightShift(m, staffed, false, member, certified, open, rounds, group, aid, log)
      if (!staffed) return m.finish(false)
      const start = m.vertexCount
      stationFronts(m, rounds === 0, aid)
      const room = m.finish(false)
      selectFrontage(room, press, start, 34)
      cutsTheFog(room, start)
      return room
    }
    const m = new Cut(press)
    nightShift(m, false, true, 0, certified)
    const start = m.vertexCount
    m.at([0, 1.99, 0], 0, () => handLamp(m))
    const unpowered = m.finish(false)
    // Keep the lamp behind the grille in the room's one draw. Seek from
    // the original vertices, including after restoring a save or a shift.
    const p = unpowered.geometry.getAttribute('position')
    const original = p.array.slice(start * 3)
    return shells({ empty: shift(false), staffed: shift(true), unpowered }, { unpowered: 5 }, (clip, t) => {
      if (clip !== 'unpowered') return
      const [x,y] = lampAt(t)
      for (let i = start; i < p.count; i++) {
        const j = (i - start) * 3
        p.setXY(i, x + original[j]!, y - 1.99 + original[j + 1]!)
      }
      p.needsUpdate = true
    })
  }
  const m = new Cut(press)
  course(m, ink, 0, 0.17, 6.85, 5.12, 0.52)
  course(m, paper, 0.17, 0.12, 6.78, 5.04, 0.52)
  // Leave an actual room behind the front counter and keep a clear route past it.
  m.box(sea, 0, 1.69, -1.94, 6.03, 2.85, 0.24)
  for (const s of [-1, 1]) {
    m.at([s * 2.91, 0, 0], (s * PI) / 2, () => {
      m.box(paper, 0, 1.67, 0, 3.95, 2.82, 0.26)
      m.box(glass, 0, 0.82, 0, 4.05, 0.9, 0.31)
      m.panel(ink, 0, 1.97, 0.16, 3.17, 1.11)
      m.panel(blue, 0, 2.28, 0.18, 3.09, 0.22)
      for (let j = -2; j <= 2; j++) m.box(sea, 0.61 * j, 1.99, 0.2, 0.069, 1.16, 0.12)
      m.at([0, 1.94, 0.29], 0, () => shield(m, 0.81))
      for (let i = -1; i <= 1; i++) m.panel(gold, 0, 0.64 + i * 0.14, 0.17, 3.9, 0.075)
    })
    m.box(sea, s * 2.87, 1.66, 1.96, 0.43, 2.79, 0.54)
    m.box(gold, s * 2.87, 1.7, 2.26, 0.19, 2.14, 0.12)
  }
  m.box(paper, -1.04, 1.67, 1.81, 0.3, 2.82, 0.48)
  m.box(glass, 0.85, 0.82, 1.81, 3.74, 1.08, 0.46)
  m.box(gold, 0.85, 1.28, 1.99, 3.77, 0.16, 0.57)
  m.box(ink, 0.85, 1.39, 1.98, 3.82, 0.11, 0.62)
  m.box(ink, 0.85, 2.02, 1.73, 3.62, 1.36, 0.18)
  m.surface = tile.enamel
  m.panel(blue, 0.85, 2.04, 1.84, 3.46, 1.17)
  m.surface = tile.enamel
  for (let j = -2; j <= 2; j++) m.box(ink, 0.85 + j * 0.61, 2.03, 1.93, 0.051, 1.21, 0.13)
  for (let j = 0; j < 3; j++) m.box(sea, 0.85, 2.54 - j * 0.13, 1.99, 3.5, 0.052, 0.09)
  m.box(ink, 1.68, 1.66, 2, 0.51, 0.45, 0.22)
  m.beam(ink, [1.84, 1.8, 2], [1.91, 2.23, 2], 0.047)
  m.panel(red, 1.67, 1.75, 2.12, 0.3, 0.061)
  m.at([-2.64, 0, 1.86], 0, () => {
    m.box(ink, 0.74, 1.5, 0, 1.48, 2.48, 0.14)
    m.panel(sea, 0.74, 1.47, 0.09, 1.35, 2.25)
    m.panel(glass, 0.74, 1.95, 0.1, 1.17, 0.85)
    m.box(gold, 0.74, 1.32, 0.14, 1.18, 0.085, 0.12)
    m.at([0.74, 0.87, 0.11], 0, () => shield(m, 0.32))
  })
  {
    // Team helmets stay on the ready rack until the detail is dispatched.
    for (const x of [0.39, 1.03]) {
      m.post(gold, x, 1.53, 2.07, 0.24, 0.13, 0.22, 7)
      m.post(ink, x, 1.67, 2.07, 0.22, 0.16, 0.14, 7)
      m.panel(paper, x, 1.66, 2.29, 0.092, 0.069)
    }
    // Short-wave aerials on the dispatch counter.
    for (let i = 0; i < 3; i++) {
      const x = i * 0.28 - 0.48
      m.box(ink, x, 1.59, 2.14, 0.2, 0.32, 0.15)
      m.box(gold, x, 1.66, 2.23, 0.13, 0.072, 0.03)
      m.box(ink, x + 0.049, 1.89, 2.14, 0.043, 0.31, 0.043)
    }
  }
  course(m, ink, 2.72, 0.48, 6.49, 4.65, 0.34)
  course(m, gold, 3.2, 0.18, 6.84, 5.09, 0.41)
  course(m, sea, 3.38, 0.17, 6.77, 5.02, 0.38)
  m.box(ink, 0, 2.934, 2.395, 5.38, 0.73, 0.29)
  m.surface = tile.cap
  lettering(m, certified ? 'ARMOURY' : 'SECURITY', 0, 2.93, 2.554, 4.77, 0.473)
  m.surface = tile.enamel
  light(m, [-1.87, 2.55, 2.41], 1.04, 0.081)
  if (certified) {
    armoury(m)
    m.shadowShape((a) => {
      a.box(ink, 0, 1.56, 0, 6.14, 3.12, 4.12)
      a.box(ink, 0, 4.07, 0, 6.74, 1.38, 4.86)
    })
    return instance(m.finish(), { empty: 1, staffed: 1, unpowered: 5 })
  }
  // Shallow sloping enamel roof tips the large badge up towards the map camera.
  m.at(
    [0, 3.78, 0],
    0,
    () => {
      // Map livery. Leave the catalogue and the indoor portrait studies alone.
      m.box(member === 12 ? blue : glass, 0, 0, 0, 6.26, 0.18, 4.42)
      m.at([0, 0.115, 0], 0, () => shield(m, 2.09), 1, 0, -PI / 2)
      for (const s of [-1, 1])
        for (let i = -1; i <= 1; i++) m.box(i ? gold : paper, s * 2.27, 0.115, i * 0.39, 1.36, 0.03, 0.19)
    },
    1,
    0,
    0.16,
  )
  m.box(ink, 0, 3.74, -2.07, 6.2, 0.66, 0.19)
  for (const s of [-1, 1]) {
    m.tri(sea, [s * 3.121, 3.5, -2.15], [s * 3.121, 4.08, -2.15], [s * 3.121, 3.5, 2.04])
    m.post(ink, s * 2.62, 3.97, -1.46, 0.31, 0.39)
    m.post(s < 0 ? red : blue, s * 2.62, 4.34, -1.46, 0.27, 0.4, 0.2)
    if (s < 0) m.post(ink, s * 2.62, 4.73, -1.46, 0.046, 0.55, 0.028)
  }
  m.shadowShape((a) => {
    a.box(ink, 0, 1.89, 0, 6.56, 3.78, 4.82)
    a.box(ink, 0, 4, -2, 6.11, 0.23, 0.22)
  })
  return instance(m.finish(), { empty: 1, staffed: 1, unpowered: 5 })
}, (clip, t, variant): Light[] => {
  if (clip === 'unpowered') return [[...lampAt(t), 1.45, undefined, 'torch']]
  if (clip !== 'staffed') return []
  // R226, R333: with an empty rack no warm light; a dressing in its box has the lamp over the door and the one over the box, cold.
  const lit = roundsOf(variant) !== 0, aid = aidOf(variant)
  return [
    ...(aid ? [[-1.87, 2.47, 2.63, 3, undefined, 'cold'], [-1.9, 2.05, -1.25, 1.7, undefined, 'cold']] satisfies Light[] : []),
    ...(lit && !aid ? [[-1.87, 2.47, 2.63, 3.6, undefined, 'sodium']] satisfies Light[] : []),
    ...(lit ? [[0.85, 2.04, 2.19, 1.12, 'staffed'], [-1.36, 2.41, -.99, 2.18, undefined, 'sodium']] satisfies Light[] : []),
  ]
})

/**
 * R333: the first-aid box on the back wall, straight in from the doorway (AID.box, src/core/data/breach.ts): white, its cross on the lid, its own small lamp over
 * it. Its dressing used, or never there, the lid hangs open on an empty shelf and the lamp is out.
 */
function aidBox(m: Cut, full: boolean) {
  m.at([-1.9, 1.5, -1.78], 0, () => {
    m.surface = tile.enamel
    m.box(ink, 0, .5, .06, .5, .07, .14)
    m.surface = full ? tile.lit : tile.leaflet
    m.panel(full ? SIGN_INK.aid : '#2b3334', 0, .455, .14, .4, .05)
    m.surface = tile.leaflet
    if (full) {
      m.box('#cfd8d0', 0, 0, .1, .74, .62, .2)
      m.panel('#e9f2ea', 0, 0, .205, .66, .54)
      m.panel(CROSS, 0, 0, .21, .4, .12)
      m.panel(CROSS, 0, 0, .21, .12, .4)
      m.box(ink, .33, 0, .21, .05, .13, .04)
    } else {
      m.box('#6d7672', 0, 0, .03, .74, .62, .05)
      for (const s of [-1, 1]) m.box('#6d7672', s * .355, 0, .1, .03, .62, .2)
      for (const y of [-.295, .02, .295]) m.box('#6d7672', 0, y, .1, .74, .03, .2)
      m.panel('#141c1e', 0, 0, .06, .68, .56)
      // The lid, back on its hinge against the wall; a strip of what was wound off it.
      m.at([-.37, 0, .2], 2.6, () => {
        // Its cross is on the side that hangs to the wall: seen from the door it promised a dressing (day-4, 6957, 336: "Swore").
        m.box('#89928c', .35, 0, 0, .7, .6, .03)
      }, 1, .06)
      m.box('#b9b3a2', .12, -.255, .13, .2, .05, .1)
    }
    m.surface = tile.enamel
  })
}

// Recessed rack under the lamp, square to the open door. Broadside profiles
// keep the stock, magazine and long sight line apart in a few dozen pixels.
const black = '#081018'
function rack(m: Cut, stocked: boolean) {
  m.panel(ink, 0, 1.54, .11, 2.13, 1.58)
  // Stamp the back of the rack as well. In first person the open
  // cradle can fill the whole print between two rows of rifles.
  m.surface = tile.security
  m.quad('#647373', [-.99,.83,.12], [.99,.83,.12], [.99,2.25,.12], [-.99,2.25,.12], [0,0,1024,1024])
  m.surface = tile.leaflet
  for (const s of [-1, 1]) {
    m.panel(sea, s * .52, 1.54, .14, .08, 1.38)
    m.panel(black, 0, 1.54 + s * .71, .14, 2, .055)
  }
  // Keep one empty cradle visible in the light on the way inside.
  // Both sets of pegs stay in place after the handoff.
  for (const x of [-.52, .52]) {
    m.panel(black, x, 1.44, .16, .17, .064)
    m.panel(black, x + .07, 1.49, .16, .04, .12)
  }
  if (stocked) rifle(m, 0, 2.016, .2, 1.14)
  for (const x of [-.52, .52]) m.panel(gold, x, 1.92, .216, .13, .053)
  m.surface = tile.lit
  m.panel(paper, 0, 2.43, .19, 1.76, .088)
  m.surface = tile.enamel
}

// The last loan rifle rests broadside on two pegs inside the service
// window. Repeat its shadow in the frosted returns opposite the cap.
function rifle(m: Cut, x: number, y: number, z: number, scale = 1) {
  m.at([x,y,z], 0, () => {
    m.surface = tile.enamel
    m.quad(black, [-.75,-.16,0], [-.37,-.03,0], [-.26,.11,0], [-.75,.11,0])
    m.panel(black, -.075, .055, 0, .73, .185)
    m.panel(black, .484, .083, 0, .546, .091)
    m.panel(black, .665, .145, 0, .06, .143)
    m.panel(black, -.102, .206, 0, .344, .093)
    m.panel(black, -.158, .145, 0, .082, .092)
    m.at([.036,-.132,0], 0, () => m.panel(black, 0, 0, 0, .151, .267), 1, .27)
    m.at([-.244,-.12,0], 0, () => m.panel(black, 0, 0, 0, .082, .195), 1, -.41)
  }, scale)
}

function locker(m: Cut) {
  m.surface = tile.leaflet
  m.box(sea, 0, 1.39, 0, 1.17, 2.17, .48)
  m.panel(black, 0, 1.39, .25, 1, 1.97)
  for (const y of [.57, 2]) m.box(blue, 0, y, .3, 1, .036, .15)
  // Bare hanger and the open, vented door, off level on the bottom hinge.
  m.panel(paper, 0, 1.94, .27, .031, .12)
  for (const s of [-1, 1]) m.at([s * .16, 1.8, .27], 0, () => m.panel(paper, 0, 0, 0, .39, .036), 1, -s * .49)
  m.panel(paper, 0, 1.71, .27, .65, .035)
  m.at([.55, 1.38, .27], -1.09, () => {
    m.box(ink, .51, 0, 0, 1.02, 2.12, .09)
    m.panel('#899391', .51, 0, .052, .92, 1.98)
    for (let i = 0; i < 4; i++) m.panel(black, .51, .81 - .099 * i, .063, .63, .045)
    m.box(black, .85, -.09, .076, .082, .28, .1)
  }, 1, -.09)
  m.surface = tile.enamel
}

function sentry(m: Cut) {
  // A hand up to the earpiece. Leave light between cap and shoulder.
  m.at([.167, .29, 1.314], -.23, () => {
    for (const s of [-1, 1]) {
      m.lathe(black, [[0, .129, .139, s * .14], [.91, .14, .144, s * .14]], 4, false)
      m.beam(ink, [s * .26, 1.39, 0], [s * .39, 1.13, .14], .166)
    }
    m.beam(black, [-.39, 1.13, .14], [-.18, 1.22, .36], .14)
    m.beam(black, [.39, 1.13, .14], [.246, 1.64, .105], .135)
    m.lathe(black, [[.81, .25, .18], [1.36, .37, .21], [1.47, .14, .12]], 6)
    m.lathe('#795941', [[1.41, .095, .09], [1.608, .164, .16, 0, .038], [1.834, .176, .164]], 6)
    m.panel(ink, 0, 1.86, .2, .417, .127)
    m.box(black, 0, 1.79, .181, .421, .042, .31)
    for (const s of [-1, 1]) {
      m.panel(black, .076 * s, 1.706, .205, .104, .04)
      m.panel('#b9ad91', .076 * s, 1.7, .209, .067, .019)
      m.panel(black, .076 * s - .004, 1.7, .212, .035, .023)
      m.tri(s < 0 ? '#a07e61' : '#533a2f', [0, 1.71, .203], [s * .032, 1.616, .196], [0, 1.625, .248])
      m.quad(sea, [s * .13, 1.479, .132], [s * .25, 1.42, .127], [s * .125, 1.308, .223], [0, 1.326, .22])
    }
    m.panel(black, 0, 1.563, .182, .107, .017)
    m.quad('#886748', [.179, 1.59, .146], [.314, 1.62, .157], [.257, 1.754, .157], [.169, 1.739, .134])
    m.panel(black, .195, 1.704, .166, .062, .156)
    m.surface = tile.leaflet
    m.panel(paper, 0, 1.86, .207, .088, .063)
    m.panel(gold, -.155, 1.26, .218, .087, .103)
    m.surface = tile.enamel
  }, [1.09, 1.085, 1])
}

// The side and back windows are frosted, with the cap and bent arm
// projected onto the glass. The open front has the person in the round.
function profile(m: Cut, x: number, z: number, sign: number) {
  m.at([x, 1.98, z], 0, () => {
    m.surface = tile.leaflet
    m.quad(black, [-.476, -.534, 0], [-.316, -.201, 0], [.21, -.161, 0], [.439, -.534, 0])
    m.panel(black, -.059, -.118, 0, .183, .239)
    m.quad(black, [-.24, .2, 0], [.141, .2, 0], [.11, -.089, 0], [-.138, -.035, 0])
    m.panel(black, -.048, .248, 0, .427, .117)
    m.panel(black, .16, .191, 0, .335, .059)
    m.tri(black, [.12, .171, 0], [.185, .064, 0], [.1, .055, 0])
    m.quad(black, [.317, -.406, 0], [.198, -.003, 0], [.281, .047, 0], [.473, -.29, 0])
    m.surface = tile.enamel
  }, [sign, 1, 1])
}

function dispatch(m: Cut, member: number, log: number) {
  m.surface = tile.leaflet
  // The dispatch bench, blotter and the radio from the day counter.
  m.panel(ink, 1.009, .678, -1.02, 2.41, .784)
  for (const s of [-1, 1]) m.at([1.009 + s * 1.205, .678, -1.36], PI / 2, () =>
    m.panel(ink, 0, 0, 0, .68, .784))
  m.box(cream, 1.009, 1.114, -1.32, 2.55, .111, .912)
  m.at([1.55, 1.179, -1.28], -.22, () => {
    m.panel(ink, 0, 0, 0, .727, .59)
    m.panel(paper, 0, .024, .004, .446, .483)
    // The watch's log, an hour a line (three bars until 2026-12-23: playtest two-4 leaned over it to read it).
    const page = LOGS[log - 1]
    if (page !== undefined) typeset(m, page, 0, .024, .008, .4, .42)
    m.surface = tile.leaflet
  }, 1, 0, -PI / 2)
  m.at([.401, 1.17, -1.22], -.28, () => {
    m.box(ink, 0, .224, 0, .756, .448, .307)
    m.panel(black, 0, .224, .156, .709, .394)
    for (let i = 0; i < 5; i++) m.panel(medium, -.163, .113 + i * .053, .163, .286, .02)
    m.surface = tile.lit
    m.panel(cream, .16, .297, .166, .246, .089)
    m.surface = tile.leaflet
    m.panel(black, .181, .297, .174, .023, .101)
    for (const x of [.095, .227]) m.panel(paper, x, .121, .165, .074, .073)
    m.quad(black, [-.284, .45, 0], [-.252, .45, 0], [-.384, 1.049, 0], [-.416, 1.049, 0])
    m.panel(black, .178, .493, 0, .131, .092)
  })
  // A single pinned duty photograph, facing across the room.
  m.at([-2.735, 1.777, -.5], PI / 2, () => {
    m.panel(ink, 0, 0, 0, 1.271, 1.034)
    m.panel('#847263', 0, 0, .01, 1.192, .964)
    m.panel(paper, .308, .022, .025, .433, .667)
    for (let i = 0; i < 6; i++) m.panel(ink, .3, .227 - i * .082, .031, i === 4 ? .217 : .312, .027)
    m.at([-.233, .031, .025], 0, () => {
      m.panel(paper, 0, 0, 0, .581, .729)
      m.label(dutyPhoto(member), 0, .028, .008, .548, .548, true)
      m.panel(ink, 0, -.294, .011, .264, .039)
      m.panel(red, 0, .345, .015, .082, .061)
    }, 1, -.069)
  })
  m.surface = tile.enamel
}

// Negative U marks a frosted side light. The shield runs across its
// bottom rail, leaving the upper pane clear for the figure inside.
// `dark` (R216, the coordinating session's, 2026-12-21): the pane of a station whose rack is empty, no light behind it.
function frosted(m: Cut, x: number, y: number, z: number, w: number, h: number, dark = false) {
  const a = x - w/2, b = x + w/2, top = y + h/2, bottom = y - h/2
  if (dark) {
    m.surface = tile.leaflet
    m.quad('#0b171e', [a,bottom,z], [b,bottom,z], [b,top,z], [a,top,z])
    m.surface = tile.enamel
    return
  }
  m.surface = tile.security
  m.quad(medium, [a,bottom,z], [b,bottom,z], [b,top,z], [a,top,z], [-1024,0,1024,1024])
  m.surface = tile.enamel
}

function nightShift(m: Cut, staffed: boolean, waiting = false, member = 0, certified = false, open = false, rounds?: number, group = 0, aid = false, log = 1) {
  // 6 + the member's index spans the first visit after the handoff.
  // Keep the work lights and portrait until the player steps outside.
  const onWatch = member < 6 || (member >= 12 && member < 18)
  const stocked = member < 6 || (member >= 18 && member < 24)
  course(m, ink, 0, .29, 6.85, 5.12, .52, 'top')
  m.surface = tile.security
  m.box(sea, 0, 1.69, -1.94, 6.03, 2.85, .24)
  // 534 (far-11, 2026-12-27): whose hut it is stands on it outside. Within, the wall is its own bare metal.
  m.surface = tile.enamel
  m.panel(sea, 0, 1.69, -1.812, 5.56, 2.85)
  if (staffed) {
    for (const x of [-1, 1]) frosted(m, x, 2.04, -2.08, 1.77, 1.08, rounds === 0)
    if (onWatch) profile(m, .95, -2.094, 1)
    if (stocked) rifle(m, -1, 2.21, -2.098)
  }
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.at([s * 2.91, 0, 0], s * PI / 2, () => {
      m.surface = tile.security
      m.box('#69767a', 0, 1.67, 0, 3.95, 2.82, .26)
      m.surface = tile.enamel
      m.panel('#69767a', 0, 1.67, -.136, 3.7, 2.82)
      if (!waiting && !staffed) for (const side of [-1, 1]) {
        m.panel(ink, 0, .79, side * .14, 3.92, .94)
        for (const x of [-1.32, 0, 1.32]) {
          m.panel(black, x, 1.55, side * .15, .046, 2.43)
          if (side < 0) {
            for (const y of [1.48, 1.82]) {
              m.panel(black, x, y, -.164, .44, .116)
              for (const d of [-1, 1]) m.panel(paper, x + d * .159, y, -.174, .068, .068)
            }
          }
          for (const h of [1.31, 1.97]) m.panel(paper, x + .092, h, side * .16, .075, .075)
        }
      }
      m.panel(ink, 0, 1.98, .17, 3.44, 1.19)
      if (staffed) {
        for (const d of [-1, 1]) frosted(m, d * .87, 1.98, .19, 1.49, 1.03, rounds === 0)
        if (onWatch) profile(m, -s * .92, .2, -s)
        if (stocked) rifle(m, s * .87, 2.17, .21, .91)
      } else shutters(m, 0, .19)
      m.surface = tile.leaflet
      m.at([0, staffed ? 1.19 : 1.94, .26], 0, () => shield(m, staffed ? .43 : .72))
      m.surface = tile.enamel
    })
    m.box(sea, s * 2.87, 1.66, 1.96, .43, 2.79, .54)
  }
  m.box(medium, -1.04, 1.67, 1.81, .3, 2.82, .48)
  const sill = staffed ? .26 : 0
  m.box(sea, .85, .82-sill/2, 1.81, 3.74, 1.08-sill, .46)
  m.box(paper, .85, 1.34-sill, 1.99, 3.77, .12, .57)
  m.box(ink, .85, 1.43-sill, 1.98, 3.82, .09, .62)
  m.surface = tile.leaflet
  m.at([.85, .87-sill/2, 2.05], 0, () => shield(m, staffed ? .3 : .41))
  if (waiting) grille(m)
  else m.at([-2.64, 0, 1.86], staffed || open ? 1.52 : 0, () => {
    m.box(ink, .74, 1.5, 0, 1.48, 2.48, .14)
    m.panel(sea, .74, 1.47, .09, 1.35, 2.25)
    m.panel(black, .74, 1.95, .11, 1.17, .85)
    m.panel(gold, .74, 1.32, .2, 1.18, .085)
  })
  m.surface = tile.enamel
  if (staffed && rounds !== undefined) aidBox(m, aid)
  if (staffed && rounds !== undefined) {
    brassRack(m, rounds === HOLDS ? 0 : rounds, group, rounds > 0)
    dispatch(m, member, log)
  } else if (staffed) {
    // Keep a person-width of clear light behind the cap, also at a
    // slant from the walk. The backs face the desk and stay dark.
    for (const x of [-.013, 1.806]) {
      m.surface = tile.lit
      m.panel('#add6be', x, 1.954, .982, 1.766, 1.51)
      m.surface = tile.enamel
      m.panel(ink, x, 1.954, .964, 1.78, 1.52)
    }
    m.panel(ink, .9, 1.97, 1.89, .094, 1.55)
    if (onWatch) sentry(m)
    for (const x of [1.294, 2.25]) {
      m.surface = tile.leaflet
      m.panel(ink, x, 1.89, 1.487, .147, .085)
      m.panel(gold, x, 1.949, 1.51, .073, .136)
    }
    if (stocked) rifle(m, 1.785, 1.943, 1.496, 1.055)
    dispatch(m, member, log)
    m.at([-1.42, 0, -1.68], 0, () => rack(m, stocked))
  } else if (waiting) {
    m.panel(black, .85, 2.04, 1.61, 3.64, 1.33)
    m.surface = tile.shutter
    for (let i = 0; i < 6; i++) m.panel('#849083', .85, 1.55 + .203 * i, 1.85, 3.61, .122)
    m.surface = tile.leaflet
    for (const x of [-.86, .85, 2.57]) m.panel(ink, x, 2.04, 1.9, .09, 1.2)
    serviceInlet(m)
  } else {
    m.box(ink, .85, 2.02, 1.73, 3.62, 1.36, .18)
    shutters(m, .85, 1.84)
    m.at([-1.79, 0, -1.56], 0, () => locker(m))
    for (const s of [-1, 1]) m.box(ink, 1.2 + s * .96, .53, -1.24, .132, .48, .58)
    m.surface = tile.leaflet
    for (const z of [-1.49, -1.18, -.87]) m.box(medium, 1.17, .8, z, 2.61, .102, .27)
    for (const y of [1.15, 1.44]) m.box(medium, 1.17, y, -1.56, 2.61, .2, .081)
    m.surface = tile.enamel
  }
  course(m, ink, 2.72, .48, 6.49, 4.65, .34, 'bottom')
  course(m, gold, 3.2, .18, 6.84, 5.09, .41, 'top')
  m.panel(ink, 0, 2.934, 2.54, 5.38, .73)
  // R226 (the coordinating session's, 2026-12-22): a station with no rounds is dark but for the shields' crosses.
  const lit = staffed && rounds !== 0
  m.surface = lit ? tile.cap : certified ? tile.kerb : tile.enamel
  lettering(m, certified ? 'ARMOURY' : 'SECURITY', 0, 2.93, 2.554, 4.77, .473)
  m.surface = tile.enamel
  if (staffed) {
    m.surface = lit || aid ? tile.counterSign : tile.leaflet
    m.panel(aid ? SIGN_INK.aid : lit ? '#ffe9af' : '#3a4648', -1.87, 2.55, 2.45, 1.34, .15)
    // A strip of amber enamel under the two signs (R333): rounds, a dressing, each lit while it is there. R226: on all four sides, as from
    // afar (stationFronts, SIGNS); the two ends had none near, so a sign seen across the park was gone when you came to it.
    for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
      const end = i % 2 === 1
      if (end && certified) return
      const z = end ? 3.39 : 2.52
      m.surface = lit ? tile.counterSign : tile.leaflet
      m.panel(lit ? '#ff9d34' : '#5a3a1c', 0, 3.49, z, end ? 4.5 : 6.09, .23)
      const x = end ? 1.1 : 1.5
      for (const s of [-1, 1]) m.panel('#0b1d20', s * x, 3.9, z + .01, 1.96, 1.42)
      m.surface = lit ? tile.counterSign : tile.leaflet
      m.panel(lit ? SIGN_INK.rounds : '#2b3334', -x, 3.9, z + .02, 1.8, 1.26)
      // 578, 612 (two players of three upright ones: "flames"; "not known till I had been there"): one large cartridge on its side: its rim, its case, and its ball with light between. As from afar (frontage.ts).
      const dark = lit ? '#0b171e' : '#161f22', y = 3.9, f = z + .03
      m.panel(dark, -x - .7, y, f, .14, .78)
      m.panel(dark, -x - .6, y, f, .08, .42)
      m.panel(dark, -x - .19, y, f, .76, .64)
      m.quad(dark, [-x + .26, y - .3, f], [-x + .5, y - .26, f], [-x + .5, y + .26, f], [-x + .26, y + .3, f])
      m.quad(dark, [-x + .5, y - .26, f], [-x + .7, y - .14, f], [-x + .7, y + .14, f], [-x + .5, y + .26, f])
      m.tri(dark, [-x + .7, y - .14, f], [-x + .8, y, f], [-x + .7, y + .14, f])
      m.surface = aid ? tile.counterSign : tile.leaflet
      m.panel(aid ? SIGN_INK.aid : '#2b3334', x, 3.9, z + .02, 1.8, 1.26)
      m.panel(aid ? CROSS : '#161f22', x, 3.9, z + .03, 1.02, .3)
      m.panel(aid ? CROSS : '#161f22', x, 3.9, z + .03, .3, 1.02)
    })
    m.surface = tile.enamel
  }
  if (certified) return armoury(m, staffed)
  m.at([0, 3.78, 0], 0, () => m.box(glass, 0, 0, 0, 6.26, .18, 4.42), 1, 0, .16)
  m.panel(ink, 0, 3.74, -2.165, 6.2, .66)
  for (const s of [-1, 1]) {
    m.box(sea, s * 2.62, 4.19, -1.46, .52, .66, .48)
    if (s < 0) m.panel(ink, s * 2.62, 4.73, -1.46, .065, .55)
  }
}

const medium = '#a3b1ad'
function shutters(m: Cut, x: number, z: number) {
  m.surface = tile.shutter
  for (let i = 0; i < 6; i++) m.panel('#495056', x, 1.54 + .184 * i, z, 3.43, .146)
  m.surface = tile.enamel
  m.panel(black, x, 2, z + .02, .11, 1.09)
  m.panel(medium, x, 1.56, z + .03, .24, .12)
}

function grille(m: Cut) {
  // A cap almost touching the bars. The bridge of the nose, eyes and
  // knuckles catch the light from below, the rest stays behind the door.
  m.at([-1.87, 1.85, 1.72], 0, () => {
    m.surface = tile.leaflet
    m.box(ink, 0, -.35, -.18, 1.46, 2.42, .18)
    m.panel(black, 0, 0, -.075, 1.32, .84)
    m.panel('#718083', 0, -.46, .3, 1.38, .085)
    m.panel('#718083', 0, .46, .3, 1.38, .085)
    m.quad('#525f61', [-.4, -.42, 0], [-.35, -.25, 0], [.14, -.14, 0], [.42, -.42, 0])
    const skin = '#bfa180'
    m.surface = tile.enamelRed
    m.lathe((i, j) => j === 0 || i > 0 && i < 6 ? '#947463' : skin,
      [[-.19, .077, .077, 0, .099], [-.064, .153, .13, 0, .064], [.134, .149, .128, 0, .067]], 7)
    for (const s of [-1, 1]) {
      m.at([s * .066, .038, .193], s * .27, () => {
        m.panel(black, 0, .004, 0, .092, .047)
        m.panel('#ccb99d', 0, -.006, .003, .062, .016)
        m.panel(black, -.005 * s, -.006, .006, .023, .025)
      }, 1, s * .16)
      m.tri(s < 0 ? cream : '#896b58', [0, .035, .207], [s * .032, -.051, .2], [0, -.056, .245])
      for (let j = 0; j < 3; j++) m.box(skin, s * .337, -.077 - .049 * j, .306, .108 - .012 * j, .036, .087)
    }
    m.panel(black, 0, -.104, .195, .095, .024)
    m.panel('#957361', 0, -.125, .178, .079, .017)
    for (const s of [-1, 1]) {
      m.tri('#a28167', [s * .134, .037, .078], [s * .171, .041, .078], [s * .147, -.065, .086])
      m.tri('#9da2a4', [s * .153, -.173, .14], [s * .234, -.246, .15], [s * .044, -.351, .087])
      m.quad('#5b605a', [s * .36, -.17, .253], [s * .307, -.17, .253], [s * .315, -.415, .147], [s * .46, -.415, .147])
    }
    m.surface = tile.leaflet
    m.box(ink, 0, .173, .063, .354, .111, .26)
    m.box(black, 0, .115, .178, .39, .032, .184)
    m.panel(paper, 0, .181, .201, .077, .068)
    for (const x of [-.58, -.34, -.14, .14, .34, .58]) {
      m.panel(black, x, 0, .287, .052, .85)
      m.panel('#889397', x + .013, 0, .291, .012, .85)
    }
    for (const s of [-1, 1]) m.panel(black, 0, s * .264, .297, 1.3, .049)
  })
}

function serviceInlet(m: Cut) {
  m.at([2.16, 0, 2.31], 0, () => {
    m.surface = tile.leaflet
    m.box(black, 0, .91, -.099, .77, .82, .38)
    m.panel('#b0baae', 0, .91, .11, .66, .68)
    // Blind cable gland. A bolted cover carries a closed padlock,
    // with neither the lightning plate nor a reset pilot.
    m.panel(ink, 0, .872, .123, .327, .251)
    for (const s of [-1,1]) {
      m.panel(ink, s*.096, 1.045, .123, .056, .185)
      for (const y of [.638,1.17]) m.panel(black, s*.251, y, .123, .048, .048)
    }
    m.panel(ink, 0, 1.13, .123, .24, .05)
    m.panel(cream, 0, .872, .128, .051, .115)
    m.box(ink, 0, .478, .04, .181, .13, .18)
    feedCable(m, [[0, .457, .04], [0, .379, .15], [1.265, .379, .15]])
  })
  m.surface = tile.enamel
}

// A narrow, caged work light. Its two warm bars pass behind the real slots.
// The spill, the handle and the centre of the lit glass all follow lampAt.
function handLamp(m: Cut) {
  m.surface = tile.leaflet
  m.panel(black, 0, 0, 1.67, .34, .53)
  m.panel(gold, 0, -.23, 1.69, .37, .07)
  for (const x of [-.125,.125]) m.panel(cream, x, .29, 1.7, .036, .21)
  m.panel(gold, 0, .38, 1.7, .28, .036)
  m.surface = tile.lit
  for (const x of [-.067,.067]) m.panel('#ffbd5a', x, 0, 1.72, .093, .34)
  m.surface = tile.enamel
}
