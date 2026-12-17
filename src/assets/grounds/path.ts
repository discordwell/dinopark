import { groundTile, slab, surface } from '../kit/ground.ts'

// Buff aggregate laid in sweeping courses. A sea-glass double course carries flush brass cat's eyes.
export const path = groundTile('ground.path', () => slab('ground.path', surface(`
  float sweep=p.y+.34*p.x+1.5*sin(p.x*.17)+.55*sin(p.x*.37+.6);
  float row=floor(sweep/.64);
  vec2 masonry=vec2(p.x/1.24+.5*mod(row,2.)+.16*seed(vec2(row,7.)), sweep/.64);
  vec2 edge=(.5-abs(fract(masonry)-.5))*vec2(1.24,.64);
  float slabEdge=min(edge.x,edge.y);
  float joint=ink(slabEdge,.014);
  float tint=seed(floor(masonry));
  float grit=soil(p*32.);
  vec3 stone=mix(vec3(.48,.335,.18),vec3(.77,.65,.43),.24+.53*tint+.2*soil(p*.44));
  float course=abs(mod(sweep+3.2,6.4)-3.2);
  float stripe=ink(abs(course-.19),.060);
  stone=mix(stone,vec3(.095,.34,.285),stripe*.88);
  float brass=ink(course,.10)*ink(abs(fract(p.x/2.48+.5)-.5)*2.48,.27);
  diffuseColor.rgb=mix(stone,vec3(.31,.235,.147),joint*.7)*(.89+.18*grit);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.63,.27),brass);
`, .64, '', `
  totalEmissiveRadiance += brass*vec3(2.4,1.35,.38)+vec3(.12,.075,.035)*(1.-joint);
`)))
