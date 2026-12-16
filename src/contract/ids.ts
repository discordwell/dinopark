/**
 * Branded primitives. A brand exists only for the compiler: at run time an id is a plain string or
 * number, so every state that holds one survives JSON.stringify and JSON.parse unchanged.
 *
 * Make ids only through the constructors in `src/core/ids.ts` (or `as` in a test fixture).
 */
declare const brand: unique symbol
export type Brand<T, B extends string> = T & { readonly [brand]: B }

/** The run's seed. Every random draw is `createRng(seed).fork(label)`; no stream lives in state. */
export type Seed = Brand<number, 'Seed'>
/** A fixed 30 Hz step count since the act began. */
export type Tick = Brand<number, 'Tick'>

/**
 * A 50 m cell of the site ("the paper"), as the index `y * SITE.width + x`. Rules and signs speak
 * in paper metres; the first-person world draws one cell as CELL_WORLD_METRES.
 */
export type SiteCell = Brand<number, 'SiteCell'>

// Things the builder places. Ids are short strings ("pen-3") so logs and JSON read plainly.
export type PenId = Brand<string, 'PenId'>
export type ViewingPointId = Brand<string, 'ViewingPointId'>
export type StationId = Brand<string, 'StationId'>
export type TunnelId = Brand<string, 'TunnelId'>
export type BuildingId = Brand<string, 'BuildingId'>

// People and the animals of the real-time acts.
export type MemberId = Brand<string, 'MemberId'>
export type AnimalId = Brand<string, 'AnimalId'>
export type TeamId = Brand<string, 'TeamId'>
export type IncidentId = Brand<string, 'IncidentId'>
export type RelayId = Brand<string, 'RelayId'>
export type PackSiteId = Brand<string, 'PackSiteId'>
export type RiskActId = Brand<string, 'RiskActId'>
export type FlareId = Brand<string, 'FlareId'>
