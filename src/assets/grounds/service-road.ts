import { groundTile, slab, surface } from '../kit/ground.ts'

// Patches of pressed ballast carry short double chevron impressions. Each patch
// has its own heading; intervening loose chips have bright edges and fractured faces.
export const serviceRoad = groundTile('ground.service-road', () => slab('ground.service-road', surface(`
  float crush=soil(p*.38)*.66+soil(p*1.45)*.34;
  float grit=soil(p*18.);
  vec3 ballast=mix(vec3(.153,.165,.164),vec3(.32,.328,.296),crush);
  vec2 scatter=mat2(.8,.6,-.6,.8)*p/3.5;
  vec2 id=floor(scatter);
  float angle=seed(id)*6.283;
  vec2 impression=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*
             (fract(scatter)-.5-(vec2(seed(id+.71),seed(id+3.1))-.5)*.24)*3.5;
  float print=(1.-smoothstep(.20,.34,abs(impression.x)))*
              (1.-smoothstep(.43,1.25,abs(impression.y)))*smoothstep(.26,.78,seed(id+5.));
  float tread=ink(abs(fract(impression.y*3.6+abs(impression.x)*2.5)-.5),.26);
  ballast=mix(ballast,vec3(.085,.094,.094),print*(.32+.53*tread));
  vec2 chips=p*5.7;
  vec2 chip=fract(chips)-.5-(vec2(seed(floor(chips)),seed(floor(chips)+.8))-.5)*.28;
  float rock=ink(abs(chip.x+.32*chip.y)+abs(chip.y)*1.3,.22);
  float detail=1.-smoothstep(.29,.85,max(fwidth(chips.x),fwidth(chips.y)));
  ballast+=vec3(.085,.082,.071)*rock*detail*(.2+seed(floor(chips)+12.))*(1.-print);
  diffuseColor.rgb=ballast*(.81+.36*grit);
`, .90)))
