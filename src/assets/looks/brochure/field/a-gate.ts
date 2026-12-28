import { type Cut, type V } from '../ink.ts'
import { ash, chalk, dark, iron, oak, oval, rail, salt, sides, tape, tar, wrap, zinc } from './a-common.ts'

export function gate(m: Cut) {
  for (const s of sides) {
    const x = s * 1.37
    m.box(oak, x, .295, 0, .224, 2.19, .227)
    wrap(m, iron, x, 1.295, 0, .235, .09, .235)
    m.box(salt, x, 1.373, 0, .24, .058, .24)
    for (const face of sides) {
      m.tri(ash, [x - .103, .482, face * .115], [x - .094, 1.255, face * .115], [x + .011, 1.255, face * .115])
      m.tri(tar, [x + .04, 1.34, face * .116], [x + .058, 1.042, face * .116], [x + .082, 1.34, face * .116])
    }
    let last = x
    for (let j = 1; j <= 2; j++) {
      const u = (1.35 + j * 2.044) * s, shift = ((j % 3) - 1) * .06, y = 1.19 - .042 * j
      m.beam(j === 2 ? ash : oak, [u, -.9, 0], [u + shift, y, 0], .151)
      for (const face of sides) m.panel(tar, u, .116, .077 * face, .15, .36)
      for (const v of [.451, 1.026]) {
        const end: V = [u + shift, v - .038 * j, .047]
        rail(m, v > .6 ? chalk : ash, [last, v - .038 * (j - 1), .047], end, .136, .061)
        m.panel(tar, end[0], end[1], .083, .048, .05)
      }
      last = u + shift
    }
  }
  // The latch has worn a bright hollow in the receiving post.
  m.box(iron, 1.34, 1.098, 0, .201, .212, .244)
  for (const f of sides) tape(m, zinc, [1.248, 1.089, f * .125], [1.355, 1.104, f * .125], .049)
  for (const y of [.263, 1.146]) {
    m.box(dark, -1.352, y, -.022, .256, .125, .278)
    m.post(zinc, -1.25, y, -.131, .055, .27, .055, 5)
  }
}

export function leaf(m: Cut) {
  const start = m.vertexCount
  for (const x of [.111, 2.411]) m.box(chalk, x, .71, 0, .158, 1.116, .118)
  for (const y of [.257, .669, 1.147]) m.box(y > 1 ? chalk : salt, 1.249, y, 0, 2.492, y > 1 ? .17 : .136, .085)
  m.beam(chalk, [.121, .247, .067], [2.384, 1.158, .067], .162, .049)
  for (const s of sides) {
    for (const y of [.261, 1.146]) {
      const z = s > 0 && y < .5 ? .095 : s * .063
      m.quad(iron, [0, y - .077, z], [.662, y - .031, z], [.662, y + .027, z], [0, y + .076, z])
      for (const x of [.109, .557]) oval(m, chalk, x, y, z * 1.04, .032, .033, 5)
    }
    oval(m, tar, 2.382, 1.147, s > 0 ? .097 : -.08, .049)
    oval(m, tar, .135, .255, s > 0 ? .1 : -.069, .049)
    tape(m, iron, [2.409, .77, s * .064], [2.409, 1.193, s * .064], .131)
  }
  m.box(dark, 2.362, 1.123, 0, .277, .085, .151)
  m.beam(zinc, [2.393, 1.126, .119], [2.059, 1.34, .119], .072)
  tape(m, tar, [2.031, 1.353, .158], [2.178, 1.269, .158], .101)
  tape(m, chalk, [2.047, 1.373, .16], [2.138, 1.319, .16], .024)
  oval(m, zinc, 2.388, 1.126, .16, .033)
  // The free end droops. The pins sit behind the leaf so the stile
  // clears the square post when the gate goes past a right angle.
  for (const y of [.261, 1.146]) m.quad(iron, [.014, y - .073, -.132], [.014, y - .073, -.057], [.014, y + .071, -.057], [.014, y + .071, -.132])
  m.reshape(([x, y, z]) => [x, y - .023 * x, z + .131], start)
}
