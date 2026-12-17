/**
 * Branded primitives. A brand exists only for the compiler: at run time an id is a plain number,
 * so every state that holds one survives JSON.stringify and JSON.parse unchanged. Ids follow
 * section 10 of docs/design/01-mechanics.md: small integers, stable from placement, never reused.
 *
 * Make ids only through the constructors in `src/core/ids.ts` (or `as` in a test fixture).
 */
declare const brand: unique symbol
export type Brand<T, B extends string> = T & { readonly [brand]: B }

/** The run's seed. Every random draw is `createRng(seed).fork(label)`; no stream lives in state. */
export type Seed = Brand<number, 'Seed'>
/** Fixed 30 Hz steps since the real-time act began. */
export type Tick = Brand<number, 'Tick'>

/**
 * A 50 m cell of the site ("the paper"), as the index `y * SITE.width + x`. Rules and signs speak
 * in paper metres; the first-person world draws one cell as CELL_WORLD_METRES. A station, a
 * building and a relay are named by the cell they stand on.
 */
export type SiteCell = Brand<number, 'SiteCell'>

export type PenId = Brand<number, 'PenId'>
export type ViewId = Brand<number, 'ViewId'>
/** A member of the detail, by roster order: 0 is the first hired and the first companion. */
export type MemberId = Brand<number, 'MemberId'>
/** An index into `RiskRecord.acts`. */
export type RiskActIndex = Brand<number, 'RiskActIndex'>

/** One small breach live on the console. */
export type AlarmId = Brand<number, 'AlarmId'>
export type RelayId = Brand<number, 'RelayId'>
export type PackId = Brand<number, 'PackId'>
/** An animal of the breach: an exhibited animal, the headline, or one member of a pack. */
export type ActorId = Brand<number, 'ActorId'>
export type FlareId = Brand<number, 'FlareId'>
