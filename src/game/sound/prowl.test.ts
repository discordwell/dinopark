import { expect, it } from 'vitest'
import { prowlsAs } from './prowl.ts'

// Newcomer B, 2027-01-02, of the triceratops that was after him: "Something is stalking over there", and he stood up to look. It was heard as a raptor is: a rasp through teeth, and a claw set down.
it('hears what eats plants blow through its nose where it is after him, and not rasp and set down a claw', () => {
  expect((['triceratops', 'stegosaurus', 'diplodocus', 'velociraptor', 'dilophosaurus', 'tyrannosaurus'] as const).map(prowlsAs)).toEqual(['animal.snort', 'animal.snort', 'animal.snort', 'animal.prowl', 'animal.prowl', 'animal.prowl'])
})
