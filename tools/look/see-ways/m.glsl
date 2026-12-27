// M, a mix, the lane's own word: D's strip of sky and what lies in it, with A's embers in the cloud where something burns and B's gutters along a way.
// The slit of sky between the sea and the cloud deck, seen directly,
// through curtains of rain, and in pieces on the wet ground.
const vec3 pearl = vec3(.73,.96,1.01);

vec3 rainSky(vec3 ray, vec2 bearing) {
    float altitude = abs(ray.y);
    if(altitude >= .44) return vec3(0.);
    float town = clamp(glowAt(ray), 0., 1.);
    vec2 sky = bearing/(.22 + max(-.08,ray.y));
    float cloud = heaps(sky*1.32+6.5);
    float scud = bumps(sky*2.9+1.5);
    float gap = .264 + .23*(cloud-.49) + .032*(scud-.5);
    vec3 storm = vec3(.47,.72,.87);
    float band = 1.-smoothstep(.036, max(.125,gap), altitude);
    float core = 1.-smoothstep(.01,.14,altitude);
    vec3 tintSky = mix(storm, pearl + town*vec3(.154,.029,-.093), core);
    // Where something burns, its light in the wet air and on the underside of the cloud; the strip itself goes down before it.
    float burns = town*town, tear = smoothstep(.36,.64,cloud);
    vec3 ember = vec3(1.30,.86,.47)*.150*burns*exp(-altitude*mix(11.,4.6,tear))*(.7+.5*tear);
    return tintSky * (.181*band + .068*core + .033*(1.-smoothstep(.0,.44,altitude))) *
                  (.765+.43*cloud+.09*(scud-.5)) * (1.-.55*burns*(1.-smoothstep(.05,.3,altitude))) + ember;
}

// The waves stay in world space. The bearing selects which sets of
// crests reflect the sky. Average the short waves as they get subpixel.
vec3 rainWater(vec2 p, vec2 bearing, float altitude, float r) {
    vec2 q = p + .4*vec2(bumps(p*.73),bumps(p*.94+11.));
    vec2 diagonal = vec2(q.x+q.y, q.x-q.y)*.7071;
    float swell = bumps(q*.57);
    float x = bearing.x*bearing.x;
    float ripple = mix(bumps(q*vec2(.85,3.6)),bumps(q*vec2(3.6,.85)),x);
    float crossSea = mix(bumps(diagonal*vec2(.83,3.4)), bumps(diagonal*vec2(3.4,.83)),
                         .5+bearing.x*bearing.y);
    ripple = mix(ripple,crossSea,4.*x*(1.-x));
    float footprint = r*span / (size.y*max(.05,altitude));
    float shine = mix(smoothstep(.41,.69,ripple*.73+.27*swell),.28+.23*swell,
                      smoothstep(.35,.94,footprint));
    float sheen = .045 + .18*shine + .049*swell;
    float mirror = smoothstep(.13,.34,altitude);
    return vec3(.72,.97,1.06)*sheen*mirror;
}

vec3 dark(vec3 c, Here h) {
    if(h.r<1.25) return c;
    if(h.lamp>=1.) return c;

    vec2 bearing = h.ray.xz / max(length(h.ray.xz), .0001);
    vec3 light = rainSky(h.ray, bearing);
    if(h.sky) return c + (1.-h.lamp)*laid(light);

    float r = h.r;
    vec2 p = h.at.xz;

    // Keep the middle distance in ink. The first veil lies low over
    // grass, then the whole scene tends toward the distant sky.
    float farRain = smoothstep(23., 68., r);
    float wet = smoothstep(3.8, 12., r);
    float low = 1.-smoothstep(.42, 3.4, h.at.y-h.lie.x);
    float sheet = .76 + .41*bumps(p*.12);
    float drift = smoothstep(18.6, 26., r);
    vec3 air = light*(.25*drift+.29*farRain) +
               pearl*low*sheet*(.006*wet + .060*drift);
    float meadow = smoothstep(.79,.98,h.lie.z)*smoothstep(.68,2.18,h.lay.x)
                 * smoothstep(.08,2.,h.lay.y);
    air += pearl*low*meadow*sheet*.071*smoothstep(19.,24.,r)*(1.-farRain);

    vec3 bounce;
    vec3 base = c;
    float channel = smoothstep(.36,1.8,h.lay.w);
    float pool = (1.-smoothstep(.03,.42,h.lay.y)) *
                 smoothstep(.87,.98,h.face.y);
    // At retaining walls the height map can put road under a vertical
    // face. Only let the actual floor carry the reflection.
    if((h.ground && h.face.y>.43) || pool>0.) {
        vec3 loam = texture2D(soil, p/9.3).rgb;
        float wetPatch = smoothstep(.42,.64,loam.b);
        float grit = (bumps(3.*p)-.5)*(1.-smoothstep(8.,19.,r));
        float grain = .43*loam.r+.26*grit+.57*bumps(p*1.14);
        float verge = h.lay.x + .31*(grain-.5);
        float way = 1.-smoothstep(.025,.16,verge);
        float stone = 1.-smoothstep(.12,.52,h.lie.z);
        float slope = 1.-smoothstep(.90,.965,h.up.y);
        float hard = max(way,stone);

        // The gravel catches more sky than the turf. The dark soil at
        // the foot of a bank breaks up the reflection along the verge.
        float wetRoad = mix(.164,.243,wetPatch)*(.62+.77*grain);
        // The rain stands along a way's two edges, broken where it is not low, and in what is worn down between.
        float stands = exp(-pow((h.lay.x+.62)/.42,2.))*smoothstep(.38,.58,heaps(p/2.2)) + .7*smoothstep(-.5,-1.,h.lay.x)*smoothstep(.55,.70,heaps(p/3.4+4.));
        wetRoad *= .70+.95*min(1.,stands);
        wetRoad *= (1.-.5*slope*(1.-smoothstep(.3,.76,h.lay.w)))*(1.+.13*channel);
        float paving = (.077+.10*wetPatch)*(1.-.26*slope);
        float faceLight = dot(h.up.xz,vec2(.8,-.6));
        float grass = mix(.159,.066+.041*faceLight,slope)*(.39+1.17*grain);
        grass += .035*(1.-slope)*meadow;
        float exposure = .083+.917*smoothstep(.47,1.1,verge);
        float silver = mix(grass*exposure,mix(wetRoad,paving,stone),hard);
        base *= mix(.29+.47*exposure,1.,max(way,.9*stone));
        bounce = silver * mix(vec3(.78,.91,.81), vec3(.66,.95,1.04), hard);
        if(pool>0.) {
            bounce = mix(bounce, rainWater(p, bearing, abs(h.ray.y), r), pool);
            air *= 1.-.58*pool;
        }
        bounce *= smoothstep(3.8,mix(9.,5.45,way*(1.-stone)),r);
    } else {
        // Rain runs in long dark streaks down stone. Only the upper
        // planes and the nearest wet walls return a little of the strip.
        float cap = smoothstep(.65, .98, h.face.y);
        float upright = 1.-smoothstep(.02,.17,abs(h.face.y));
        float run = bumps(vec2(p.x*.94+p.y*1.31,h.at.y*.38));
        float side = .75 + .25*dot(h.face.xz,vec2(.6,-.8));
        float glint = (.026+.126*run)*side*upright + .124*cap;
        glint *= .64+.25*channel+.19*(1.-smoothstep(.1,1.2,h.lay.x));
        base *= 1.-.11*upright*channel;
        bounce = pearl * smoothstep(1.25,1.82,r) * glint*(1.-smoothstep(10.,18.,r));
        if(h.ground) bounce *= smoothstep(3.8,5.,r);
    }

    // Retain the detail already above the reflection, with just one
    // pass through the print threshold for the newly exposed values.
    // Far off the ground gives back whatever burns there.
    bounce = mix(bounce, bounce*vec3(1.5,.96,.56), .75*smoothstep(.45,.95,glowAt(h.ray))*smoothstep(9.,24.,r));
    vec3 finish = max(base, laid(bounce*(1.-.68*drift-.31*farRain)+air));
    return c + (1.-h.lamp)*(finish-c);
}
