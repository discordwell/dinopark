/**
 * The one table (notes/design/01-mechanics.md section 3): every rule constant, by name. The data
 * lives in one file per topic so units edit different files; this gathers them for the
 * simulation, the tests and a tuning pass. A number changes in its topic file, never in logic.
 */
export const RULES_VERSION = '01-mechanics 2026-12-17'

export * from './scale.ts'
export * from './regulation.ts'
export * from './economy.ts'
export * from './operations.ts'
export * from './risk.ts'
export * from './breach.ts'
export * from './animals.ts'
export * from './opening.ts'
export * from './level.ts'
export * from './species.ts'
export * from './parts.ts'
