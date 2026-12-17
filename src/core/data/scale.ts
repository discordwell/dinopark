/**
 * The scale of the paper and of the walked world. Rules and signs speak in paper metres; the world
 * the player walks draws one cell as CELL_WORLD_METRES. Change that one constant to resize the
 * walked park; no rule changes with it.
 */
export const SITE = {
  /** Cells across and down (rule: the site). */
  width: 30,
  height: 20,
  /** One cell on paper. The 500 m regulation is ten cells. */
  cellPaperMetres: 50,
} as const

/** Metres of the walked world per site cell. */
export const CELL_WORLD_METRES = 24

/** The real-time acts step at this rate. */
export const TICK_HZ = 30
export const TICK_SECONDS = 1 / TICK_HZ

export const paperToCells = (paperMetres: number): number => paperMetres / SITE.cellPaperMetres
export const paperToWorld = (paperMetres: number, cellWorldMetres = CELL_WORLD_METRES): number =>
  (paperMetres / SITE.cellPaperMetres) * cellWorldMetres
export const worldToPaper = (worldMetres: number, cellWorldMetres = CELL_WORLD_METRES): number =>
  (worldMetres / cellWorldMetres) * SITE.cellPaperMetres
