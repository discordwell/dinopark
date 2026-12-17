import type { ActorAttention } from '../contract/breach.ts'

/** An animal that stays hostile for the length of any test: the breach as it was before the truce (R43). */
export const HOSTILE: ActorAttention = { state: 'hostile', seconds: 1e6, by: 'shot', noticed: 0 }
