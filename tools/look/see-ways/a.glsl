// A, the air. What is near is black before what is far: a low mist lies on the ground and fills every hollow, a way between its banks first of all, so that the ground pales as it goes from him and
// what stands on it does not. All of its light is the sky's and what lamps, fires and the town throw into the air on their bearings; elsewhere the horizon is dark, and torn.
vec3 airlight(vec3 dir, float clock, float near){
  float y=max(0.,dir.y), g=glowAt(dir);
  vec2 p=dir.xz/(.2+y)*1.25+vec2(clock*.012,clock*.007);
  float tear=smoothstep(.36,.64,heaps(p)), burns=pow(g,2.);
  return nightInk(.168*exp(-y*5.)*(.6+.7*tear)+.115*burns*near*exp(-y*mix(9.,4.5,tear)),g*near*exp(-y*2.));
}
vec3 dark(vec3 c, Here h){
  if(h.r<1.25) return c;
  float free=1.-h.lamp;
  vec3 light=airlight(normalize(vec3(h.ray.x,max(0.,h.ray.y),h.ray.z)),h.clock,h.sky?1.:smoothstep(6.,30.,h.r));
  if(h.sky) return c+laid(light*(h.ray.y<0.?.94:1.))*free;
  bool water=waterAt(h.lay,h.lie,h.at,h.face), lies=h.ground||water;
  // As thick as the ground there is low, half as thick a hand's breadth over it; over water twice.
  float base=(water?h.at.y:h.lie.x+clamp(h.lay.w,-.7,.9)*1.35)-.05, eye=origin.y-base, there=max(0.,h.at.y-base), H=.36;
  float thick=(water?1.5:.66)*mix(.62,1.,smoothstep(1.2,-.6,h.lay.x))*(.66+.7*heaps(h.at.xz/7.+vec2(h.clock*.05,0.)));
  float through=thick*H*abs(exp(-there/H)-exp(-max(0.,eye)/H))/max(.12,abs(eye-there))*max(0.,h.r-4.);
  float mist=1.-exp(-through), haze=1.-exp(-max(0.,h.r-12.)/34.), away=smoothstep(25.,29.,h.r);
  // What is upright is black in it, the blacker the nearer.
  c*=1.-free*(lies?.2:.6)*smoothstep(3.5,8.,h.r);
  c*=1.-free*mist;
  float share=lies?mist+(1.-mist)*haze:mist+(1.-mist)*mix(.5*h.r*h.r/900.,.44,away);
  return c+laid(light*share)*free;
}
