import type { Vec } from '../kit/forms.ts'

interface Side {
  thigh: Vec
  bend: number
  boot: Vec
  arm: Vec
  elbow: Vec
  hand: Vec
}

interface Fall {
  height: number
  clearance: number
  hip: Vec
  chest: Vec
  head: Vec
  left: Side
  right: Side
}

// Prone, cheek turned clear of the ground. Roll the bent thigh out so
// flexing the knee draws the sneaker in along the floor.
const guestFall: Fall = {
  height:.158, clearance:.095, hip:[1.54,-.11,.05], chest:[.073,.08,.05], head:[.12,1.18,-.07],
  left:{
    thigh:[-.182,-1.53,-1.01], bend:1.36, boot:[.31,-.06,0],
    arm:[-.30,.24,-1.12], elbow:[-.21,0,-1.30], hand:[0,.16,.03],
  },
  right:{
    thigh:[-.046,1.34,.09], bend:.08, boot:[.15,.19,0],
    arm:[-.26,0,.32], elbow:[.12,0,.06], hand:[.06,-.08,.08],
  },
}

// Collapse back onto one elbow. Keep the scarf visible above the lapels
// as the chin falls and the nearer hand slips across the lap.
const founderFall: Fall = {
  height:.195, clearance:.039, hip:[-1.38,-.23,.12], chest:[.25,-.26,.70], head:[.55,.92,.10],
  left:{
    thigh:[-.22,-.43,-.29], bend:.16, boot:[.41,-.26,.06],
    arm:[-.42,.14,-.67], elbow:[-.59,0,-.87], hand:[.16,.63,.03],
  },
  right:{
    thigh:[-.545,.12,.32], bend:1.31, boot:[.72,.06,0],
    arm:[-.14,-.49,.23], elbow:[-1.42,0,-.55], hand:[.30,-.47,-.32],
  },
}

// Down on the far shoulder, legs folded beneath the pack and the
// near arm thrown over the loose carbine.
const detailFall: Fall = {
  height:.254, clearance:.094, hip:[1.54,1.35,-.08], chest:[.075,-.32,.14], head:[.49,-.42,.39],
  left:{
    thigh:[-.77,.115,.113], bend:1.36, boot:[.06,.16,0],
    arm:[-1.67,0,.538], elbow:[-.62,0,-.06], hand:[.12,.15,0],
  },
  right:{
    thigh:[-1.35,.342,-.12], bend:1.72, boot:[.1,.45,0],
    arm:[-.92,-.08,.14], elbow:[-1.22,0,-1.24], hand:[.03,.23,-.14],
  },
}

// The keeper curls onto the near side, with the upper leg tucked up.
const keeperFall: Fall = {
  height:.382, clearance:.067, hip:[.20,.56,-1.54], chest:[.08,.34,.19], head:[.15,.06,.21],
  left:{
    thigh:[-.75,0,-.065], bend:1.95, boot:[.12,0,0],
    arm:[-1.02,0,-.09], elbow:[-.62,0,-.21], hand:[0,0,0],
  },
  right:{
    thigh:[-.35,0,.065], bend:.58, boot:[.12,0,0],
    arm:[-.62,0,.09], elbow:[-1.70,0,.21], hand:[0,0,0],
  },
}

export const falls = { guest: guestFall, founder: founderFall, detail: detailFall, keeper: keeperFall }
