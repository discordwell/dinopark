import type { Vec } from '../kit/forms.ts'

interface Side {
  thigh: Vec
  bend: number
  boot: Vec
  arm: Vec
  elbow: Vec
  hand: Vec
}

export interface Fall {
  height: number
  hip: Vec
  chest: Vec
  head: Vec
  left: Side
  right: Side
}

// Prone, cheek turned clear of the ground. Roll the bent thigh out so
// flexing the knee draws the sneaker in along the floor.
export const guestFall: Fall = {
  height:.158, hip:[1.54,-.11,.05], chest:[.073,.08,.05], head:[.12,1.18,-.07],
  left:{
    thigh:[-.182,-1.53,-1.01], bend:1.36, boot:[.31,-.06,0],
    arm:[-.30,.24,-1.12], elbow:[-.21,0,-1.30], hand:[0,.16,.03],
  },
  right:{
    thigh:[-.046,1.34,.09], bend:.08, boot:[.15,.19,0],
    arm:[-.26,0,.32], elbow:[.12,0,.06], hand:[.06,-.08,.08],
  },
}
