// Load only at the last pull. The two bezels stay on their original planes.
// This plate is behind them and clears as the centre seam comes to rest.
import { Group, PerspectiveCamera } from 'three'
import { getAsset } from '../../../registry.ts'
import { assetSpec } from '../../../../contract/asset-names.ts'
import { SET } from '../../../../core/view/openingSet.ts'
import { OPENING, OPENING_PLAN as plan } from '../../../../core/data/opening.ts'
import { Cut, ink, instance, paper, sea, tile } from '../ink.ts'
import { worldLights } from '../lights.ts'
import { lookStock } from '../press.ts'
import { ramp, transferPose } from './transfer.ts'

const impact = 1.3
export const lastSeconds = impact + 0.393
export function lastPose(progress: number) {
  const t = lastSeconds * Math.min(1, Math.max(0, progress))
  const p = transferPose(Math.min(t, 0.91) / 2, true)
  const focus = ramp(t, 0.77, 1.18)
  return {
    pair: {
      ...p,
      centre: 1 - 0.5 * ramp(t, 0.6, 1.06),
      y: 41 * ramp(t, 0.61, 1.26),
      size: Math.max(0.46, p.size) - 0.142 * ramp(t, 0.6, 1.23),
      defocus: p.defocus * (1 - focus),
      glass: 1 - ramp(0.27 - t, 0, 0.27),
    },
    opacity: ramp(t, 0.75, 1.08),
    blur: 18 * (1 - focus),
    dim: 1 - 0.58 * focus,
    openingTime: OPENING.clawSeconds + t - impact,
  }
}

export function lastWall(aspect = 1.6) {
  const part = (name: 'opening.dome' | 'opening.claw') => getAsset(name, assetSpec(name).size, 0, 'breach')
  const dome = part('opening.dome'),
    claw = part('opening.claw')
  const root = new Group()
  root.add(dome.root, claw.root)
  dome.root.position.z = -SET.domeCentre
  const camera = new PerspectiveCamera(52, aspect, 0.09, 34)
  camera.position.set(plan.spawn.u, 1.64, -plan.spawn.v)
  camera.lookAt(0.21, 2.77, -39)

  const stock = lookStock('breach')
  const shutter = new Cut(stock)
  shutter.surface = tile.armour
  shutter.box(ink, 0, 2.36, -38.66, 3.65, 1.68, 0.13)
  for (let i = -3; i <= 3; i++) {
    shutter.panel(sea, i * 0.512, 2.36, -38.58, 0.487, 1.62)
    for (const y of [1.7, 3]) shutter.panel(paper, i * 0.512, y, -38.57, 0.057, 0.057)
  }
  const cover = shutter.finish(false)
  root.add(cover)
  const shards = Array.from({ length: 16 }, (_, i) => {
    const m = new Cut(stock)
    m.surface = tile.armour
    const w = 0.042 + 0.035 * (i % 4)
    m.box(i % 2 ? paper : sea, 0, 0, 0, w, w * 2.6, 0.038)
    const piece = m.finish(false)
    root.add(piece)
    return piece
  })
  const mark = SET.memberStage
  const kit = instance(root, { pull: lastSeconds }, (_, seconds) => {
    const elapsed = Math.min(lastSeconds, seconds) - impact
    const sweep = Math.max(0, elapsed / OPENING.clawSweepSeconds)
    const reach = sweep / OPENING.grabShare
    cover.visible = elapsed < 0
    dome.setPose(cover.visible ? 'idle' : 'breached', 0)
    claw.root.visible = !cover.visible
    claw.root.position.set(
      mark.u * reach,
      SET.tearHeight + (SET.gripHeight - SET.tearHeight) * reach ** 3,
      -plan.hole.v + (plan.hole.v - mark.v) * reach,
    )
    claw.root.rotation.y = Math.atan2(mark.u, plan.hole.v - mark.v)
    claw.setPose('attack', sweep)
    shards.forEach((piece, i) => {
      const s = i % 2 ? 1 : -1,
        a = i * 13.7
      piece.visible = elapsed >= 0
      piece.position.set(
        s * (0.48 + (i % 3 === 0 ? 1 : 2.55) * elapsed + 0.32 * Math.sin(a)),
        2.83 + 0.57 * Math.cos(a) + elapsed * (i % 4) - 4.9 * elapsed ** 2,
        -38.59 + elapsed * (1.1 + (i % 4)),
      )
      piece.rotation.set(4 * elapsed, i + 0.18 * elapsed, s * 7 * elapsed)
    })
  })
  kit.setPose('pull', 0)
  return { ...kit, camera, lamps: worldLights(dome.root) }
}
