import { person } from '../kit/people.ts'

import { founderCloth, founderCoral, founderSkin } from './jacket.ts'

export const founder=person('person.founder',{
  role:'founder',shirt:founderCloth,trousers:'#485968',accent:founderCoral,
  skin:founderSkin,hair:'#959087',crown:'swept',width:.93,
})
