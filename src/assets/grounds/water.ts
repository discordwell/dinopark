import { groundTile, slab, surface } from '../kit/ground.ts'

// A long cross-current breaks the reflected sky. Short capillary arcs sit on the broad swell.
export const water = groundTile('ground.water', () => slab('ground.water', surface(`
  float deep=soil(p*.106+vec2(.33,.87))*.68+.32*soil(p*.24);
  float meander=p.y+.23*p.x+.67*sin(.57*p.x)+1.45*soil(p*.34);
  float ripple=meander*9.+2.2*sin(p.x*1.9+p.y*.64);
  float crescent=smoothstep(.80,.98,cos(ripple))*smoothstep(.52,.82,soil(p*vec2(.56,1.7)));
  vec2 dropGrid=p*2.5;
  vec2 drop=fract(dropGrid)-.5;
  float ringSize=.12+.28*seed(floor(dropGrid));
  float rings=ink(abs(length(drop)-ringSize),.019)*smoothstep(.25,.73,seed(floor(dropGrid)+7.3));
  vec3 pool=mix(vec3(.019,.172,.174),vec3(.056,.40,.331),deep);
  float lace=abs(sin(p.x*2.+2.6*soil(p*.64)+.8*sin(meander*2.3))+sin(meander*2.2)+.45*sin(p.y*3.1+p.x));
  pool+=vec3(.021,.068,.055)*ink(lace,.095)*smoothstep(.36,.73,deep);
  diffuseColor.rgb=pool+vec3(.067,.14,.12)*crescent+vec3(.012,.039,.035)*rings;
  #ifdef USE_ENVMAP
    diffuseColor.rgb*=.18;
  #endif
`, .21, `
  vec2 slope=vec2(.039*cos(ripple+.8)+.065*sin(p.x*.84+p.y*.61),
                  .11*cos(ripple)+.079*cos(meander*2.7));
  slope+=rings*.23*drop/max(.02,length(drop));
  normal=normalize(mat3(viewMatrix)*vec3(slope.x,1.,slope.y));
`)))
