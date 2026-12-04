'use strict'

/**
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's front.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import family from '#msq/omr/vocabulary/family.js'

export default class Sym {
  constructor (fields) {
    this.i = fields.i
    this.cls = fields.cls
    this.post = fields.post // Map classId → probability (insertion order kept)
    this.p = fields.p
    this.n = fields.n
    this.box = fields.box
    this.attrs = fields.attrs ?? {}
    this.attrP = fields.attrP ?? {}
    this.attrDist = fields.attrDist ?? {}
    this.staff = -1
    this.bar = -1
    this.synthetic = fields.synthetic ?? false
    this.det = fields.det ?? -1
    this.cand = false
  }

  get fam () {
    return family(this.cls)
  }

  get cx () {
    return (this.box[0] + this.box[2]) / 2
  }

  get cy () {
    return (this.box[1] + this.box[3]) / 2
  }
}
