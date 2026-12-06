# From MusicOCR's runtime.js

The copista networks behind one small interface, for any ONNX Runtime
flavour with the common API (onnxruntime-web in the browser,
onnxruntime-node in tests and scripts). Tensors cross it as plain
{ data, dims } objects; ONNX tensors produced by one graph are passed to
the next as they are (no copy).

Ported by tools/omr/port-musicocr.mjs; one file a declaration.
