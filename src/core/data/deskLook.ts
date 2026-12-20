/**
 * How the response screen is drawn (the test page's `?desk=1`; docs/design/09 section 7.1). Look only: no rule reads
 * these. [desk] unless named.
 */
export const DESK_LOOK = {
  /** Seconds the bill takes to rise from the zone into the cash at the end, before the move back (09 7.1: "as a bridge's price does today"). */
  moneySeconds: 1.8,
  /** A unit dropped within this many pixels of an animal is sent at the animal, else at the ground under the pointer. */
  pickPx: 46,
  /** A name plate stands this many pixels over its animal's feet. */
  plateLiftPx: 54,
  /** The crowd is drawn this many world metres across round its spot. */
  crowdSpreadM: 7,
  /** Seconds a ground order's ring stays after the unit gets there. */
  ringSeconds: 1.5,
  /** A dead animal's fall plays this long and then holds. */
  fallSeconds: 1.2,
  /** Seconds an animal shows a dart or a round that hit it. */
  struckSeconds: 0.6,
  /** The helicopter's stand-in is drawn this many pixels across. */
  heliPx: 46,
} as const
