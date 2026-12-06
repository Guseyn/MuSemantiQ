'use strict'

/**
 * Wrap three InferenceSessions. `ort` is the runtime module (for Tensor).
 * Returns { trunk, verifier, evidence } async functions.
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's runtime.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

import plain from '#msq/omr/detector/plain.js'

export default function createModels (ort, sessions, meta) {
  const tensor = (t, type) => t.tensor ?? new ort.Tensor(type, t.data, t.dims)
  const types = meta.evidence.inputs
  return {
    async trunk (image) {
      const o = await sessions.trunk.run({ image: tensor(image, 'float32') })
      return { f: plain(o.f), obj: plain(o.obj), reg: plain(o.reg) }
    },
    async verifier ({ f, reg, cy, cx }) {
      const o = await sessions.verifier.run({
        f: tensor(f, 'float32'),
        reg: tensor(reg, 'float32'),
        cy: tensor(cy, 'int64'),
        cx: tensor(cx, 'int64'),
      })
      return {
        cls: plain(o.cls),
        refine: plain(o.refine),
        attr: plain(o.attr),
        r: plain(o.r),
      }
    },
    /** feeds: name → { data, dims } typed like meta.evidence.inputs. */
    async evidence (feeds) {
      const input = {}
      for (const [ name, type ] of Object.entries(types)) {
        input[name] = tensor(feeds[name], type)
      }
      const o = await sessions.evidence.run(input)
      const out = {}
      for (const name of meta.evidence.outputs) {
        out[name] = plain(o[name])
      }
      return out
    },
  }
}
