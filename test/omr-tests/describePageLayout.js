'use strict'

/**
 * What `readPageLayout` found on a page, as JSON to compare, in two parts:
 *
 *   - what the detector gave: the size the page was read at, the staff space
 *     the ink showed, every detection kept after the fingering filter, and the
 *     link model's weights (from `copista-meta.json`), which the front end uses
 *     to tell which staves a bar line joins;
 *   - `layout`, what the front end made of it: symbols with their staff and bar,
 *     staves and systems.
 *
 * The first part is all the front end needs besides the page, so the front end
 * is checked from it on every clone, and the detector only where the models are.
 *
 * It is used on both sides of the check: by tools/omr/dump-musicocr-layout.mjs
 * on MusicOCR's own modules, to make the expected files, and by
 * scripts/omr-tests.js on the port. The two big images of the layout (the
 * cleaned page and its ink mask) are kept only as a SHA-256 of their bytes.
 * Numbers are kept as they are: upstream rounds what it keeps (confidences to
 * 1/1000, boxes to 1/10 px), so the same networks give the same JSON.
 */

import crypto from 'node:crypto'

export default function describePageLayout ({ detections, imgsz, ink, linksModel, layout }) {
  const hashOf = (image) => image
    ? `${image.width}x${image.height} ${crypto.createHash('sha256').update(image.data).digest('hex')}`
    : null
  return {
    imgsz,
    ink,
    detections,
    linksModel,
    layout: {
      width: layout.width,
      height: layout.height,
      sp: layout.sp,
      ink: layout.ink,
      staves: layout.staves,
      systems: layout.systems,
      symbols: layout.syms.map((symbol) => ({
        i: symbol.i,
        cls: symbol.cls,
        p: symbol.p,
        n: symbol.n,
        box: symbol.box,
        post: [ ...symbol.post ],
        attrs: symbol.attrs,
        attrP: symbol.attrP,
        attrDist: symbol.attrDist,
        staff: symbol.staff,
        bar: symbol.bar,
        synthetic: symbol.synthetic,
        det: symbol.det,
        cand: symbol.cand
      })),
      page: hashOf(layout.page),
      mask: hashOf(layout.mask)
    }
  }
}
