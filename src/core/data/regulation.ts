/** The regulation and the placement distances of buildings (rules 36, 38, 40, 41). Cells are 50 m. */
export const REGULATION = {
  /** r36: every walk cell within this many cells of a station, along the walk and service roads. */
  radiusCells: 10,
  // Owner's wording, 2026-12-16: "Regulations require a security station located within 500m of all public areas." (O21 typed "Re gulatuons"; ruling R10 fixes the slip)
  sentence: 'Regulations require a security station located within 500m of all public areas.',
} as const

export const PLACEMENT = {
  /** r4: the visitor center's footprint touches the site's last row. */
  visitorCenterSouthEdge: true,
  /** r40: a bunker at least this many cells, in a straight line, from every pen is a bolt hole. */
  boltHoleCells: 12,
  /** r41 */
  strongpointMinCellsFromBunker: 10,
  strongpointMaxCellsFromWalk: 10,
  /**
   * r9: the buildings a pen may not touch. The bunker and stations are left out because section 8's
   * maps stand them against pen fences (the thrill-seeker's bunker and both its stations touch the
   * stegosaurus pen). "Touch" is sharing a side.
   */
  penKeepsClearOf: ['visitorCenter', 'lab', 'strongpoint'],
  /**
   * R34: the game stands the visitor center on the south edge before the seed act, at the corner
   * nearest this column whose two columns and the lab's two beside it to the east run dry up to the
   * river's lowest row, so the first pen has room straight north of the gate.
   */
  seedGateColumn: 10,
} as const
