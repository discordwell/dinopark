import { Group, type Mesh, Vector3 } from 'three'
import { Cut, tile, type Press, type V } from '../ink.ts'
import { createHand, HAND, handFrame } from '../ownhands/hand.ts'
import { sleeve } from '../ownhands/rig.ts'

/**
 * A pen's hatch from inside, its lid a hand's breadth up on his arm, by day (R428): the lid's rim over him, the rim he looks out over, his hand under the lid.
 * In the eye's own space: x right, y up, -z ahead, for a lens `fov` degrees high; as wide as any window is.
 */
export interface LidOver {
  readonly root: Group
  /** `up`: how far he has it up, 0 shut on the rim to 1; `gives`: how much its weight has it sag, metres. */
  pose(up: number, gives: number): void
  dispose(): void
}

/** Metres ahead the two rims are, and what of the picture's height lies free between them: from so far under the middle to so far over it. */
const AHEAD = 0.5, FREE = { under: -0.27, over: 0.285 } as const
/** How much lower each rim is toward the picture's sides, in heights a height squared: they are round. */
const BOW = { over: 0.16, under: 0.1 } as const
const STEPS = 28, WIDE = 1.5
const STEEL = { lip: '#dfe6cf', edge: '#8fa19a', seal: '#22343b', under: '#4d615f', rib: '#3a4d4e', bolt: '#a9b8a6' } as const
const WELL = { lip: '#f1ead2', edge: '#b9bca6', in: '#7f8778', deep: '#525e58' } as const

export function lidOver(press: Press, fov: number): LidOver {
  const root = new Group(), high = 2 * AHEAD * Math.tan((fov * Math.PI) / 360)
  const at = (i: number): number => (i / STEPS - 0.5) * 2 * WIDE
  /** One of the rims as strips from the edge in: each its height off the edge and its distance ahead, in metres. */
  const rim = (m: Cut, bow: number, from: number, up: 1 | -1, strips: readonly (readonly [ink: string, off: number, ahead: number])[]): void => {
    for (let i = 0; i < STEPS; i++) for (let k = 1; k < strips.length; k++) {
      const p = (j: number, s: number): V => { const x = at(i + j), [, off, ahead] = strips[s]!; return [x * high * (ahead / AHEAD), (from - bow * x * x) * high * (ahead / AHEAD) + up * off, -ahead] }
      const [a, b, c, d] = [p(0, k - 1), p(1, k - 1), p(1, k), p(0, k)]
      if (up > 0) m.quad(strips[k]![0], a, b, c, d); else m.quad(strips[k]![0], d, c, b, a)
    }
  }
  const lid = new Cut(press)
  lid.surface = tile.enamel
  // Its edge catches the day; behind that the seal, and the plate he holds up, ribbed, going back over his head.
  rim(lid, BOW.over, FREE.over, 1, [['', 0, AHEAD], [STEEL.lip, 0.007, AHEAD], [STEEL.edge, 0.02, AHEAD - 0.006], [STEEL.seal, 0.031, AHEAD - 0.03], [STEEL.under, 0.05, AHEAD - 0.1], [STEEL.rib, 0.055, AHEAD - 0.115], [STEEL.under, 0.09, AHEAD - 0.2], [STEEL.rib, 0.6, 0.22]])
  for (let i = 0; i <= 14; i++) {
    const x = (i / 14 - 0.5) * 2 * WIDE * 0.92, z = AHEAD - 0.014, y = (FREE.over - BOW.over * x * x) * high * (z / AHEAD) + 0.0135
    lid.at([x * high * (z / AHEAD), y, -z + 0.004], 0, () => lid.disc(STEEL.bolt, 0, 0, 0, 0.0062, 0.0062, 6), 1, 0, Math.PI / 2)
  }
  const well = new Cut(press)
  well.surface = tile.enamel
  rim(well, BOW.under, FREE.under, -1, [['', 0, AHEAD + 0.03], [WELL.lip, 0.004, AHEAD - 0.005], [WELL.edge, 0.02, AHEAD - 0.012], [WELL.in, 0.05, AHEAD - 0.04], [WELL.deep, 0.32, 0.26]])
  const over = lid.finish(false), under = well.finish(false), hand = createHand(press, -1), arm = sleeve(press)
  const parts: readonly Mesh[] = [under, over, hand.mesh, arm]
  hand.write(HAND.open)
  // It is his own: nothing that is far off is ever before it, and no shadow of it falls out there.
  for (const o of parts) { o.frustumCulled = false; o.castShadow = false; root.add(o) }
  const wrist = new Vector3(), elbow = new Vector3(), along = new Vector3(), palm = new Vector3(), up = new Vector3(0, 1, 0)
  return {
    root,
    pose(share, gives) {
      const shut = (1 - share) * (FREE.over - FREE.under) * high
      over.position.y = -shut - gives
      // Up against its edge as by night (ownhands/rig.ts 'lever'), but left of what he looks at, the arm coming up from under the frame.
      wrist.set(-0.205, FREE.over * high - 0.098 - shut - gives, -0.385)
      along.set(0.2, 0.75, -0.8)
      palm.set(0.1, -0.75, -0.75)
      hand.mesh.matrixAutoUpdate = false
      handFrame(wrist, along, palm, hand.mesh.matrix)
      elbow.set(-0.27, -0.47 - shut * 0.5, -0.2)
      arm.position.copy(wrist)
      arm.quaternion.setFromUnitVectors(up, elbow.sub(wrist).normalize())
    },
    dispose() {
      root.removeFromParent()
      for (const o of parts) o.geometry.dispose()
    },
  }
}
