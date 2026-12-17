import type { AnimalRig } from '../kit/animal.ts'

// A rigid costume prop. Local +Z points towards the muzzle, the origin is the butt.
export function serviceCarbine(rig: AnimalRig, chest: number) {
  const bone=rig.joint([0,1.08,0],chest)
  const shell=(rings: [number,number,number,number][], color:string) =>
    rig.loft(rings.map(([z,y,w,h])=>[z,1.08+y,w,h]),bone,color,{square:.36,sides:8,steps:1})
  shell([[0,0,.028,.062],[.022,0,.036,.065],[.13,.022,.030,.041],[.235,.018,.026,.027]],'#58483c')
  shell([[.18,.017,.030,.041],[.23,.019,.044,.050],[.47,.021,.040,.048],[.51,.022,.034,.038]],'#344853')
  shell([[.46,.019,.038,.040],[.48,.019,.042,.046],[.64,.019,.034,.033]],'#b48b58')
  shell([[.625,.025,.019,.022],[.82,.025,.014,.016],[.827,.025,.022,.024],[.88,.025,.021,.023]],'#31444b')
  rig.sweep([[0,1.09,.26],[0,1.02,.25],[0,.982,.221]],[.025,.025,.020],'#665449',bone,.83)
  shell([[.333,-.044,.026,.055],[.35,-.051,.030,.065],[.405,-.049,.028,.061]],'#4c5e60')
  return bone
}
