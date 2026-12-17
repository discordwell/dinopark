import { DoubleSide, LatheGeometry, MeshStandardMaterial, PlaneGeometry, TorusGeometry, Vector2 } from 'three'
import { cream, iron, mint, ochre, pale, sea, steel, structure, tunnelSection } from '../kit/buildings.ts'
import { part } from '../kit/forms.ts'

// Rugged field carrier with open sides, a short storm canopy and the spare on the tailgate.
export const jeep = structure('prop.jeep', b => {
  const rubber = '#374548', tread = '#485557'
  function wheel(x: number, y: number, z: number, spare = false) {
    const sections = [[.20,-.142],[.32,-.155],[.407,-.105],[.419,-.061],
      [.419,.061],[.407,.105],[.32,.155],[.20,.142]]
    const tyre = new LatheGeometry(sections.map(([r, h]) => new Vector2(r, h)), 16)
    if (spare) tyre.rotateX(Math.PI / 2)
    else tyre.rotateZ(Math.PI / 2)
    part(b.g, b.m, tyre, rubber, [x, y, z])
    const side = Math.sign(x)
    if (spare) {
      b.bar(cream, [x, y, z-.139], [x, y, z+.13], .222, .222, 14)
      b.bar(steel, [x, y, z-.153], [x, y, z-.13], .108)
    } else {
      b.bar(steel, [x-side*.13,y,z], [x+side*.135,y,z], .226, .226, 14)
      b.bar(cream, [x+side*.134,y,z], [x+side*.149,y,z], .194, .178, 12)
      b.bar(steel, [x+side*.145,y,z], [x+side*.163,y,z], .094, .079)
    }
    for (let i = 0; i < 14; i++) {
      const a = 2*Math.PI*i/14
      const lug = b.box(tread, [x+(spare ? .417*Math.sin(a) : 0), y+.417*Math.cos(a),
        z+(spare ? 0 : .417*Math.sin(a))], spare ? [.067,.018,.188] : [.188,.018,.067])
      if (spare) lug.rotation.z = -a
      else lug.rotation.x = a
    }
  }
  b.course(iron, [0,.55,-.02], [1.41,.30,3.82], .14)
  for (const z of [-1.27,1.35]) {
    b.bar(iron, [-.84,.43,z], [.84,.43,z], .102)
    for (const s of [-1,1]) wheel(s*.836,.426,z)
  }
  const sideWall: [number, number][] = [[-1.94,.65],[-1.94,1.17],[-1.78,1.23],[-.79,1.23],
    [-.52,.86],[.30,.86],[.62,1.16],[1.96,1.10],[2.06,.98],[2.06,.64]]
  b.course(sea,[0,.736,-.02],[1.55,.18,3.89],.07)
  b.box(sea,[0,1.008,1.34],[1.54,.25,1.37])
  b.box(sea,[0,1.035,-1.88],[1.52,.33,.12])
  for (const s of [-1,1]) {
    tunnelSection(b, sideWall, s < 0 ? -.78 : .68, s < 0 ? -.68 : .78, sea)
    // Returned wheel flares overhang the tread. The sill drops between the axles.
    for (const z of [-1.27,1.35]) {
      const profile: [number,number][] = [[z-.59,.73],[z-.44,.98],[z-.33,1.04],[z+.33,1.04],
        [z+.51,.89],[z+.58,.73],[z+.47,.73],[z+.30,.95],[z-.32,.95],[z-.49,.73]]
      tunnelSection(b, profile, s < 0 ? -1 : .76, s < 0 ? -.76 : 1, cream)
    }
    b.box(iron, [s*.85,.63,-.02], [.22,.084,1.29])
    b.box(mint, [s*.791,.76,-.10], [.035,.081,1.23])
    b.bar(steel, [s*.71,1.04,.55], [s*.69,1.91,.28], .052)
    b.bar(steel, [s*.71,1.10,-1.34], [s*.69,1.89,-.91], .056)
    b.bar(cream, [s*.69,1.89,-.92], [s*.69,1.92,.30], .049)
    b.box(ochre, [s*.785,1.10,-1.36], [.026,.066,.81])
    b.box('#af5d48', [s*.61,.95,-1.95], [.22,.12,.06])
    b.box(steel, [s*.52,.93,.29], [.45,.21,.49])
    b.box('#ae9069', [s*.43,1.05,-.18], [.48,.16,.58])
    b.box('#907b5f', [s*.43,1.30,-.46], [.47,.50,.125]).rotation.x = -.13
  }
  b.box('#ae9069', [0,1.03,-1.31], [1.22,.16,.43])
  b.box(steel, [0,1.20,-1.61], [1.29,.36,.10])
  b.box(iron, [0,1.17,.432], [1.40,.18,.25])
  b.bar(steel, [-.43,1.18,.39], [-.43,1.27,.20], .03)
  part(b.g,b.m,new TorusGeometry(.135,.018,5,14).rotateX(.48),iron,[-.43,1.27,.19])
  // Open cabin behind a raked windshield.
  const windscreen = b.group('windscreen', [0,1.55,.425])
  windscreen.g.rotation.x = -.30
  for (const y of [-.34,.34]) windscreen.box(iron,[0,y,0],[1.47,.055,.078])
  for (const x of [-.70,.70]) windscreen.box(iron,[x,0,0],[.055,.64,.078])
  const glass = new MeshStandardMaterial({ color: '#93c6bd', transparent: true, opacity: .36,
    side: DoubleSide, roughness: .21, depthWrite: false })
  glass.forceSinglePass = true
  part(windscreen.g,glass,new PlaneGeometry(1.37,.65),'#ffffff')
  windscreen.box(steel,[.10,-.18,.057],[.61,.026,.015]).rotation.z = .11
  windscreen.bake()
  b.course(cream, [0,1.959,-.32], [1.69,.082,1.43], .12)
  for (const x of [-.46,.46]) b.box(sea, [x,2.001,-.34], [.16,.002,1.29])
  b.course(cream,[0,1.147,1.33],[1.45,.108,1.42],.14)
  for (const s of [-1,1]) b.box(ochre,[s*.242,1.203,1.36],[.17,.008,.73]).rotation.y = -s*.66
  b.box(steel,[0,.91,2.059],[1.46,.35,.060])
  for (let i = -2; i <= 2; i++) b.box(mint,[i*.135,.91,2.096],[.070,.216,.035])
  for (const s of [-1,1]) b.box('#fff0c6',[s*.554,.95,2.10],[.257,.148,.043])
  b.course(iron,[0,.65,2.115],[1.85,.142,.27],.075)
  b.box(ochre,[0,.72,2.173],[.46,.111,.1])
  b.bar(iron,[-.56,.72,2.16],[-.48,.868,2.16],.041)
  b.bar(iron,[.56,.72,2.16],[.48,.868,2.16],.041)
  b.bar(steel,[-.48,.868,2.16],[.48,.868,2.16],.041)
  wheel(0,1.09,-2.095,true)
})
