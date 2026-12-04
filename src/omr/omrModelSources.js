'use strict'

/**
 * Where the recognition models come from, pinned.
 *
 * The networks are KobiMusic's copista detector (two sizes) and copisteria's
 * evidence model, as ONNX exports. They are downloaded by
 * `npm run omr:fetch-models` into `src/omr/model/onnx/`, which is not tracked:
 * the larger detector alone is over GitHub's 100 MB limit.
 *
 * Every file is pinned twice: by the Hugging Face revision (a commit hash, so
 * the repository cannot move under us) and by its SHA-256 and size (so a
 * download that was cut short or tampered with is never used). Changing a model
 * means changing this file, which is what makes a result reproducible from the
 * commit it was made at.
 *
 * The exports are by MusicOCR (pauldubois98/OpticalMusicRecognition), checked
 * against PyTorch to a max abs difference of 1e-4. Code and weights are
 * Apache-2.0; LICENSE and NOTICE are downloaded with them and have to travel
 * with them.
 *
 * `files.shared` is needed by both detector sizes; `files['2m']` and
 * `files['28m']` are each size's detector, as a convolutional trunk and a
 * verifier over its top peaks. DocAligner, in the same repository, is left out:
 * photo dewarping is not in the first version.
 */
const OMR_MODEL_SOURCES = {
  repository: 'pauldubois98/musicocr-models',
  revision: '049d45cf85545b169392bc4376b7cf0570408f44',
  license: 'Apache-2.0',
  upstream: {
    code: 'https://github.com/kobimusic/copisteria @ c685f280914d91a694494588d9f6a376d7917eba',
    weights: [ 'kobimusic/copista-2m', 'kobimusic/copista-28m' ],
    port: 'https://github.com/pauldubois98/OpticalMusicRecognition @ 75d48c9e6c3e5be8014cb8bdd991581eec5820b1'
  },
  files: {
    shared: [
      { name: 'copista-meta.json', size: 5966, sha256: 'ae34e810a43c7d0833fcb94e8a8cfc2be7d1e82ec4e0bca68a810a659134876b' },
      { name: 'copista-evidence.onnx', size: 8205355, sha256: '37257aacbfab45243fe47fd24d22cee4d0e24e69c78e06e2736fb9e55fcac847' },
      { name: 'LICENSE', size: 11358, sha256: 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30' },
      { name: 'NOTICE', size: 645, sha256: '02beb1af1c2a10ded1f008db587f28c6a36180607cb305ef4f597d0388bc29fe' }
    ],
    '2m': [
      { name: 'copista-2m-trunk.onnx', size: 6707367, sha256: '48963688a5bc542ae2f45e5a3f92a67395980dbf4fe10523aefb2e8ea734489d' },
      { name: 'copista-2m-verifier.onnx', size: 1005012, sha256: '2a3ace8af11b134d270fef6f2af902d692ff656db22d6f0c19e40e6fd9b48d2a' }
    ],
    '28m': [
      { name: 'copista-28m-trunk.onnx', size: 106113024, sha256: '28a60e3d85b15679ebc2cbd854db289a5525887ad2e843ed52f1cd624f238f92' },
      { name: 'copista-28m-verifier.onnx', size: 8679468, sha256: 'e980b83b972d20f6ec7118b5232ea2b362a62a9d8782b447ecedbd7fb37aa23d' }
    ]
  }
}

export default OMR_MODEL_SOURCES
