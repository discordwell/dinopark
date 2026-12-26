import { Cut, tau, tile, type V } from '../ink.ts'

const TIN = { body: '#a8792c', edge: '#6d4c1d', dark: '#23292a', steel: '#7f8a88', worn: '#c9a157', glass: '#5d6a66', bulb: '#fff3cf' } as const

/**
 * R381: a keepers' hand lamp, the size it is: a square tin with a battery in it, a round glass at the top of its face (toward -Z), a strap over it to carry it by. Its foot at y 0, 0.19 m to the top of
 * the strap. `burns`: its glass gives light.
 */
export function cutLamp(m: Cut, burns: boolean): void {
  const was = m.surface
  m.surface = tile.enamel
  m.box(TIN.body, 0, 0.066, 0, 0.088, 0.118, 0.058)
  for (const y of [0.006, 0.126]) m.box(TIN.edge, 0, y, 0, 0.094, 0.012, 0.064)
  m.box(TIN.worn, 0, 0.034, 0.0295, 0.05, 0.026, 0.002)
  // The strap and its two ears, and the switch before it.
  for (const s of [-1, 1]) m.box(TIN.steel, s * 0.036, 0.15, 0, 0.007, 0.05, 0.016)
  m.box(TIN.dark, 0, 0.178, 0, 0.08, 0.012, 0.022)
  m.box(TIN.steel, 0, 0.137, -0.018, 0.018, 0.012, 0.012)
  // The rim round the glass, and the glass.
  const ring = (r: number, z: number, i: number): V => [Math.sin((tau * i) / 10) * r, 0.086 + Math.cos((tau * i) / 10) * r, z]
  for (let i = 0; i < 10; i++) {
    m.quad(TIN.dark, ring(0.04, -0.029, i), ring(0.04, -0.029, i + 1), ring(0.043, -0.052, i + 1), ring(0.043, -0.052, i))
    m.quad(TIN.steel, ring(0.043, -0.052, i), ring(0.043, -0.052, i + 1), ring(0.035, -0.052, i + 1), ring(0.035, -0.052, i))
  }
  m.surface = burns ? tile.socket : tile.enamel
  for (let i = 0; i < 10; i++) m.tri(burns ? TIN.bulb : TIN.glass, [0, 0.086, -0.047], ring(0.035, -0.05, i), ring(0.035, -0.05, i + 1))
  m.surface = was
}

/** Where the middle of its strap lies in a shut hand (hand.ts: fingers along +y, the palm out of +z), and how far under that its foot is. */
export const LAMP_HELD = { strap: [0, 0.09, 0.036], under: 0.178 } as const satisfies { readonly strap: V; readonly under: number }
