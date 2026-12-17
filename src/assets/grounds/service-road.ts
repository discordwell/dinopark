import { groundTile, slab, surface } from '../kit/ground.ts'

// Curved twin ruts from a 1.67 m axle. Paint in site coordinates so traffic
// continues through a cell join regardless of which tile wins the depth test.
export const serviceRoad = groundTile('ground.service-road', () => slab('ground.service-road', surface(`
  float crush=soil(p*.38)*.66+soil(p*1.45)*.34;
  float grit=soil(p*18.);
  vec3 ballast=mix(vec3(.153,.165,.164),vec3(.32,.328,.296),crush);
  vec2 travel=mat2(.8,.6,-.6,.8)*p;
  vec2 pitch=vec2(9.,19.);
  vec2 scatter=travel/pitch;
  scatter.y+=seed(vec2(floor(scatter.x),.79));
  vec2 id=floor(scatter);
  vec2 track=(fract(scatter)-.5)*pitch;
  float arc=1.14*sin(track.y*.25+seed(id)*6.28)+2.8*(seed(id+3.1)-.5);
  float wheel=abs(abs(track.x-arc)-.835);
  float ends=1.-smoothstep(2.2,7.4+1.9*seed(id+8.4),abs(track.y));
  float rut=ends*(1.-smoothstep(.045,.45,wheel))*(.23+.61*seed(id+5.));
  float wear=.43+.35*soil(travel*vec2(3.8,.60))+.22*grit;
  ballast=mix(ballast,vec3(.071,.078,.072),rut*wear);
  vec2 chips=p*5.7;
  vec2 chip=fract(chips)-.5-(vec2(seed(floor(chips)),seed(floor(chips)+.8))-.5)*.28;
  float rock=ink(abs(chip.x+.32*chip.y)+abs(chip.y)*1.3,.22);
  float detail=1.-smoothstep(.29,.85,max(fwidth(chips.x),fwidth(chips.y)));
  ballast+=vec3(.085,.082,.071)*rock*detail*(.2+seed(floor(chips)+12.))*(1.-rut);
  diffuseColor.rgb=ballast*(.81+.36*grit);
`, .90)))
