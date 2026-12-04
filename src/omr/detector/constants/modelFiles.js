'use strict'

/**
 * The copista networks behind one small interface, for any ONNX Runtime
 * flavour with the common API (onnxruntime-web in the browser,
 * onnxruntime-node in tests and scripts). Tensors cross it as plain
 * { data, dims } objects; ONNX tensors produced by one graph are passed to
 * the next as they are (no copy).
 *
 * Ported by tools/omr/port-musicocr.mjs from MusicOCR's runtime.js,
 * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.
 */

const MODEL_FILES = {
  trunk: (size) => `copista-${size}-trunk.onnx`,
  verifier: (size) => `copista-${size}-verifier.onnx`,
  evidence: () => 'copista-evidence.onnx',
}

export default MODEL_FILES
