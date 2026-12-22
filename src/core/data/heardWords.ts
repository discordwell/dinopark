/**
 * Addendum 33, "For the tool" (R191; the coordinator's 05:47Z): "A person hears a growl; an agent reads animal.tell,
 * animal.near, animal.coming. All three learned the names by being hurt." Each sound the page logs (src/game/sound/sound.ts,
 * window.__heard), by its name before any `:`, in the plain words a person would call what they hear: what it sounds
 * like, never what it means for play. tools/proof/hand.ts prints them beside each sound's name in step mode, and
 * tools/play/ says them in place of the name.
 *
 * The words are the sound lane's to write and change. Play seeded this table on 2026-12-20 from the sound data's own
 * descriptions (src/core/data/sound.ts) so the tools could print it at once; a name missing here prints alone.
 */
import { lineHeard } from './speech.ts'

export const HEARD_WORDS: Readonly<Record<string, string>> = {
  // The control screen.
  'park.siren': 'an alarm, the park\'s own',
  'park.gasp': 'people crying out',
  'park.chime': 'the chime before an announcement',
  'chair.roll': 'castors rolling and a creak',
  'room.hum': 'the hum of a room full of machines',
  'truck.arrive': 'a truck\'s engine',
  'rotor.pass': 'a helicopter',
  'dart.pop': 'a pop of air',
  'gates.shut': 'a gate rolling shut',
  'gates.open': 'a gate rolling open',
  // The cliffs by day (R275).
  'sky.cry': 'a harsh cry of a large bird',
  'sky.plunge': 'something diving into water',
  // Animals.
  'animal.hiss': 'a hiss',
  'animal.tell': 'a sharp breath in and a clicking in the throat getting faster, then a snap',
  'animal.near': 'two snorts, a foot scraping the ground and the start of a growl, close',
  'animal.coming': 'a rattle and a growl held in a throat, close',
  'animal.overhead': 'heavy feet crossing the ground above you',
  'animal.prowl': 'a low rasp of breath through teeth, and a claw set down',
  'animal.growl': 'a snort and a growl starting',
  'animal.growl:held': 'the growl going on and rising',
  'animal.growl:close': 'the growl so close that you hear the breath in it',
  'animal.call': 'a call',
  'animal.roar': 'a roar',
  'animal.charge': 'a rumble of heavy feet coming fast, with breath on top',
  'animal.step': 'heavy footfalls',
  'animal.feed': 'tearing and chewing',
  'animal.hurt': 'an animal crying out in pain',
  'animal.die': 'an animal dying',
  'animal.flinch': 'a thud into flesh and a cry of pain',
  'animal.settle': 'a large animal snorting and going still',
  'animal.turn': 'an animal snarling as it turns',
  'animal.fall': 'something heavy crashing down',
  'animal.rise': 'something heavy getting up',
  'animal.stun': 'slow heavy breathing',
  'animal.limp': 'uneven dragging steps',
  // R232 (`&night=one`).
  'animal.contact': 'two soft clicks and a purr',
  'animal.huh': 'a short note going up, like a question',
  'animal.sniff': 'quick sniffing',
  'animal.snort': 'a breath blown out through a nose',
  'animal.seek': 'uneven clicking over a low growl in the throat',
  'animal.bark': 'two sharp barks',
  'animal.longCall': 'one long low call, falling away',
  'animal.asleep': 'something large breathing slowly, asleep',
  'animal.flee:step': "an animal's feet, going away",
  'pack.chitter': 'chittering',
  'pack.answer': 'yelps answering from further off',
  'pack.follow': 'a low chuckle',
  'pack.rise': 'clicking that quickens and rises to a squeal',
  'pack.flee': 'running away',
  'pack.cry': 'a long wailing cry',
  'pack.wound': 'a cry of pain and yelps after it',
  'big.call': 'a huge deep call',
  headline: 'a deep bellow from a chest, rumbling',
  // Guns and hands.
  'rifle.shot': 'a gunshot, yours',
  'rifle.dry': 'a dry click',
  'rifle.reload': 'a magazine clacking in',
  'rack.take': 'metal lifted off a rack',
  'rack.empty': 'a hand on an empty rack',
  'rack.full': 'metal knocking on metal',
  // lane/no-screen, 2026-12-22 (R238): the revolver and your hands.
  'revolver.shot': 'a huge gunshot, yours, and your ears ringing',
  'revolver.click': 'the hammer falling on nothing: a hard dead click',
  'revolver.cock': 'the hammer drawn back: two clicks',
  'revolver.open': 'a latch, and the cylinder swinging out',
  'revolver.shut': 'the cylinder clapped shut',
  'revolver.cases': 'empty cases falling on the ground',
  'revolver.round': 'a round pushed into a chamber',
  'magazine.out': 'a magazine drawn out',
  'magazine.in': 'a magazine pushed home',
  'rounds.take': 'cartridges chinking in your hand',
  'rounds.box': 'a small box of cartridges picked up',
  'lever.stick': 'iron groaning: the bar stops',
  'lever.give': 'the bar gives with a jolt',
  'relay.hold': 'a motor winding up and a ratchet',
  'relay.breaker': 'a heavy switch thrown',
  'relay.already': 'a dull knock of a lever',
  'job.done': 'a ratchet and a heavy clunk',
  'job.horn': 'a horn blast',
  'door.open': 'a heavy door opening',
  'door.barred': 'a door rattling shut',
  'gate.roll': 'heavy steel rolling on a rail',
  'gate.slam': 'two steel leaves slamming together',
  'gate.hit': 'something huge hitting the steel',
  'gate.claws': 'bodies and claws against the steel',
  'station.save': 'a door hissing and a beep',
  'station.dead': 'a dead click',
  // People.
  'member.shout': 'a man shouting',
  'member.step': 'boots',
  'member.boot': 'boots running',
  'member.rifle': 'a gunshot, not yours',
  'member.hit': 'a man struck',
  'member.die': 'a man dying',
  'player.hurt': 'you are hit: a thud and your own gasp',
  'player.die': 'your own last breath',
  'player.wake': 'a gasp, waking',
  'player.mend.station': 'a bandage pulled tight',
  'player.mend.quiet': 'your breathing slowing',
  'breath.short': 'your own breath, short and rasping',
  'breath.spent': 'your own breath giving out, then hard panting',
  'step.walk': 'your footsteps',
  'step.sprint': 'your running footsteps',
  'step.crouch': 'your soft footsteps',
  'step.bump': 'a scuff against something',
  'step.bump.water': 'a splash',
  'step.bump.gate': 'a rattle of a gate',
  // R213: each thing that stops a walk in its own words.
  'step.bump.fence': 'a wire fence shaking',
  'step.bump.wall': 'a shoulder against a wall',
  'step.bump.post': 'a knock against a post',
  'step.bump.metal': 'a knock on metal',
  'step.bump.glass': 'a palm on glass',
  'step.bump.rail': 'a hand on a rail',
  'step.bump.table': 'a stool scraping',
  'step.bump.locked': "the town's gate: locked fast",
  // The night around you.
  'night.siren': 'a siren',
  // home/rooms (R235, R236): the way into a keeper room and the all-clear in it.
  'gate.clack': 'a wire gate clacking',
  'hatch.ratchet': 'a steel wheel ratcheting',
  'hatch.ajar': 'a heavy lid coming off its seal',
  'hatch.open': 'a steel hatch swung over',
  'ladder.climb': 'boots on a ladder',
  'bulkhead.open': 'a steel door groaning open',
  'bulkhead.shut': 'a steel door clanging shut',
  'room.drip': 'water dripping',
  'room.monitor': 'a soft electronic beep',
  'lever.clunk': 'a heavy switch going home',
  'clear.siren': 'a hand siren winding up',
  'clear.steady': 'a siren on one steady note',
  'animal.sleep': 'something big breathing in its sleep',
  'animal.sigh': 'a sleeper shifting, a long sigh',
  'hatch.rumble': 'breathing against steel',
  'radio.chatter': 'radio chatter',
  'radio.rollCall': 'voices on a radio',
  'radio.rollCall:0': 'a channel left open on your radio: a hiss, and nobody',
  // R265: what is around you going out as something comes, and coming back.
  'bed.duck': 'the night round you going quiet',
  'bed.duck:stop': 'the rain and the night coming back',
  'map.up': 'paper unfolding',
  'map.down': 'paper folding',
  'map.pencil': 'a pen on paper',
  'way.out': 'a helicopter rotor',
  helicopter: 'a helicopter rotor',
  'vehicle.helicopter': 'a helicopter rotor',
  'sting.strike': 'a sudden sour chord and a hit',
  'sting.ending': 'music',
  'contain.failed': 'a falling chord',
}

/**
 * A logged sound's plain words: by its whole name, else by its name before `:` (a sound played as one of its kinds);
 * a held sound's `:stop` is its end.
 */
export function heardWords(key: string): string | null {
  const [name, as, end] = key.split(':') as [string, string | undefined, string | undefined]
  // lane/no-screen (R239): a spoken line, who says it and the words, as anyone hears them.
  if (name === 'voice.say' && as !== undefined) return end === 'stop' ? `${lineHeard(as) ?? 'a voice'}, broken off` : lineHeard(as)
  const words = HEARD_WORDS[key] ?? HEARD_WORDS[name] ?? null
  return words !== null && as === 'stop' ? `${words}, stopping` : words
}
