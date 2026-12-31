import { Quaternion, Vector3 } from 'three'
import type { Press } from '../ink.ts'
import { BONES, DIGITS, FINGERS, framesOf, type Digit, type DigitAt, type HandPose } from './bones.ts'
import { HAND, SKIN } from './hand.ts'
import { meshOf, type DrawnHand, type HandMesh } from './skin.ts'

type Face = [number, number, number]
type Row = number[]
const { skin, palm, joint, light, nail } = SKIN
const ruddy = '#bd836e', warm = '#bf8c77', shadow = '#9d7465', hollow = '#ac8271', tendon = '#c69f8b'
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const series = <T>(n: number, fn: (i: number) => T) => Array.from({ length: n }, (_, i) => fn(i))

// From the middle of the nail round to the middle of the pad.
const width = [0, .59, .965, 1, .93, .53, 0, -.53, -.93, -1, -.965, -.59]
const depth = [1, .87, .45, -.04, -.53, -.9, -1, -.9, -.53, -.04, .45, .87]

const webHeight = [.135, .16, .20, .285, .377, .401, .39]
const borders = [55, 20.6, -.2, -20.6, -50]
const fullness = [.275, .58, .838]

function draw(): DrawnHand {
  let shaped: HandPose = HAND.rest
  const points: Vector3[] = [], colours: number[] = [], facets: Face[] = []
  const digits = {} as Record<Digit, [number, number]>, balls = {} as Record<Digit, number[]>
  const point = (ink: string) => {
    const rgb = parseInt(ink.slice(1), 16)
    colours.push((rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255)
    return points.push(new Vector3()) - 1
  }
  const face = (a: number, b: number, c: number) => facets.push([a, b, c])
  const quad = (a: number, b: number, c: number, d: number, reverse = false) => {
    if (reverse) { face(a, b, d); face(b, c, d) }
    else { face(a, b, c); face(a, c, d) }
  }
  const band = (a: Row, b: Row, skip = 0, end = a.length) => {
    for (let j = skip; j < end; j++) {
      const next = (j + 1) % a.length
      quad(a[j]!, a[next]!, b[next]!, b[j]!, j >= a.length / 2)
    }
  }

  // The three points at each fork belong to both fingers.
  const forks = series(3, () => [point(hollow), point(joint), point(shadow)])
  function finger(name: Digit, i: number) {
    const thumb = name === 'thumb', size = BONES[name]
    const length = size.long[0] * 1000, tip = size.long[2] * 1000
    const root = size.thick[0] * 1000, pip = size.thick[1] * 1000, dip = size.thick[2] * 1000, end = size.thick[3] * 1000
    const rows = series(15, k => series(12, j => {
      const h = Math.min(j, 12 - j)
      if (k === 0) {
        if (i < 3 && j >= 2 && j <= 4) return forks[i]![j - 2]!
        if (!thumb && i > 0 && j >= 8 && j <= 10) return forks[i - 1]![10 - j]!
      }
      if (k === 4 || k === 8) return point(h >= 5 ? joint : h === 4 ? shadow : h < 2 ? '#ae735e' : ruddy)
      if (k >= 10) {
        if (!h && (k === 11 || k === 12)) return point('#cfa28c')
        if (h <= 1 && k <= 13) return point(k === 13 ? hollow : '#985f50')
        return point(h >= 5 ? (k === 12 ? '#d8a28a' : '#d29d84') : h >= 2 ? ruddy : warm)
      }
      if (h >= 5) return point(k === 0 ? hollow : palm)
      if (h >= 2 && h <= 4) return point(k < 2 && !thumb ? shadow : h === 3 ? hollow : skin)
      return point(k === 3 || k === 5 || k === 7 || k === 9 ? warm : skin)
    }))
    const crests = thumb ? [] : series(2, () => [point('#b88470'), point('#cb957b'), point('#b88470')])
    const start = facets.length
    for (let k = 0; k < 14; k++) {
      if (!thumb && (k === 3 || k === 4)) {
        const a = rows[k]!, b = rows[k + 1]!, top = crests[k - 3]!
        band(a, b, 1, 11)
        band([a[11]!, a[0]!, a[1]!], top, 0, 2)
        band(top, [b[11]!, b[0]!, b[1]!], 0, 2)
        face(a[1]!, b[1]!, top[2]!)
        face(a[11]!, top[0]!, b[11]!)
      } else if (k >= 10 && k < 13) band(rows[k]!, rows[k + 1]!, 1, 11)
      else band(rows[k]!, rows[k + 1]!)
    }
    const cap = point(warm)
    for (let j = 0; j < 12; j++) face(rows[14]![j]!, rows[14]![(j + 1) % 12]!, cap)

    // A short, broad nail with a little of its free edge showing.
    const plate = series(4, k => [
      point(k === 3 ? nail : light),
      k === 1 || k === 2 ? rows[k + 10]![0]! : point(k === 0 ? light : nail),
      point(k === 3 ? nail : light),
    ])
    for (let k = 0; k < 4; k++) {
      const p = plate[k]!, a = rows[k + 10]!
      if (k === 0 || k === 3) {
        const edge = [a[11]!, a[0]!, a[1]!]
        if (k === 0) band(edge, p, 0, 2)
        else band(p, edge, 0, 2)
      }
      if (k < 3) {
        const q = plate[k + 1]!, b = rows[k + 11]!
        band([a[11]!, ...p, a[1]!], [b[11]!, ...q, b[1]!], 0, 4)
      }
    }
    digits[name] = [thumb ? start + 3 * 24 : start, facets.length]
    balls[name] = rows.slice(10, 15).flatMap(row => row.slice(5, 8)).concat(cap)
    const ring = rows.map(row => row.map(id => points[id]!))
    const nailAt = plate.map(row => row.map(id => points[id]!))
    const back = new Vector3(), axis = new Vector3(), centre = new Vector3()
    const twist = new Quaternion()
    const drawFinger = (frame: DigitAt, closed: number, second: number, third: number, roll = 0) => {
      const [a, b, c] = frame.bones
      let side = a.across
      const base = (k: number, along: number, w: number, high: number, low: number, pad = 0) => {
        const line = ring[k]!
        for (let j = 0; j < 12; j++) {
          const z = depth[j]!
          line[j]!.copy(centre).addScaledVector(axis, along + pad * Math.max(0, -z))
            .addScaledVector(side, width[j]! * w).addScaledVector(back, z * (z > 0 ? high : low))
        }
      }
      centre.copy(a.at).multiplyScalar(1000)
      back.copy(a.back)
      axis.copy(a.along)
      if (!thumb) {
        for (let j = 0; j < 12; j++) {
          const h = Math.min(j, 12 - j), z = depth[j]!
          const p = ring[0]![j]!
          const t = length * webHeight[h]!
          const x = root * width[j]!, y = root * z * (z > 0 ? 1.03 : 1.08)
          if (i > 0 && j >= 8 && j <= 10) {
            p.add(centre).addScaledVector(axis, t).addScaledVector(side, x).addScaledVector(back, y).multiplyScalar(.5)
            if (i === 3) p.addScaledVector(axis, -4.55)
            p.x = borders[i]!
            if (i === 1) {
              const opening = clamp((shaped.middle[1] - shaped.index[1]) * 1.2)
              p.y -= opening * (j === 8 ? 4.5 : j === 9 ? 1 : 0)
              p.z += opening * 2
            }
          } else p.copy(centre).addScaledVector(axis, t).addScaledVector(side, x).addScaledVector(back, y)
        }
        base(1, length * .475, root * .97, root * .89, root * 1.02, length * .08)
      }
      // The skin slides round the outside of the hinge. Beneath it the
      // pads draw back from a much shorter, recessed fold.
      const hinge = (k: number, angle: number, radius: number) => {
        const half = angle * .5, tuck = Math.tan(half)
        const first = k === 4, joint = first ? b : c, shaft = first ? a : b
        centre.copy(joint.at).multiplyScalar(1000)
        const reach = radius * (.5 + .63 * tuck)
        const thick = radius * (first ? 1.03 : .985)
        const before = first ? .37 : .41
        if (first && !thumb) base(k - 2, -radius, radius * .99, radius * .89, radius * 1.02, -Math.max(0, reach - radius * .75))
        const turn = (fraction: number) => {
          const u = Math.sin(angle * fraction), v = Math.cos(angle * fraction)
          back.copy(shaft.back).multiplyScalar(v).addScaledVector(shaft.along, u)
          axis.copy(shaft.along).multiplyScalar(v).addScaledVector(shaft.back, -u)
        }
        for (let sign = -1; sign <= 1; sign++) {
          turn(.5 + sign * (first ? .32 : .45))
          for (let j = 0; j < 12; j++) {
            const z = depth[j]!, p = ring[k + sign]![j]!
            const x = width[j]! * thick * (sign === 0 ? 1.045 : 1)
            p.copy(centre).addScaledVector(side, x)
            if (z < 0 && sign) {
              const stem = sign === -1 ? shaft : joint
              const gather = radius * (before - z * (first ? .805 : thumb ? .64 : .91) * tuck)
              p.addScaledVector(stem.along, sign * gather).addScaledVector(stem.back, radius * z * .965)
            } else {
              const r = z < 0 ? .794 / Math.cos(half) : sign === 0 ? 1.04 : 1
              p.addScaledVector(axis, sign * radius * before).addScaledVector(back, radius * z * r)
            }
          }
        }
        back.copy(joint.back)
        axis.copy(joint.along)
        if (first) base(k + 2, radius * .93, radius * .965, radius * .88, radius, Math.max(0, reach - radius * .7))
      }
      hinge(4, second, pip)
      for (let k = 0; k < crests.length; k++) {
        for (let j = 0; j < 3; j++) {
          const u = (j + 11) % 12
          const p = points[crests[k]![j]!]!
          p.lerpVectors(ring[k + 3]![u]!, ring[k + 4]![u]!, .5)
          p.addScaledVector(a.back, .14 + .32 * second)
          p.addScaledVector(b.back, .14 + .32 * second)
        }
      }
      if (thumb) {
        for (let k = 5; k <= 6; k++) {
          twist.setFromAxisAngle(b.along, -roll * (k === 5 ? .2 : .58))
          for (const p of ring[k]!) p.sub(centre).applyQuaternion(twist).add(centre)
        }
        side = c.across
        b.back.crossVectors(c.across, b.along)
      }
      hinge(8, third, dip)
      base(10, tip * .324, end * 1.145, end * .962, end * 1.14, 2.15)
      base(11, tip * .5, end * 1.17, end * .94, end * 1.285)
      base(12, tip * .73, end * 1.135, end * .903, end * 1.16)
      base(13, tip * .903, end * .954, end * .784, end * .887)
      base(14, tip * .982, end * .63, end * .43, end * .59)
      points[cap]!.copy(centre).addScaledVector(axis, tip * 1.017).addScaledVector(back, -end * .105)
      for (let k = 0; k < 4; k++) {
        const line = nailAt[k]!, row = ring[10 + k]!
        const corner = k === 0 || k === 3
        for (let j = -1; j <= 1; j++) {
          line[j + 1]!.copy(row[(12 + j) % 12]!).addScaledVector(side, -j * end * (corner ? .165 : .072))
            .addScaledVector(axis, k === 0 ? (j ? 1.88 : .81) : k === 3 ? (j ? -1 : -.45) : 0)
            .addScaledVector(back, j ? .88 : .39)
        }
      }

      if (!thumb) {
        const right = borders[i]!, left = borders[i + 1]!
        for (let k = 1; k < 15; k++) {
          for (let j = 0; j < 12; j++) {
            const p = ring[k]![j]!
            const h = Math.min(j, 12 - j)
            if (h >= 2 && h <= 4) {
              const inset = h === 3 ? .015 : .29
              const plane = j < 6 ? left + inset : right - inset
              if (Math.abs(plane) < 40) {
                p.x += (plane - p.x) * closed * (k < 13 ? 1 : k === 13 ? .75 : .28)
                p.x = j < 6 ? Math.max(plane, p.x) : Math.min(plane, p.x)
              }
            }
          }
        }
      }
    }
    return { rows, drawFinger }
  }
  const fingers = DIGITS.map(finger)

  // The back follows the four metacarpals. The two heels on the other
  // side rise on either side of a shallow, off-centre hollow.
  const palmRows = series(6, k => series(36, j => {
    if (k > 0 && k < 3 && (j < 2 || j > 28)) return -1
    if (j <= 16) {
      if (k === 5) return point(j % 4 === 0 ? shadow : j % 4 === 2 ? warm : '#b57763')
      return point(j % 4 === 2 && k > 0 ? tendon : skin)
    }
    if (j === 17 || j === 35) return point(skin)
    if (k === 5) return point(j % 4 ? '#ae7c69' : '#ad7765')
    return point(k === 3 ? '#bc8d78' : j >= 24 && j <= 28 && k <= 2 ? '#c39680' : palm)
  }))
  const hand = palmRows.map(row => row.map(id => points[id]!))
  for (let k = 0; k < 5; k++) band(palmRows[k]!, palmRows[k + 1]!, k < 3 ? 2 : 0, k < 3 ? 28 : 36)
  const edge = (i: number, j: number) => fingers[i]!.rows[0]![j]!
  const knuckles = series(36, j => {
    if (j <= 16) {
      const i = Math.min(3, j >> 2)
      return edge(i, (10 + j - i * 4) % 12)
    }
    if (j === 17 || j === 35) return edge(j === 17 ? 3 : 0, j === 17 ? 3 : 9)
    const i = Math.min(3, (34 - j) >> 2)
    return edge(i, j - 26 + 4 * i)
  })
  band(palmRows[5]!, knuckles)

  const cuff = series(3, k => series(18, () => point(k ? skin : hollow)))
  const cap = point(shadow)
  for (let j = 0; j < 18; j++) {
    const next = (j + 1) % 18
    face(cuff[0]![next]!, cuff[0]![j]!, cap)
    const a = cuff[2]![j]!, b = cuff[2]![next]!, last = palmRows[0]!
    face(a, b, last[j * 2 + 1]!)
    face(a, last[j * 2 + 1]!, last[j * 2]!)
    face(b, last[next * 2]!, last[j * 2 + 1]!)
  }
  band(cuff[0]!, cuff[1]!)
  band(cuff[1]!, cuff[2]!)
  const down = new Vector3(0, -1, 0), tilt = new Quaternion(), half = new Quaternion()
  const cos = series(36, j => Math.cos(Math.PI * (j + 1) / 18))
  const sin = series(36, j => Math.sin(Math.PI * (j + 1) / 18))
  for (let j = 0; j < 36; j++) {
    hand[0]![j]!.set(31.9 * cos[j]! + .8, 16.7, -19.6 * sin[j]!)
  }
  const wrist = (arm: Vector3) => {
    tilt.setFromUnitVectors(down, arm)
    half.identity().slerp(tilt, .5)
    for (let j = 0; j < 18; j++) {
      const x = cos[2 * j]!, z = -sin[2 * j]!
      points[cuff[0]![j]!]!.set(25.3 * x, 0, 18 * z).applyQuaternion(tilt).addScaledVector(arm, 29.6)
      points[cuff[1]![j]!]!.set(26.2 * x, 0, 18.1 * z).applyQuaternion(tilt).addScaledVector(arm, 17)
      points[cuff[2]![j]!]!.set(26.95 * x, 0, 18.9 * z).applyQuaternion(half)
    }
    points[cap]!.copy(arm).multiplyScalar(30)
  }
  const rear = [
    [-7, -11, -13, -14, -14.5, -16, -17.4, -17, -16.8, -17.8, -18, -17, -15.2, -14, -13, -10, -6, .4, 8, 13, 17.2, 19.8, 21, 20, 18, 16.8, 16.9, 17.1, 17.8],
    [-6, -10, -12, -13, -13.4, -15, -17, -16, -15.1, -16.4, -17.8, -16.1, -14, -13.2, -12, -9.5, -5.6, 1.7, 9.2, 14, 17.5, 19, 19.3, 17.8, 15, 13, 12, 12.4, 13],
    [-5.5, -9, -11.5, -12.2, -12, -14.4, -16.9, -15.1, -13.9, -15.4, -17.6, -15, -12, -12.6, -12.3, -9.8, -5.3, 2, 9.5, 14.4, 16.3, 16.6, 15.55, 14.1, 12.5, 12, 11.9, 12.5, 13, 14.6, 16, 16.4, 16, 14, 10, 2],
  ]
  const cross = [
    [31, 29, 26, 22, 18, 14, 10, 5, 0, -4.5, -8, -12, -16, -20, -25, -29, -32, -34, -33, -30, -26, -23, -19, -15, -12, -8, -4, 0, 5],
    [36, 33, 29, 25, 21, 16, 11, 6, 0, -5, -10, -15, -20, -24, -28, -32, -35, -37, -36, -33, -29, -25, -21, -17, -13, -8, -3, 1, 6],
    [40, 37, 32, 26, 21, 16, 10, 5, 0, -5, -10, -15, -20, -25, -30, -35, -39.5, -41.5, -40.2, -36, -31, -26, -21, -16, -11, -6, -1, 4, 9, 14, 20, 26, 31, 36, 40, 42],
  ]
  const heads = [92, 94, 96, 97, 98, 99, 100, 99, 97, 96, 95, 93, 90, 87, 84, 83, 82, 82, 82, 83, 84, 87, 90, 93, 95, 96, 97, 99, 100, 99, 98, 97, 96, 95, 94, 93]
  for (let k = 1; k <= 3; k++) {
    for (let j = 0; j < 36; j++) {
      const p = hand[k]![j]
      if (!p) continue
      const y = k === 1 ? 29 : k === 2 ? 47 : heads[j]! - (j <= 17 ? 21 : j > 30 ? 19 : 26)
      p.set(cross[k - 1]![j]!, y, rear[k - 1]![j]!)
    }
  }

  const headsOf = (pose: HandPose) => {
    for (let j = 0; j < 36; j++) {
      const side = j === 17 || j === 35
      const u = j <= 16 ? j : j === 35 ? 0 : Math.max(0, 34 - j)
      const h = Math.abs(2 - u % 4)
      const finger = Math.min(u >> 2, 3)
      const next = FINGERS[finger]!, prev = FINGERS[Math.max(finger - 1, 0)]!
      const share = h === 2 && u < 16 && u > 0 ? .5 : 0
      const curl = pose[next][1] * (1 - share) + pose[prev][1] * share
      const z = (BONES[next].at[2] * (1 - share) + BONES[prev].at[2] * share) * 1000
        + (BONES[next].gives * (1 - share) + BONES[prev].gives * share) * 1000 * clamp(curl / 1.2)
      const y = heads[j]!, x = cross[2]![j]!
      const a = hand[4]![j]!, b = hand[5]![j]!
      if (side) {
        a.set(x + (j === 17 ? -1 : 1), y - 10, z + .6)
        b.set(a.x, y + 2, z + curl * 3)
      } else if (j <= 16) {
        const r = (h === 2 ? 7.6 : h === 1 ? 12.9 : 15.4) * (finger === 3 ? .92 : 1)
        a.set(x, y - 10, (rear[2]![j]! + z - r) * .5 - .3)
        b.set(x, y + r * Math.sin(curl * .48), z - r * Math.cos(curl * .48))
      } else {
        const r = h === 2 ? 11.65 : h === 1 ? 13.7 : 14.7
        a.set(x, y - 16, z + r + 1.28)
        b.set(x, y + 2.5 - 10 * curl, z + r - 1.5)
      }
    }
  }

  const hole = [palmRows[1]![2]!, palmRows[2]![2]!, ...series(11, i => palmRows[3]![(38 - i) % 36]!),
    palmRows[2]![28]!, palmRows[1]![28]!, ...series(11, i => palmRows[0]![(28 + i) % 36]!)]
  const mount = hole.map((_, i) => point(i < 4 || i > 20 ? skin : i < 9 ? hollow : palm))
  band(hole, mount)
  const thumb = fingers[4]!.rows
  const run = [1, 2, 4, 6, 8, 11, 13, 15, 17, 20, 22, 24]
  for (let i = 0; i < 12; i++) {
    const next = (i + 1) % 12
    const a = run[i]!, b = run[i + 1] ?? 27, lo = thumb[0]![i]!, hi = thumb[0]![next]!
    const mid = Math.floor((a + b) / 2)
    for (let k = a; k < b; k++) face(mount[k % 26]!, mount[(k + 1) % 26]!, k < mid ? lo : hi)
    face(lo, mount[mid]!, hi)
  }
  const lead = [
    [34, 31, -9], [36, 44, -8], [37, 59, -6.8], [40, 61, -4], [43, 64, -.5],
    [44, 66, 4.5], [42, 67, 10], [38, 67, 14], [33, 66, 17], [28, 62, 18.5],
    [24, 61, 18.5], [19, 59, 17.2], [15, 55, 16.4], [10, 46, 18.8], [9, 34, 21],
    [10, 24, 21], [15, 23, 23], [20, 23, 24], [25, 24, 22], [30, 24, 19],
    [33, 24, 15], [35, 24, 10], [36, 24, 5], [36, 24, 1], [35, 24, -3], [35, 26, -6],
  ].map(v => new Vector3(...v))
  const thenar = (frame: DigitAt, wrap: number) => {
    const lift = frame.bones[1].at.z * 1000 - 12
    const wide = clamp((frame.bones[1].at.x * 1000 - 45) / 18)
    for (let i = 0; i < 26; i++) {
      const p = points[mount[i]!]!.copy(lead[i]!)
      if (i >= 4 && i <= 19) p.z += lift * .20 * Math.sin((i - 4) * .209)
      if (i >= 2 && i <= 8) p.x += wide * 1.2
      if (i >= 3 && i <= 8) p.y -= (1 - wide) * 2
    }
    for (let j = 0; j < 12; j++) {
      const base = points[mount[run[j]!]!]!, end = points[thumb[3]![j]!]!
      if (j >= 2 && j <= 4) end.y += wrap * (j === 3 ? 3 : 2)
      for (let k = 0; k < 3; k++) {
        const t = fullness[k]!, round = 4 * t * (1 - t)
        const p = points[thumb[k]![j]!]!.lerpVectors(base, end, t)
        if (j >= 1 && j <= 5) {
          p.y -= round * (j === 3 ? 2.7 : 1.5)
          p.y += wrap * (j === 3 ? 7 : j === 2 ? 5 : j === 4 && !k ? .5 : 2.5)
          if (j === 4) p.x += wrap * 1.8
        }
        if (j >= 5 && j <= 9) p.z += round * (j === 7 ? 8 : j === 5 ? 1 : 5.5)
        if (j >= 9 || j === 0) p.x += round * 3
        if (j >= 7 && j <= 11) p.y -= round * 4.5
      }
    }
  }

  const soften = [...mount, ...thumb.slice(0, 3).flat()].map(id => {
    const neighbours = new Set<number>()
    for (const tri of facets) if (tri.includes(id)) for (const n of tri) if (n !== id) neighbours.add(n)
    return { p: points[id]!, near: [...neighbours].map(n => points[n]!) }
  })
  const average = new Vector3()
  const softenWeb = () => {
    for (let pass = 0; pass < 3; pass++) {
      for (const { p, near } of soften) {
        average.set(0, 0, 0)
        for (const q of near) average.add(q)
        p.lerp(average.multiplyScalar(1 / near.length), .44)
      }
    }
  }

  const closed = new Float32Array(4)
  const at = new Float32Array(points.length * 3)
  const bend = (pose: HandPose, arm: Vector3) => {
    shaped = pose
    const frames = framesOf(pose)
    for (let i = 0; i < 4; i++) {
      const [, first, second, third] = pose[FINGERS[i]!]!
      closed[i] = ease((first + second - 1.32) / .96)
      fingers[i]!.drawFinger(frames[FINGERS[i]!], closed[i]!, second, third)
    }
    const [a] = frames.thumb.bones
    const wrap = ease((pose.index[1] - .78) / .36) * ease((pose.thumb[1] - .1) / .8)
    a.across.applyAxisAngle(a.along, pose.thumb[4] * .51)
    a.back.crossVectors(a.across, a.along)
    fingers[4]!.drawFinger(frames.thumb, 0, pose.thumb[2], pose.thumb[3])
    thenar(frames.thumb, wrap)
    softenWeb()
    headsOf(pose)
    wrist(arm)
    for (let i = 0; i < points.length; i++) {
      const p = points[i]!
      at[i * 3] = p.x * .001
      at[i * 3 + 1] = p.y * .001
      at[i * 3 + 2] = p.z * .001
    }
  }
  // Skin is of no one colour: every place a little lighter or darker than its neighbour, and now and then a little redder.
  const ink = Float32Array.from(colours, (c, i) => {
    const k = Math.floor(i / 3), wave = (a: number, b: number) => { const s = Math.sin(k * a + b) * 43758.5; return s - Math.floor(s) - .5 }
    return c * (1 + .13 * wave(12.9898, 1) + (i % 3 ? -.07 : .03) * Math.max(0, wave(78.233, 2)))
  })
  return { at, facets, ink, digits, balls, soft: .5, bend }
}

export function createHand(press: Press, side: 1 | -1): HandMesh {
  return meshOf(press, side, draw())
}
