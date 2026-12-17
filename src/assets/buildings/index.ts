import type { AssetDef } from '../../contract/assets.ts'

import { bunker } from './bunker.ts'
import { interior } from './interior.ts'
import { commandConsole } from './console.ts'
import { strongpoint } from './strongpoint.ts'
import { helicopter } from './helicopter.ts'
import { lab } from './lab.ts'
import { visitorCenter } from './visitor-center.ts'
import { keeperTunnel } from './tunnel-keeper.ts'
import { hatch } from './hatch.ts'
import { glassTunnel } from './tunnel-glass.ts'
import { relay } from './relay.ts'
import { ammo } from './ammo.ts'
/** The assets of this folder, registered by `src/assets/registry.ts`. Add each definition here. */
export const assets: AssetDef[] = [
  bunker,
  interior,
  commandConsole,
  strongpoint,
  helicopter,
  lab,
  visitorCenter,
  keeperTunnel,
  hatch,
  glassTunnel,
  relay,
  ammo,
]
