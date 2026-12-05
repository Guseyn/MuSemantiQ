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
 * photo dewarping is not in the first version. *
 * `runtime` is fetched with them, pinned the same way (a version in the URL,
 * and a SHA-256 and size a file): onnxruntime-web (MIT), which runs the
 * networks, in the browser and in Node alike, into
 * `src/omr/model/onnxruntime-web/`. Only the plain WebAssembly build: the
 * module, its loader and its `.wasm` (14 MB). The two modules are saved as
 * `.js`, not `.mjs`: servers that don't know `.mjs` (the apps' own, for one)
 * would serve them as bytes, which a browser refuses to import. So the runtime
 * is told where its loader and `.wasm` are file by file (`onnxRuntimeFiles`).
 *
 * `pdfjs` is pdf.js (Apache-2.0), which draws the pages of a PDF, fetched the
 * same way into `src/omr/model/pdfjs/`, its two modules renamed to `.js` for
 * the same reason. Only the browser uses it: drawing needs a canvas, which
 * Node.js does not have.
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
  },
  runtime: {
    name: 'onnxruntime-web',
    version: '1.31.1',
    license: 'MIT',
    folder: 'onnxruntime-web',
    files: [
      { name: 'ort.wasm.min.js', url: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs', size: 53725, sha256: 'c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234' },
      { name: 'ort-wasm-simd-threaded.js', url: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.mjs', size: 24738, sha256: '30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3' },
      { name: 'ort-wasm-simd-threaded.wasm', url: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.wasm', size: 14848852, sha256: '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d' },
      { name: 'LICENSE', url: 'https://cdn.jsdelivr.net/gh/microsoft/onnxruntime@v1.31.1/LICENSE', size: 1073, sha256: '2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c' }
    ]
  },
  pdfjs: {
    name: 'pdfjs-dist',
    version: '6.5.438',
    license: 'Apache-2.0',
    folder: 'pdfjs',
    files: [
      { name: 'pdf.min.js', url: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs', size: 474284, sha256: '3a88402882cfa3e7e72c2c9b5149f52f0f88baf1c5b62aa11a41abdbc2072440' },
      { name: 'pdf.worker.min.js', url: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs', size: 1271915, sha256: '1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa' },
      { name: 'LICENSE', url: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/LICENSE', size: 10174, sha256: '0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594' }
    ]
  },
  // the OCR that reads printed words: tesseract 5, its SIMD + LSTM WebAssembly build,
  // and its English model (tessdata_best, integer), both Apache-2.0
  tesseract: {
    name: 'tesseract.js-core',
    version: '6.1.2',
    license: 'Apache-2.0',
    folder: 'tesseract',
    files: [
      { name: 'tesseract-core-simd-lstm.js', url: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.1.2/tesseract-core-simd-lstm.js', size: 124752, sha256: 'be3504705d7111d1d1f3f7f9dff326c26d334031ede36e31c4d3cf883027e982' },
      { name: 'tesseract-core-simd-lstm.wasm', url: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.1.2/tesseract-core-simd-lstm.wasm', size: 2871377, sha256: '187d76742dfc0d8929f0b49a619f145bb6370730776c7bd0d3e20c6b2098808d' },
      { name: 'eng.traineddata.gz', url: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz', size: 2952873, sha256: '45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91' },
      { name: 'LICENSE', url: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.1.2/LICENSE', size: 11358, sha256: 'c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08' },
      { name: 'LICENSE-tessdata', url: 'https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_best@4.0.0/LICENSE', size: 10173, sha256: 'a6cba85bc92e0cff7a450b1d873c0eaa2e9fc96bf472df0247a26bec77bf3ff9' }
    ]
  }
}

export default OMR_MODEL_SOURCES
