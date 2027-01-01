/** The words of the page of settings (settingsPage.ts). What belongs to a part of the game that has not come is shown only once it has. */
import { SHOW_NAMES } from '../../core/view/showNamesWords.ts'
import { SHOW_TUNNELS } from '../../core/view/showTunnelsWords.ts'
import type { Heard } from './settings.ts'
import type { KeyId } from './keys.ts'

export const SETTINGS_WORDS = {
  title: 'Settings',
  close: 'Done',
  sound: 'Sound',
  loud: { all: 'Everything', voices: 'Voices', animals: 'Animals', music: 'Music', rest: 'Other sounds' } satisfies Record<Heard | 'all', string>,
  muted: 'Mute',
  ears: 'Headphones',
  soundMarks: 'Show direction of animal sounds',
  written: 'Subtitles',
  reading: 'Reading',
  words: 'Text size',
  picture: 'Picture',
  shake: 'Screen shake',
  shakes: [[1, 'Normal'], [0.4, 'Less'], [0, 'None']],
  flash: 'Flashing lights',
  flashes: [[1, 'Normal'], [0.3, 'Less']],
  full: 'Full screen',
  look: 'Mouse look',
  lookSpeed: 'Speed',
  upTurned: 'Invert up and down',
  sideTurned: 'Invert left and right',
  keysAre: 'Keys',
  byDay: 'In the park',
  byNight: 'On foot',
  press: 'Press a key',
  /** Of the action that had the key he pressed: the key it has now; or, where that was its second one, the first it keeps. */
  changedPlaces: (was: string, now: string): string => `“${was}” moved to ${now}.`,
  tookSpare: (was: string, still: string): string => `“${was}” stays on ${still}.`,
  games: 'Saved games',
  reset: 'Restore defaults',
  keys: {
    'day.up': 'View up', 'day.down': 'View down', 'day.left': 'View left', 'day.right': 'View right', 'day.nearer': 'Nearer', 'day.farther': 'Farther', 'day.whole': 'Whole island',
    'day.pause': 'Pause', 'day.speed1': 'Slow', 'day.speed2': 'Fast', 'day.speed3': 'Fastest', 'day.turn': 'Turn', 'day.putDown': 'Cancel', 'day.undo': 'Undo',
    'day.trackUp': 'Coaster: higher', 'day.trackDown': 'Coaster: lower', 'day.glass': 'Rides: glass tunnel', 'day.brake': 'Coaster: brakes', 'day.ask': 'Building: best spot', 'day.tunnels': SHOW_TUNNELS.name, 'day.names': SHOW_NAMES.name,
    'night.forward': 'Forward', 'night.back': 'Back', 'night.left': 'Left', 'night.right': 'Right', 'night.run': 'Run', 'night.low': 'Crouch', 'night.use': 'Use', 'night.map': 'Map',
    'night.fire': 'Fire', 'night.aim': 'Aim', 'night.open': 'Reload', 'night.other': 'Switch gun', 'night.lamp': 'Flashlight',
  } satisfies Record<KeyId, string>,
} as const
