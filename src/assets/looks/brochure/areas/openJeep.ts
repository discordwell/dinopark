/**
 * A jeep of the open range as large as one is, for whoever stands beside it or sits in it by day (R444): without a roof or panes, so that he sees the animals, in the colours the jeeps have from above
 * (island/facilities.ts `taxi`). Nose to +Z, its left to +X, in metres; the seats are where the night's jeep has them (core/data/journey.ts JEEP.seat).
 */
import { Cut, cream, gold, ink, paper, red, sea } from '../ink.ts'

const rubber = '#202738', bench = '#c98a4f', back = '#a4552d'

export function openJeep(m: Cut): void {
  for (const x of [-1, 1]) for (const z of [-1.32, 1.36]) m.at([x * 0.98, 0.41, z], 0, () => { m.lathe(rubber, [[-0.14, 0.34, 0.34], [-0.1, 0.41, 0.41], [0.1, 0.41, 0.41], [0.14, 0.34, 0.34]], 12); m.post(cream, 0, 0.145, 0, 0.2, 0.02, 0.18, 8); m.post(cream, 0, -0.145, 0, 0.18, 0.02, 0.2, 8) }, 1, Math.PI / 2)
  m.box(ink, 0, 0.52, 0, 1.7, 0.2, 4.2)
  // The tub: a floor, two sides cut low where one gets in, and its back.
  m.box(ink, 0, 0.62, -0.72, 1.94, 0.06, 2.74)
  for (const s of [-1, 1]) {
    m.box(red, s * 0.97, 0.86, -1.32, 0.07, 0.52, 1.54)
    m.box(red, s * 0.97, 0.76, -0.1, 0.07, 0.32, 0.92)
    m.box(red, s * 0.97, 0.86, 0.5, 0.07, 0.52, 0.32)
    m.box(cream, s * 1.0, 0.72, -0.72, 0.04, 0.1, 2.72)
    // Over each wheel.
    m.box(gold, s * 1.02, 0.9, 1.36, 0.34, 0.07, 1)
    m.box(gold, s * 1.05, 0.9, -1.32, 0.2, 0.07, 0.98)
    // The step.
    m.box(ink, s * 1.05, 0.42, 0, 0.24, 0.05, 1.3)
  }
  m.box(red, 0, 0.86, -2.07, 1.94, 0.52, 0.07)
  m.at([0.3, 0.98, -2.24], 0, () => { m.lathe(rubber, [[-0.1, 0.34, 0.34], [-0.07, 0.39, 0.39], [0.07, 0.39, 0.39], [0.1, 0.34, 0.34]], 12); m.post(gold, 0, -0.1, 0, 0.17, 0.02, 0.15, 8) }, 1, 0, Math.PI / 2)
  // The bonnet, lower than one's look over it; the lamps, the bumper.
  m.box(red, 0, 0.84, 1.42, 1.5, 0.48, 1.42)
  m.box(cream, 0, 1.085, 1.42, 0.5, 0.02, 1.4)
  m.box(ink, 0, 0.84, 2.14, 1.1, 0.34, 0.03)
  for (let i = -2; i <= 2; i++) m.box(cream, i * 0.2, 0.84, 2.16, 0.05, 0.32, 0.02)
  for (const s of [-1, 1]) m.at([s * 0.62, 0.92, 2.15], 0, () => { m.post(cream, 0, 0, 0, 0.15, 0.06, 0.15, 10); m.post(paper, 0, 0.035, 0, 0.11, 0.02, 0.11, 10) }, 1, 0, Math.PI / 2)
  m.box(sea, 0, 0.52, 2.26, 2.02, 0.16, 0.12)
  // The dash, the wheel on the left, and a frame for a pane that is folded down.
  m.box(ink, 0, 0.98, 0.62, 1.9, 0.26, 0.2)
  for (const x of [-0.62, -0.44, -0.26]) m.box(gold, x, 1.0, 0.515, 0.1, 0.1, 0.01)
  for (const s of [-1, 1]) m.beam(cream, [s * 0.92, 1.08, 0.68], [s * 0.88, 1.3, 0.62], 0.05)
  m.beam(cream, [-0.9, 1.3, 0.62], [0.9, 1.3, 0.62], 0.045)
  m.beam(ink, [0.44, 0.96, 0.56], [0.44, 1.1, 0.36], 0.045)
  m.at([0.44, 1.11, 0.35], 0, () => {
    const at = (k: number): [number, number, number] => [0.19 * Math.cos((k * Math.PI) / 5), 0, 0.19 * Math.sin((k * Math.PI) / 5)]
    for (let k = 0; k < 10; k++) m.beam(ink, at(k), at(k + 1), 0.032)
    for (const k of [0, 5, 7.5]) m.beam(cream, [0, 0, 0], at(k), 0.028)
    m.post(gold, 0, 0.01, 0, 0.04, 0.03, 0.04, 6)
  }, 1, 0, -0.95)
  // Two seats before, a bench behind, and the bar over it.
  for (const s of [-1, 1]) { m.box(bench, s * 0.44, 0.78, -0.3, 0.52, 0.16, 0.5); m.box(back, s * 0.44, 1.04, -0.58, 0.52, 0.5, 0.1) }
  m.box(bench, 0, 0.78, -1.26, 1.6, 0.16, 0.48)
  m.box(back, 0, 1.04, -1.56, 1.6, 0.5, 0.1)
  for (const s of [-1, 1]) m.beam(ink, [s * 0.92, 1.1, -1.7], [s * 0.86, 2.02, -1.66], 0.07)
  m.beam(ink, [-0.88, 2.02, -1.66], [0.88, 2.02, -1.66], 0.07)
  m.shadowShape((p) => p.box(ink, 0, 0.75, 0, 2.0, 0.7, 4.3))
}
