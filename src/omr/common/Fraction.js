'use strict'

/**
 * Python's fractions.Fraction, on safe integers. Immutable.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's py.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import gcd from '#msq/omr/common/gcd.js'

export default class Fraction {
  constructor (n, d = 1) {
    if (d === 0) {
      throw new Error('Fraction with zero denominator')
    }
    if (!Number.isInteger(n) || !Number.isInteger(d)) {
      throw new Error(`Fraction needs integers, got ${n}/${d}`)
    }
    const g = gcd(n, d)
    const sign = d < 0 ? -1 : 1
    this.n = (sign * n) / g
    this.d = (sign * d) / g
  }

  static of (x) {
    return x instanceof Fraction ? x : new Fraction(x)
  }

  add (o) {
    const b = Fraction.of(o)
    return new Fraction(this.n * b.d + b.n * this.d, this.d * b.d)
  }

  sub (o) {
    const b = Fraction.of(o)
    return new Fraction(this.n * b.d - b.n * this.d, this.d * b.d)
  }

  mul (o) {
    const b = Fraction.of(o)
    return new Fraction(this.n * b.n, this.d * b.d)
  }

  div (o) {
    const b = Fraction.of(o)
    return new Fraction(this.n * b.d, this.d * b.n)
  }

  neg () {
    return new Fraction(-this.n, this.d)
  }

  cmp (o) {
    const b = Fraction.of(o)
    return this.n * b.d - b.n * this.d
  }

  eq (o) {
    return this.cmp(o) === 0
  }

  lt (o) {
    return this.cmp(o) < 0
  }

  le (o) {
    return this.cmp(o) <= 0
  }

  gt (o) {
    return this.cmp(o) > 0
  }

  ge (o) {
    return this.cmp(o) >= 0
  }

  /** Python's a % b for fractions (b > 0). */
  mod (o) {
    const b = Fraction.of(o)
    const q = Math.floor((this.n * b.d) / (b.n * this.d))
    return this.sub(b.mul(q))
  }

  isZero () {
    return this.n === 0
  }

  valueOf () {
    return this.n / this.d
  }

  toString () {
    return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}`
  }

  /** A canonical key, for Map / Set membership. */
  key () {
    return `${this.n}/${this.d}`
  }
}
