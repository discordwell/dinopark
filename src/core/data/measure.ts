/**
 * The night's measure (05 section 8, docs/design/05-night-core.md), read by the oracle's tools
 * (tools/night-measure.ts, tools/night-table.ts). None is a rule of the night: each says how a played
 * night is counted against 05's targets, so the rules can change under it and the count stays put.
 */
export const NIGHT_MEASURE = {
  /** 05 section 8, "at stake": eyes in sight, a hunter pack's animal seen this near. */
  eyesMetres: 48,
  /** 05 section 8: a woken pack (hostile, warning, or searching) this near, seen or not. */
  wokenMetres: 48,
  /** 05 section 8, "a large animal beside the way": a loose large animal within one cell (mine: the sim's large animal on the next cell). */
  largeBesideMetres: 24,
  /** 05 section 8: the big one this near. */
  bigOneMetres: 96,
  /** A minute of night, in seconds, for the shares by minute. */
  minuteSeconds: 60,
  /** Backing off from eyes costs seconds and nothing else: any positive count orders it against shooting and walking on. */
  backOffSeconds: 10,
  /** 05 section 5, "the order": a lost first night costs this many men. */
  lostNightMen: 4,
  /** 05 section 8: night seeds a row in the core (100 in the sim). */
  nightSeeds: 20,
  /** An hour of night: still going after it, the night is stuck and counted as lost. */
  nightMinutesMax: 60,
  /**
   * R139 (docs/design/03-rulings-from-the-owner.md): a hit on you or a man lands only if, in the `windowSeconds`
   * before it, its striker was in the frame (tools/actors/frame.ts, as tools/actors/strikes.ts reads it) for
   * `frameSeconds`, or gave its tell `tellLeadSeconds` or more before. A hit with neither is counted bare.
   */
  r139: { windowSeconds: 3, frameSeconds: 1, tellLeadSeconds: 1.5 },
} as const

/** 05 section 8's parks a builder for the order (five), and the first seed of each builder's (the dumps' parks). */
export const ORDER_PARKS = { perBuilder: 5, firstSeed: { follower: 1, optimiser: 30, careful: 60 } } as const

/**
 * 05 section 8's targets, as `sim.mjs` checks them: per row (a park and a night player) a median,
 * share or count against a band. `reference` and `six` are the minutes' two bands.
 */
export const NIGHT_TARGETS = {
  firstShotSeconds: 120,
  decidedShare: { skilled: 0.7, firstTimer: 0.6 },
  idleShare: 0.1,
  quietSeconds: 90,
  /** First nights lost, of 100. */
  lostOf100: { skilled: 5, firstTimer: 20 },
  minutes: {
    reference: { skilled: [7, 15], firstTimer: [9, 25] },
    six: { skilled: [15, 25], firstTimer: [18, 35] },
  },
  skilledRoundsLeftMost: 4,
  /** The first-timer runs dry in this share of its nights or more. */
  firstTimerDryShare: 0.5,
  menLost: { skilled: [0, 2], firstTimer: [2, 4] },
  skilledPassed: [0.25, 0.8],
  kills: { skilled: 6, firstTimer: 3 },
  /** The order: careful costs no more than the others plus this. */
  orderSlack: 0.1,
  /** The gap: the first-timer's cost on the six-round parks spans this much or less. */
  gapMost: 2,
  /** Two nights: each pair of reference parks differs by this share in the skilled player's walk or fights in the dark. */
  twoNights: 0.1,
} as const
