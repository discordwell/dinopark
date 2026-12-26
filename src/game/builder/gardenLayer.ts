/**
 * The player's own scenery (R299) on the plan: a layer and a shadow pass of its own, so that laying one hedge lays no pen
 * again; what was just laid springs up in a layer beside it before it joins the rest. The zoo's plan and the island's
 * areas both draw their gardens with it.
 */
import { Group } from 'three'
import { shadowPass } from '../../assets/looks/brochure/index.ts'
import { GARDEN_INSTANCED } from '../../assets/looks/brochure/garden/index.ts'
import type { EntityView } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { createEntityLayer } from '../render/entities.ts'

export const isGarden = (e: EntityView): boolean => e.asset.startsWith('garden.')

/**
 * What stands alone in a garden grows as the view goes out, as the animals and the guests beside it do: at life size a
 * statue among them was a speck. What joins its neighbours keeps to its spot. The size is in the key: instances are laid by it.
 */
const ALONE: ReadonlySet<string> = new Set(['garden.statue', 'garden.stone', 'garden.topiary', 'garden.fountain', 'garden.arch', 'garden.lamp', 'garden.stall', 'garden.bench', 'garden.shade', 'garden.rack', 'garden.post'])
export function fromAfar(e: EntityView, half: number): EntityView {
  const by = ALONE.has(e.asset) ? Math.min(1.75, Math.max(1, 1 + (half - 60) / 150)) : 1
  return by === 1 ? e : { ...e, scale: e.scale * by, key: `${e.key}:${by.toFixed(2)}` }
}
/** Seconds a piece takes to spring up where it was laid. */
const SPROUT = 0.32

export interface GardenLayer {
  /** The garden as it stands, `seconds` on, for a view `half` metres half-high. */
  draw(pieces: readonly EntityView[], seconds: number, half: number): void
  dispose(): void
}

/** `parent` holds the pieces and the shadow they throw. */
export function createGardenLayer(parent: Group): GardenLayer {
  const stillRoot = new Group(), sproutRoot = new Group()
  stillRoot.name = 'the garden'
  parent.add(stillRoot, sproutRoot)
  // One batch a kind, style and colour for the whole garden: they are many and small, and in patches each colour was drawn over and over.
  const layer = createEntityLayer(stillRoot, { shareStill: true, instanced: new Set(GARDEN_INSTANCED), patchMetres: PLAN_LOOK.meadowPatchMetres })
  const sprouts = createEntityLayer(sproutRoot, { shareStill: true, instanced: new Set() })
  const grown = new Map<string, number>()
  let seen = false, laid = ''
  let pass: ReturnType<typeof shadowPass> | null = null
  const drop = (): void => { pass?.mesh.removeFromParent(); pass?.dispose(); pass = null }
  return {
    draw(pieces, seconds, half) {
      const here = new Set<string>(), still: EntityView[] = [], young: EntityView[] = []
      for (const p of pieces) {
        const e = fromAfar(p, half)
        // What it is and where: a hedge that joins a new one beside it is the same hedge.
        const key = `${e.asset}@${e.at.x},${e.at.z}`
        here.add(key)
        const age = grown.has(key) ? grown.get(key)! + seconds : seen ? 0 : SPROUT
        grown.set(key, age)
        if (age >= SPROUT) { still.push(e); continue }
        const t = age / SPROUT
        young.push({ ...e, key: `young:${e.key}`, scale: e.scale * (0.35 + 0.65 * (1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2)) })
      }
      for (const key of grown.keys()) if (!here.has(key)) grown.delete(key)
      seen = true
      layer.sync(still)
      sprouts.sync(young)
      const now = still.map((e) => e.key).join('|')
      if (now === laid) return
      laid = now
      drop()
      if (still.length) { pass = shadowPass([stillRoot]); pass.mesh.name = 'shadows'; parent.add(pass.mesh) }
    },
    dispose() {
      drop()
      layer.dispose()
      sprouts.dispose()
      stillRoot.removeFromParent()
      sproutRoot.removeFromParent()
    },
  }
}
