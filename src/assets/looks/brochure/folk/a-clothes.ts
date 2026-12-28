import { type Cut, gold, ink, loft, paper, PI } from '../ink.ts'
import { black, bone, brass, end, oak, oval, petrol, rail, scarlet, sides, tape, tar, tin } from '../still/a-common.ts'
import type { FolkKit } from './seam.ts'

const night = '#1e2a4b', damson = '#362433', yellow = '#ffcd29', leather = '#8c4024', russet = '#cd6832'

function peaked(m: Cut, color: string, band: string, badge: string) {
  m.lathe((_, j) => j === 1 ? band : color, [[.054, .153, .17], [.092, .168, .178], [.133, .177, .19],
    [.201, .213, .207, 0, .019], [.234, .185, .188, 0, .019]], 8)
  m.lathe(black, [[.042, .158, .114, 0, .132], [.079, .161, .133, 0, .125]], 7)
  oval(m, badge, 0, .163, .228, .048, .054, 7)
}

export const bandmaster: FolkKit = {
  size: [1.23, 1.014, 1.195], skin: '#c77c4d', hair: '#ece1cb', trousers: night, shirt: scarlet, accent: gold,
  hat(m) {
    peaked(m, scarlet, night, gold)
    for (const s of sides) tape(m, bone, [0, -.039, .157], [s * .082, -.068, .126], .032)
  },
  gear(m) {
    m.lathe((_, j) => j ? scarlet : night, [[-.163, .233, .178], [-.13, .237, .173], [.126, .193, .158], [.351, .234, .151]], 8, false)
    for (const s of sides) {
      m.box(gold, s * .192, .458, 0, .154, .052, .219)
      m.box('#ffd976', s * .261, .408, 0, .06, .098, .214)
    }
    for (const y of [.104, .196, .288]) {
      m.panel(night, 0, y, .157, .233, .027)
      for (const s of sides) oval(m, gold, s * .098, y, .165, .032, .03, 6)
    }
    m.box(gold, .357, .419, .354, .084, .081, .085)
    m.box(night, 0, .465, .112, .164, .068, .046)
    m.beam(brass, [.209, -.102, .086], [.356, .419, .354], .022)
    m.beam('#ffffff', [.348, .398, .348], [.502, .934, .516], .043)
  },
}

export const reporter: FolkKit = {
  size: [1, .935, .965], skin: '#eab181', hair: '#79402c', trousers: '#524245', shirt: '#dbad71', accent: bone,
  hat(m) {
    m.lathe((_, j) => [oak, end, '#bd8250', '#c9955e'][j]!, [
      [.068, .281, .252], [.094, .282, .249], [.104, .174, .173], [.254, .141, .167, 0, -.037], [.226, .096, .103, 0, -.041]], 9)
    m.lathe(damson, [[.108, .177, .176], [.157, .171, .181, 0, -.011]], 9, false)
    m.at([-.119, .24, .132], -.78, () => {
      m.panel(paper, 0, 0, 0, .139, .18)
      m.panel(redInk, 0, .047, .004, .103, .032)
      m.panel(ink, 0, .002, .004, .089, .017)
    }, 1, .338)
  },
  gear(m) {
    m.lathe((_, j) => j === 1 ? oak : '#dbad71', [[-.375, .287, .241], [.009, .203, .158], [.071, .207, .147]], 8, false)
    for (const s of sides) {
      m.tri('#ffe3ac', [s * .201, .424, .089], [s * .091, .52, .11], [s * .047, .251, .162])
      tape(m, damson, [s * .126, .456, .128], [.147 + s * .119, .129, .195], .023)
    }
    // Camera slung to one side, pad propped open on the other.
    m.at([.147, .106, .188], .22, () => {
      m.box(black, 0, 0, 0, .272, .158, .106)
      m.box(tin, 0, .067, 0, .28, .038, .113)
      loft(m, [[.041, 0, .071, .071], [.098, 0, .071, .071], [.124, 0, .052, .052]], j => j ? tin : tar, 7)
      oval(m, ink, 0, 0, .126, .046, .046)
      oval(m, paper, -.017, .019, .13, .014, .012, 5)
    })
    m.at([-.11, .233, .346], -.18, () => {
      m.box(redInk, 0, 0, 0, .24, .034, .309)
      m.box(paper, 0, .024, 0, .216, .028, .279)
      for (let i = 0; i < 4; i++) m.at([-.015, .041, .094 - .044 * i], 0, () => m.panel(ink, 0, 0, 0, .154 - .022 * i, .01), 1, 0, -PI / 2)
    }, 1, -.064, -.426)
    tape(m, leather, [-.154, .435, .112], [-.172, .269, .33], .029)
    m.beam(gold, [-.049, .276, .351], [.068, .437, .444], .024)
  },
}

const redInk = '#b73129', leaf = '#12824f'
export const gardener: FolkKit = {
  size: [1.066, .948, 1], skin: '#975334', hair: '#291d2b', trousers: '#324e4a', shirt: '#ffb955', accent: bone,
  hat(m) {
    m.lathe((_, j) => j ? scarlet : damson, [[-.147, .094, .088, 0, -.101], [.022, .164, .171, 0, -.015],
      [.141, .169, .179, 0, -.023], [.206, .089, .103, 0, -.019]], 8)
    for (const s of sides) {
      m.tri(scarlet, [0, .01, -.163], [.066 * s, .107, -.133], [.162 * s, -.114, -.289])
      for (const x of [.049, .124]) oval(m, bone, s * x, .1, x < .08 ? .164 : .111, .018, .019, 5)
    }
  },
  gear(m) {
    m.quad(leaf, [-.258, -.344, .265], [.258, -.344, .265], [.181, .063, .145], [-.181, .063, .145])
    m.panel(leaf, 0, .238, .156, .334, .371)
    m.at([0, -.115, .203], 0, () => m.panel('#57bd65', 0, 0, .005, .266, .148), 1, 0, -.29)
    for (const s of sides) tape(m, leaf, [s * .123, .478, -.071], [-s * .134, .044, -.152], .062)
    m.panel('#196642', 0, .279, .163, .244, .115)
    m.at([.016, .031, .396], .083, () => {
      m.lathe((_, j) => [tin, petrol, tin][j]!, [[-.158, .196, .149], [-.118, .208, .157], [.113, .208, .159], [.141, .188, .146]], 7)
      m.disc(tar, 0, .144, 0, .113, .096, 7)
      m.beam(tin, [0, -.102, .098], [.081, .127, .431], .083)
      m.post(gold, .082, .141, .436, .052, .071, .107, 6)
      for (const s of sides) rail(m, tin, [.169 * s, .085, 0], [.119 * s, .246, 0], .035)
      m.box(end, 0, .247, 0, .277, .054, .052)
    }, 1, 0, .197)
    tape(m, end, [.134, .419, .103], [.085, .27, .44], .036)
    for (const s of sides) m.tri(scarlet, [.01, .014, -.159], [.071 * s, .003, -.188], [.101 * s, -.184, -.193])
  },
}

export const postman: FolkKit = {
  size: [.98, 1.005, 1], skin: '#df9666', hair: '#483026', trousers: night, shirt: '#246bc1', accent: scarlet,
  hat(m) { peaked(m, '#215596', scarlet, bone) },
  gear(m) {
    for (const z of sides) {
      tape(m, leather, [-.132, .486, .102 * z], [-.009, .349, .164 * z], .077)
      tape(m, leather, [-.009, .349, .164 * z], [.254, .035, .151 * z], .077)
    }
    m.at([.244, -.084, -.089], 1.02, () => {
      m.box(leather, 0, 0, 0, .39, .316, .188)
      m.box(russet, 0, .064, .099, .406, .218, .052)
      for (const s of sides) {
        m.box(end, .126 * s, -.02, .131, .053, .239, .026)
        m.panel(gold, s * .126, -.068, .146, .064, .053)
      }
      m.at([-.032, .199, .008], 0, () => {
        m.panel(paper, 0, 0, 0, .284, .232)
        m.panel(scarlet, .091, .041, .003, .052, .052)
        m.panel(ink, -.033, .016, .003, .101, .017)
      }, 1, -.235)
    }, 1, -.116)
  },
}

export const walker: FolkKit = {
  size: [1.08, 1.025, .95], skin: '#b9724c', hair: '#633a25', trousers: '#b9724c', shirt: yellow, accent: '#f28525', beard: true,
  hat(m) {
    m.lathe((_, j) => j ? yellow : '#e88e22', [[-.033, .146, .172, 0, -.074], [.086, .175, .191, 0, -.036],
      [.183, .146, .175, 0, -.03], [.222, .063, .103, 0, -.062]], 8)
    m.lathe(yellow, [[.062, .167, .172, 0, .114], [.096, .167, .157, 0, .105]], 7)
  },
  gear(m) {
    m.lathe((_, j) => j ? yellow : '#474f46', [[-.296, .235, .229, 0, .044], [-.115, .232, .184], [.153, .199, .15]], 8, false)
    for (const s of sides) m.box('#394943', .123 * s, -.132, .181, .219, .202, .322)
    m.panel(ink, 0, .249, .149, .022, .42)
    m.box('#eb9625', 0, .421, -.127, .41, .143, .102)
    tape(m, end, [.15, .479, .108], [-.146, .097, .191], .056)
    m.at([-.098, .068, .194], -.521, () => {
      m.box(leather, 0, 0, 0, .329, .317, .063)
      m.panel(bone, 0, 0, .034, .273, .244)
      tape(m, petrol, [-.12, -.105, .038], [.057, .094, .038], .047)
      tape(m, scarlet, [-.09, .074, .04], [.096, -.03, .04], .02)
      m.panel(russet, 0, .124, .043, .311, .078)
    }, 1, -.263)
  },
}

export const small: FolkKit = {
  size: [.703, .582, .691], skin: '#f4b07b', hair: '#55282b', trousers: '#f4b07b', shirt: '#f4355e', accent: paper,
  hat(m) {
    m.lathe(damson, [[.013, .168, .161, 0, -.027], [.149, .189, .194, 0, -.039], [.22, .121, .134, 0, -.049]], 8)
    for (const s of sides) {
      m.post(damson, s * .21, .071, -.067, .091, .182, .079, 6)
      m.box(yellow, s * .178, .15, -.013, .069, .117, .086)
    }
  },
  gear(m) {
    m.lathe((_, j) => j === 1 ? paper : yellow, [[-.393, .481, .39], [-.352, .467, .389],
      [-.304, .445, .339], [.028, .188, .148]], 9, false)
    // Upside down by one long woollen leg, the other floppy and bent.
    m.at([.239, -.054, .221], .16, () => {
      m.beam(bone, [-.074, .063, -.15], [0, 0, 0], .079)
      m.beam(bone, [0, 0, 0], [.113, -.206, .071], .079)
      m.beam(bone, [.126, -.231, .071], [.269, -.169, .071], .076)
      m.post(russet, .133, -.302, .067, .118, .231, .092, 6)
      m.post(bone, .133, -.494, .067, .111, .204, .151, 7)
      for (const s of sides) {
        m.box(bone, .133 + s * .067, -.654, .066, .069, .178, .054)
        m.panel(black, .133 + s * .051, -.502, .196, .037, .036)
      }
      m.panel(leather, .133, -.445, .21, .049, .045)
    })
  },
}

export const minder: FolkKit = {
  size: [1.082, 1.007, .97], skin: '#b86d45', hair: damson, trousers: '#354675', shirt: '#8053ac', accent: '#ffdfac',
  hat(m) {
    m.lathe(damson, [[-.082, .144, .124, 0, -.067], [.089, .166, .158, 0, -.019], [.183, .136, .124, 0, -.036]], 8)
    m.lathe(damson, [[.106, .093, .087, 0, -.099], [.177, .138, .142, 0, -.142], [.248, .081, .091, 0, -.129]], 7)
    m.lathe('#f79738', [[.042, .171, .164, 0, -.027], [.091, .169, .173, 0, -.025]], 8, false)
  },
  gear(m) {
    for (const s of sides) m.tri(bone, [s * .184, .429, .082], [s * .071, .514, .083], [s * .083, .353, .142])
    m.lathe((_, j) => j ? '#ffc162' : bone, [[.218, .212, .145], [.276, .233, .151], [.314, .232, .156]], 8, false)
    for (const s of sides) oval(m, gold, s * .152, -.066, .005, .027, .035, 6)
    m.at([-.162, -.044, -.061], -.52, () => {
      m.box(damson, 0, 0, 0, .226, .179, .141)
      m.box('#f79738', 0, .036, -.069, .24, .122, .057)
    })
  },
}
