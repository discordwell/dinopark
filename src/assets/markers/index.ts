import { relayBeacon } from './relay.ts'
import { incident } from './incident.ts'
import { team } from './team.ts'
import type { AssetDef } from '../../contract/assets.ts'

/** Assets of this folder; the registry spreads this list. */
export const assets: AssetDef[] = [team, incident, relayBeacon]
