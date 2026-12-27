/**
 * The trigonometry and hypot the rules use, written in JavaScript from + - * / and sqrt alone, so the same seed makes
 * the same park on every machine and every Node (R189 (4)).
 *
 * ECMAScript leaves the last bit of Math.sin, cos, tan, atan, atan2, asin, hypot and pow to the engine. V8 computes
 * them in C++ compiled for each processor and has changed how across versions, so a Mac may answer one bit away from a
 * PC, and a one-bit change in Math.sin's results moves the level of five of the six test places (all but thin): the
 * five his side's Mac failed on main 0f785d36. The four operations and sqrt are exact in IEEE 754 (correctly rounded
 * on every processor) and JavaScript never fuses a multiply into an add, so these functions answer the same anywhere.
 *
 * Each follows the steps of V8's own (fdlibm's sin, cos, atan and atan2 as V8 ships them in src/base/ieee754.cc;
 * hypot as src/builtins/math.tq), so on a PC they answer as Node does and every pinned level stays as it was
 * (exactMath.test.ts compares them with Math on many inputs). Angles past 2^19 pi / 2, which no rule reaches, are
 * reduced in integers rather than by fdlibm's tables: exact, and almost always the same bits.
 */

const F64 = new Float64Array(1)
const U32 = new Uint32Array(F64.buffer)
const U64 = new BigUint64Array(F64.buffer)
// The high word holds the sign, the exponent and the top 20 bits of the fraction (little-endian, as every machine
// Node runs on).
const HI = 1
const LO = 0

function highWord(x: number): number {
  F64[0] = x
  return U32[HI]! | 0
}

function lowWord(x: number): number {
  F64[0] = x
  return U32[LO]!
}

/** The double with this high word and a zero low word. */
function withHighWord(hi: number): number {
  U32[HI] = hi >>> 0
  U32[LO] = 0
  return F64[0]!
}

/** 2^e for a normal power (-1022 <= e <= 1023), from its bits. */
const pow2 = (e: number): number => withHighWord((e + 1023) << 20)

// ---------------------------------------------------------------- sin and cos

const S1 = -1.66666666666666324348e-1
const S2 = 8.33333333332248946124e-3
const S3 = -1.98412698298579493134e-4
const S4 = 2.75573137070700676789e-6
const S5 = -2.50507602534068634195e-8
const S6 = 1.58969099521155010221e-10

/** fdlibm's __kernel_sin: sin(x + y) for |x| <= pi / 4, y the tail of x when iy is 1. */
function kernelSin(x: number, y: number, iy: number): number {
  const ix = highWord(x) & 0x7fffffff
  if (ix < 0x3e400000 && Math.trunc(x) === 0) return x // |x| < 2^-27
  const z = x * x
  const v = z * x
  const r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)))
  if (iy === 0) return x + v * (S1 + z * r)
  return x - (z * (0.5 * y - v * r) - y - v * S1)
}

const C1 = 4.16666666666666019037e-2
const C2 = -1.38888888888741095749e-3
const C3 = 2.48015872894767294178e-5
const C4 = -2.75573143513906633035e-7
const C5 = 2.08757232129817482790e-9
const C6 = -1.13596475577881948265e-11

/** fdlibm's __kernel_cos: cos(x + y) for |x| <= pi / 4. */
function kernelCos(x: number, y: number): number {
  const ix = highWord(x) & 0x7fffffff
  if (ix < 0x3e400000 && Math.trunc(x) === 0) return 1 // |x| < 2^-27
  const z = x * x
  const r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))))
  if (ix < 0x3fd33333) return 1 - (0.5 * z - (z * r - x * y)) // |x| < 0.3
  const qx = ix > 0x3fe90000 ? 0.28125 : withHighWord(ix - 0x00200000) // x / 4
  const hz = 0.5 * z - qx
  const a = 1 - qx
  return a - (hz - (z * r - x * y))
}

const INV_PIO2 = 6.36619772367581382433e-1
const PIO2_1 = 1.57079632673412561417 // the first 33 bits of pi / 2
const PIO2_1T = 6.07710050650619224932e-11 // pi / 2 - PIO2_1
const PIO2_2 = 6.0771005063039659766e-11 // the next 33 bits
const PIO2_2T = 2.02226624879595063154e-21 // pi / 2 - (PIO2_1 + PIO2_2)
const PIO2_3 = 2.0222662487111664558e-21 // the next 33 bits
const PIO2_3T = 8.47842766036889956997e-32 // pi / 2 - (PIO2_1 + PIO2_2 + PIO2_3)

// The high words of n pi / 2 for n = 1..32 (fdlibm's npio2_hw), where the first step may cancel too far.
const NPIO2_HW = [
  0x3ff921fb, 0x400921fb, 0x4012d97c, 0x401921fb, 0x401f6a7a, 0x4022d97c, 0x4025fdbb, 0x402921fb, 0x402c463a,
  0x402f6a7a, 0x4031475c, 0x4032d97c, 0x40346b9c, 0x4035fdbb, 0x40378fdb, 0x403921fb, 0x403ab41b, 0x403c463a,
  0x403dd85a, 0x403f6a7a, 0x40407e4c, 0x4041475c, 0x4042106c, 0x4042d97c, 0x4043a28c, 0x40446b9c, 0x404534ac,
  0x4045fdbb, 0x4046c6cb, 0x40478fdb, 0x404858eb, 0x404921fb,
]

// The reduced angle's head and tail, set by remPio2.
let Y0 = 0
let Y1 = 0

/** fdlibm's __ieee754_rem_pio2: x - n pi / 2 into Y0 + Y1, returning n. For finite |x| > pi / 4. */
function remPio2(x: number): number {
  const hx = highWord(x)
  const ix = hx & 0x7fffffff
  if (ix < 0x4002d97c) {
    // |x| < 3 pi / 4: n is 1 or -1
    if (hx > 0) {
      let z = x - PIO2_1
      if (ix !== 0x3ff921fb) {
        Y0 = z - PIO2_1T
        Y1 = z - Y0 - PIO2_1T
      } else {
        z -= PIO2_2
        Y0 = z - PIO2_2T
        Y1 = z - Y0 - PIO2_2T
      }
      return 1
    }
    let z = x + PIO2_1
    if (ix !== 0x3ff921fb) {
      Y0 = z + PIO2_1T
      Y1 = z - Y0 + PIO2_1T
    } else {
      z += PIO2_2
      Y0 = z + PIO2_2T
      Y1 = z - Y0 + PIO2_2T
    }
    return -1
  }
  if (ix > 0x413921fb) return remPio2Large(x)
  // |x| <= 2^19 pi / 2
  const t = Math.abs(x)
  const n = Math.trunc(t * INV_PIO2 + 0.5)
  let r = t - n * PIO2_1
  let w = n * PIO2_1T
  Y0 = r - w
  if (n >= 32 || ix === NPIO2_HW[n - 1]) {
    const j = ix >> 20
    let i = j - ((highWord(Y0) >> 20) & 0x7ff)
    if (i > 16) {
      // a second step, good to 118 bits
      let u = r
      w = n * PIO2_2
      r = u - w
      w = n * PIO2_2T - (u - r - w)
      Y0 = r - w
      i = j - ((highWord(Y0) >> 20) & 0x7ff)
      if (i > 49) {
        // a third, good to 151 bits
        u = r
        w = n * PIO2_3
        r = u - w
        w = n * PIO2_3T - (u - r - w)
        Y0 = r - w
      }
    }
  }
  Y1 = r - Y0 - w
  if (hx < 0) {
    Y0 = -Y0
    Y1 = -Y1
    return -n
  }
  return n
}

// pi with 1264 bits after the point, from Machin's formula in integers, and 2 / pi from it with 1200: the reduction of
// angles past 2^19 pi / 2 (Payne and Hanek).
const FIXED_BITS = 1264n
const TWO_OVER_PI_BITS = 1200n
const PI_FIXED = (() => {
  const one = 1n << FIXED_BITS
  const arctanInv = (n: bigint): bigint => {
    let sum = 0n
    let term = one / n
    const n2 = n * n
    for (let k = 1n; term !== 0n; k += 2n) {
      sum += (k & 3n) === 1n ? term / k : -(term / k)
      term /= n2
    }
    return sum
  }
  return 16n * arctanInv(5n) - 4n * arctanInv(239n)
})()
const TWO_OVER_PI = ((2n << FIXED_BITS) << TWO_OVER_PI_BITS) / PI_FIXED
const PIO2_FIXED_106 = PI_FIXED >> (FIXED_BITS - 105n) // pi / 2 with 106 bits after the point

/** An integer over 2^scale as the nearest double (its top 53 bits, rounded half up). */
function fixedToDouble(v: bigint, scale: number): number {
  const negative = v < 0n
  let a = negative ? -v : v
  const width = a.toString(2).length
  let shift = width - 53
  if (shift > 0) {
    a = (a + (1n << BigInt(shift - 1))) >> BigInt(shift)
  } else shift = 0
  const d = Number(a) * pow2(shift - scale)
  return negative ? -d : d
}

/** A double as an integer over 2^scale (exact when its last bit lies at or above 2^-scale). */
function doubleToFixed(d: number, scale: number): bigint {
  F64[0] = d
  const bits = U64[0]!
  const exp = Number((bits >> 52n) & 0x7ffn)
  const mant = exp === 0 ? bits & 0xfffffffffffffn : (bits & 0xfffffffffffffn) | 0x10000000000000n
  const shift = BigInt((exp === 0 ? -1074 : exp - 1075) + scale)
  const a = shift >= 0n ? mant << shift : mant >> -shift
  return d < 0 ? -a : a
}

/** x - n pi / 2 for |x| > 2^19 pi / 2, in integers: Y0 the rounded angle, Y1 its tail. Returns n. */
function remPio2Large(x: number): number {
  F64[0] = x
  const bits = U64[0]!
  const e = BigInt(Number((bits >> 52n) & 0x7ffn) - 1075)
  const m = (bits & 0xfffffffffffffn) | 0x10000000000000n
  const prod = m * TWO_OVER_PI // |x| 2 / pi with 1200 - e bits after the point
  const point = TWO_OVER_PI_BITS - e
  let n = Number((prod >> point) & 7n)
  let frac = prod & ((1n << point) - 1n)
  if (frac >= 1n << (point - 1n)) {
    frac -= 1n << point
    n += 1
  }
  // r = frac / 2^point * pi / 2, an integer over 2^212.
  const r = (frac >> (point - 106n)) * PIO2_FIXED_106
  Y0 = fixedToDouble(r, 212)
  Y1 = fixedToDouble(r - doubleToFixed(Y0, 212), 212)
  if (x < 0) {
    Y0 = -Y0
    Y1 = -Y1
    n = -n
  }
  return n
}

/** sin(x), the same bits on every machine. */
export function sin(x: number): number {
  const ix = highWord(x) & 0x7fffffff
  if (ix <= 0x3fe921fb) return kernelSin(x, 0, 0)
  if (ix >= 0x7ff00000) return NaN
  switch (remPio2(x) & 3) {
    case 0:
      return kernelSin(Y0, Y1, 1)
    case 1:
      return kernelCos(Y0, Y1)
    case 2:
      return -kernelSin(Y0, Y1, 1)
    default:
      return -kernelCos(Y0, Y1)
  }
}

/** cos(x), the same bits on every machine. */
export function cos(x: number): number {
  const ix = highWord(x) & 0x7fffffff
  if (ix <= 0x3fe921fb) return kernelCos(x, 0)
  if (ix >= 0x7ff00000) return NaN
  switch (remPio2(x) & 3) {
    case 0:
      return kernelCos(Y0, Y1)
    case 1:
      return -kernelSin(Y0, Y1, 1)
    case 2:
      return -kernelCos(Y0, Y1)
    default:
      return kernelSin(Y0, Y1, 1)
  }
}

const T = [
  3.33333333333334091986e-1, 1.33333333333201242699e-1, 5.39682539762260521377e-2, 2.18694882948595424599e-2,
  8.86323982359930005737e-3, 3.59207910759131235356e-3, 1.45620945432529025516e-3, 5.88041240820264096874e-4,
  2.46463134818469906812e-4, 7.8179444293955709230e-5, 7.14072491382608190305e-5, -1.85586374855275456654e-5,
  2.59073051863633712884e-5,
] as const
const PIO4 = 7.85398163397448278999e-1
const PIO4_LO = 3.06161699786838301793e-17

/** The double with x's high word and a zero low word. */
const clearLow = (x: number): number => withHighWord(highWord(x))

/** -1 / (x + r) computed carefully, w = x + r. */
function minusInverse(x: number, r: number, w: number): number {
  const z = clearLow(w)
  const v = r - (z - x)
  const a = -1 / w
  const t = clearLow(a)
  const s = 1 + t * z
  return t + a * (s + t * v)
}

/** fdlibm's __kernel_tan: tan(x + y) for |x| <= pi / 4 when iy is 1, -1 / tan when iy is -1. */
function kernelTan(x: number, y: number, iy: number): number {
  const hx = highWord(x)
  const ix = hx & 0x7fffffff
  if (ix < 0x3e300000 && Math.trunc(x) === 0) {
    // |x| < 2^-28
    if ((ix | lowWord(x) | (iy + 1)) === 0) return 1 / Math.abs(x)
    if (iy === 1) return x
    return minusInverse(x, y, x + y)
  }
  if (ix >= 0x3fe59428) {
    // |x| >= 0.6744
    if (hx < 0) {
      x = -x
      y = -y
    }
    x = PIO4 - x + (PIO4_LO - y)
    y = 0
  }
  const z = x * x
  let w = z * z
  let r = T[1] + w * (T[3] + w * (T[5] + w * (T[7] + w * (T[9] + w * T[11]))))
  const v = z * (T[2] + w * (T[4] + w * (T[6] + w * (T[8] + w * (T[10] + w * T[12])))))
  const s = z * x
  r = y + z * (s * (r + v) + y)
  r += T[0] * s
  w = x + r
  if (ix >= 0x3fe59428) return (1 - ((hx >> 30) & 2)) * (iy - 2 * (x - ((w * w) / (w + iy) - r)))
  if (iy === 1) return w
  return minusInverse(x, r, w)
}

/** tan(x), the same bits on every machine (fdlibm's tan). */
export function tan(x: number): number {
  const ix = highWord(x) & 0x7fffffff
  if (ix <= 0x3fe921fb) return kernelTan(x, 0, 1)
  if (ix >= 0x7ff00000) return NaN
  const n = remPio2(x)
  return kernelTan(Y0, Y1, 1 - ((n & 1) << 1))
}

// ---------------------------------------------------------------- atan, atan2, asin

const ATAN_HI = [4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, 1.570796326794896558]
const ATAN_LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17]
const AT = [
  3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.1111110405462355788e-1,
  9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2,
  4.97687799461593236017e-2, -3.6531572744216915527e-2, 1.62858201153657823623e-2,
] as const

/** atan(x), the same bits on every machine (fdlibm's atan). */
export function atan(x: number): number {
  const hx = highWord(x)
  const ix = hx & 0x7fffffff
  let id: number
  if (ix >= 0x44100000) {
    // |x| >= 2^66
    if (Number.isNaN(x)) return NaN
    return hx > 0 ? ATAN_HI[3]! + ATAN_LO[3]! : -ATAN_HI[3]! - ATAN_LO[3]!
  }
  if (ix < 0x3fdc0000) {
    // |x| < 0.4375
    if (ix < 0x3e400000) return x // |x| < 2^-27
    id = -1
  } else {
    x = Math.abs(x)
    if (ix < 0x3ff30000) {
      // |x| < 1.1875
      if (ix < 0x3fe60000) {
        id = 0
        x = (2 * x - 1) / (2 + x)
      } else {
        id = 1
        x = (x - 1) / (x + 1)
      }
    } else if (ix < 0x40038000) {
      // |x| < 2.4375
      id = 2
      x = (x - 1.5) / (1 + 1.5 * x)
    } else {
      id = 3
      x = -1 / x
    }
  }
  const z = x * x
  const w = z * z
  const s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))))
  const s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))))
  if (id < 0) return x - x * (s1 + s2)
  const r = ATAN_HI[id]! - (x * (s1 + s2) - ATAN_LO[id]! - x)
  return hx < 0 ? -r : r
}

const PI = 3.141592653589793116
const PI_LO = 1.2246467991473531772e-16
const PI_O_2 = 1.570796326794896558
const PI_O_4 = 7.85398163397448279e-1

/** atan2(y, x), the same bits on every machine (fdlibm's atan2; specials as Math.atan2). */
export function atan2(y: number, x: number): number {
  if (Number.isNaN(x) || Number.isNaN(y)) return NaN
  const hx = highWord(x)
  const ix = hx & 0x7fffffff
  const lx = lowWord(x)
  const hy = highWord(y)
  const iy = hy & 0x7fffffff
  const ly = lowWord(y)
  if (hx === 0x3ff00000 && lx === 0) return atan(y) // x = 1
  let m = ((hy >>> 31) & 1) | ((hx >>> 30) & 2) // 2 sign(x) + sign(y)
  if ((iy | ly) === 0) return m < 2 ? y : m === 2 ? PI : -PI
  if ((ix | lx) === 0) return hy < 0 ? -PI_O_2 : PI_O_2
  if (ix === 0x7ff00000) {
    if (iy === 0x7ff00000) return [PI_O_4, -PI_O_4, 3 * PI_O_4, -3 * PI_O_4][m]!
    return [0, -0, PI, -PI][m]!
  }
  if (iy === 0x7ff00000) return hy < 0 ? -PI_O_2 : PI_O_2
  const k = (iy - ix) >> 20
  let z: number
  if (k > 60) {
    // |y / x| > 2^60
    z = PI_O_2 + 0.5 * PI_LO
    m &= 1
  } else if (hx < 0 && k < -60) z = 0 // 0 > |y| / x > -2^-60
  else z = atan(Math.abs(y / x))
  switch (m) {
    case 0:
      return z
    case 1:
      return -z
    case 2:
      return PI - (z - PI_LO)
    default:
      return z - PI_LO - PI
  }
}

const PS = [
  1.66666666666666657415e-1, -3.25565818622400915405e-1, 2.01212532134862925881e-1, -4.00555345006794114027e-2,
  7.91534994289814532176e-4, 3.4793310759602116757e-5,
] as const
const QS = [0, -2.40339491173441421878, 2.02094576023350569471, -6.8828397160545329303e-1, 7.70381505559019352791e-2] as const
const PIO2_HI = 1.570796326794896558
const PIO2_LO = 6.12323399573676603587e-17

/** asin(x), the same bits on every machine (fdlibm's asin). */
export function asin(x: number): number {
  const hx = highWord(x)
  const ix = hx & 0x7fffffff
  if (ix >= 0x3ff00000) {
    // |x| >= 1
    if (ix === 0x3ff00000 && lowWord(x) === 0) return x * PIO2_HI + x * PIO2_LO
    return NaN
  }
  const pq = (t: number): number =>
    (t * (PS[0] + t * (PS[1] + t * (PS[2] + t * (PS[3] + t * (PS[4] + t * PS[5])))))) /
    (1 + t * (QS[1] + t * (QS[2] + t * (QS[3] + t * QS[4]))))
  if (ix < 0x3fe00000) {
    // |x| < 0.5
    if (ix < 0x3e400000) return x // |x| < 2^-27
    return x + x * pq(x * x)
  }
  const t = (1 - Math.abs(x)) * 0.5
  const s = Math.sqrt(t)
  let r: number
  if (ix >= 0x3fef3333) {
    // |x| > 0.975
    r = PIO2_HI - (2 * (s + s * pq(t)) - PIO2_LO)
  } else {
    const w = clearLow(s)
    const c = (t - w * w) / (s + w)
    const p = 2 * s * pq(t) - (PIO2_LO - 2 * c)
    const q = PIO4 - 2 * w
    r = PIO4 - (p - q)
  }
  return hx > 0 ? r : -r
}

// ---------------------------------------------------------------- hypot

/**
 * hypot as V8 computes it (src/builtins/math.tq MathHypot): each value over the largest, squared and summed with
 * Kahan's compensation, the root times the largest.
 */
export function hypot(...values: number[]): number {
  let max = 0
  let nan = false
  for (const v of values) {
    const a = Math.abs(v)
    if (Number.isNaN(a)) nan = true
    else if (a > max) max = a
  }
  if (max === Infinity) return Infinity
  if (nan) return NaN
  if (max === 0) return 0
  let sum = 0
  let compensation = 0
  for (const v of values) {
    const n = Math.abs(v) / max
    const summand = n * n - compensation
    const preliminary = sum + summand
    compensation = preliminary - sum - summand
    sum = preliminary
  }
  return Math.sqrt(sum) * max
}

/** hypot of two: V8's steps at two values (the first compensation is always 0), without the array. */
export function hypot2(x: number, y: number): number {
  const a = Math.abs(x)
  const b = Math.abs(y)
  if (a === Infinity || b === Infinity) return Infinity
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN
  const max = a > b ? a : b
  if (max === 0) return 0
  const n1 = a / max
  const n2 = b / max
  return Math.sqrt(n1 * n1 + n2 * n2) * max
}

// ---------------------------------------------------------------- powers

/** x * x: what x ** 2 gives in V8 (fdlibm's pow returns x * x for 2), spelled so no reader wonders. */
export const square = (x: number): number => x * x

/**
 * x to a whole power n >= 0 by repeated products from the left: exact steps, where x ** n leaves its last bit to the
 * engine. It may differ from Math.pow in that bit.
 */
export function powInt(x: number, n: number): number {
  let r = 1
  for (let i = 0; i < n; i++) r *= x
  return r
}

/** The finest fraction of a power `powDyadic` takes: 1/1024. */
const DYADIC_BITS = 10

/**
 * x >= 0 to a power y >= 0 that is a whole number of 1024ths (0.5, 0.25, 1.75): the whole part by `powInt`, each half,
 * quarter and so on by square roots taken in turn, which IEEE fixes to the bit. Another y throws: say it in 1024ths in
 * the data. It may differ from Math.pow in the last bit.
 */
export function powDyadic(x: number, y: number): number {
  const scaled = y * (1 << DYADIC_BITS)
  if (!(x >= 0) || !(y >= 0) || !Number.isInteger(scaled)) throw new Error(`powDyadic(${x}, ${y}): x and y must not be negative and y must be a whole number of 1024ths`)
  let r = powInt(x, Math.floor(y))
  let root = x
  for (let bit = DYADIC_BITS - 1; bit >= 0; bit--) {
    root = Math.sqrt(root)
    if (scaled & (1 << bit)) r *= root
  }
  return r
}

/** e to the minus `t`, for `t` from 0 on, by products alone. */
export const dies = (t: number): number => { let k = Math.max(0, 1 - t / 64); for (let i = 0; i < 6; i++) k *= k; return k }
