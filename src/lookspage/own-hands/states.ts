import type { OwnHands } from '../../contract/ownHands.ts'

/** lane/no-screen: what the hands can be asked to do, one frame each, for the look page and tools/look/own-hands.ts. */
export const REST: OwnHands = {
  gun: 'revolver', drawn: 1, raised: 0, aim: { yaw: 0, pitch: 0 }, hammer: 0, trigger: 0, turned: 0,
  chambers: ['live', 'live', 'live', 'live', 'live', 'live'], shot: null, open: 0, loading: null, loose: 0, magazine: null,
  reach: null, took: null, walk: { metres: 0, pace: 'still' }, seconds: 3, hurt: false,
}
const two: OwnHands['chambers'] = ['live', 'live', 'spent', 'spent', 'spent', 'spent']
const at = (x: number, y: number, z: number) => ({ x, y, z })
export const STATES: Readonly<Record<string, Partial<OwnHands>>> = {
  hip: {},
  walk: { walk: { metres: 1.2, pace: 'walk' } },
  run: { walk: { metres: 2.1, pace: 'run' } },
  crouch: { walk: { metres: 0.4, pace: 'crouch' } },
  rise1: { raised: 0.3 },
  rise2: { raised: 0.6 },
  eye: { raised: 1 },
  cocked: { raised: 1, hammer: 1 },
  pull: { raised: 1, trigger: 0.7 },
  shot0: { raised: 1, shot: 0, aim: { yaw: -0.02, pitch: 0.16 }, chambers: ['live', 'live', 'live', 'live', 'live', 'spent'] },
  shot1: { raised: 1, shot: 0.12, aim: { yaw: -0.012, pitch: 0.09 }, chambers: ['live', 'live', 'live', 'live', 'live', 'spent'] },
  shot2: { raised: 1, shot: 0.4, aim: { yaw: 0, pitch: 0.012 }, chambers: ['live', 'live', 'live', 'live', 'live', 'spent'] },
  hipshot: { shot: 0, aim: { yaw: 0, pitch: 0.16 } },
  open1: { open: 0.35, loose: 4 },
  open2: { open: 0.7, loose: 4, chambers: two },
  full: { open: 1, loose: 2 },
  two4: { open: 1, loose: 4, chambers: two },
  none: { open: 1, loose: 0, chambers: ['spent', 'spent', 'spent', 'spent', 'spent', 'spent'] },
  cases: { open: 1, loose: 4, chambers: two, loading: { of: 'cases', share: 0.45, chamber: 2 } },
  round1: { open: 1, loose: 4, chambers: ['live', 'live', 'empty', 'empty', 'empty', 'empty'], loading: { of: 'round', share: 0.4, chamber: 2 } },
  round2: { open: 1, loose: 4, chambers: ['live', 'live', 'empty', 'empty', 'empty', 'empty'], loading: { of: 'round', share: 0.75, chamber: 2 } },
  mixed: { open: 1, loose: 1, chambers: ['live', 'live', 'live', 'empty', 'empty', 'empty'] },
  lever0: { reach: { grip: 'lever', at: at(-0.12, -0.13, -0.85), share: 1, done: null, strain: 0 } },
  lever1: { reach: { grip: 'lever', at: at(-0.1, -0.3, -0.7), share: 1, done: 0.3, strain: 1 } },
  lever2: { reach: { grip: 'lever', at: at(-0.1, -0.42, -0.62), share: 1, done: 0.6, strain: 0.3 } },
  take: { reach: { grip: 'take', at: at(-0.05, -0.5, -1.1), share: 1, done: null, strain: 0 } },
  press: { reach: { grip: 'press', at: at(-0.05, -0.12, -0.7), share: 1, done: null, strain: 0 } },
  wheel: { gun: null, reach: { grip: 'wheel', at: at(0, -0.1, -0.75), share: 1, done: 0.4, strain: 0.4 } },
  took: { took: { seconds: 0.4, what: 'rounds', rounds: 3 } },
  tookbox: { took: { seconds: 0.4, what: 'box', rounds: 6 } },
  hurt: { hurt: true },
  hurteye: { hurt: true, raised: 1 },
  rifle: { gun: 'rifle' },
  rifleeye: { gun: 'rifle', raised: 1 },
  mag12: { gun: 'rifle', open: 1, magazine: { out: 1, rounds: 12, holds: 12 } },
  mag3: { gun: 'rifle', open: 1, magazine: { out: 1, rounds: 3, holds: 12 } },
}
