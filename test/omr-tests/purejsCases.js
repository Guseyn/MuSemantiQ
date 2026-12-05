'use strict'

/**
 * The small cases of the pure-JS runtime (src/omr/purejs), run with the other
 * unit cases of the OMR tests: each op on inputs small enough to work out by
 * hand, and the convolution against a plain loop that follows the definition,
 * so they need no models. Whole networks are compared with onnxruntime by
 * scripts/omr-compare-inference.js.
 */

import assert from 'assert'

import Tensor from '#msq/omr/purejs/tensor/Tensor.js'
import OPERATORS from '#msq/omr/purejs/operators.js'
import runOnnxGraph from '#msq/omr/purejs/runOnnxGraph.js'
import createPureJsRuntime from '#msq/omr/purejs/createPureJsRuntime.js'
import readVarint from '#msq/omr/purejs/protobuf/readVarint.js'
import readOnnxModel from '#msq/omr/purejs/onnx/readOnnxModel.js'

const float = (data, dims) => new Tensor('float32', Float32Array.from(data), dims)
const int64 = (data, dims = [ data.length ]) => new Tensor('int64', Float64Array.from(data), dims)
const run = (op, inputs, attributes = {}, outputs = 1) => OPERATORS[op](inputs, attributes, { outputs: new Array(outputs).fill('out') })
const values = (tensor) => Array.from(tensor.data, (value) => Math.round(value * 1e5) / 1e5)

function naiveConv (x, w, bias, { group = 1, strides = [ 1, 1 ], dilations = [ 1, 1 ], pads = [ 0, 0, 0, 0 ] }) {
  const [ , channels, height, width ] = x.dims
  const [ outChannels, perGroup, kh, kw ] = w.dims
  const oh = Math.floor((height + pads[0] + pads[2] - dilations[0] * (kh - 1) - 1) / strides[0]) + 1
  const ow = Math.floor((width + pads[1] + pads[3] - dilations[1] * (kw - 1) - 1) / strides[1]) + 1
  const out = []
  for (let m = 0; m < outChannels; m++) {
    const first = Math.floor(m / (outChannels / group)) * perGroup
    for (let y = 0; y < oh; y++) {
      for (let x0 = 0; x0 < ow; x0++) {
        let sum = bias ? bias.data[m] : 0
        for (let c = 0; c < perGroup; c++) {
          for (let ky = 0; ky < kh; ky++) {
            for (let kx = 0; kx < kw; kx++) {
              const iy = y * strides[0] - pads[0] + ky * dilations[0]
              const ix = x0 * strides[1] - pads[1] + kx * dilations[1]
              if (iy < 0 || iy >= height || ix < 0 || ix >= width) continue
              sum += w.data[((m * perGroup + c) * kh + ky) * kw + kx] * x.data[((first + c) * height + iy) * width + ix]
            }
          }
        }
        out.push(sum)
      }
    }
  }
  assert.ok(channels >= perGroup * group)
  return out
}

function closeTo (got, expected) {
  assert.strictEqual(got.length, expected.length)
  got.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-4, `at ${i}: ${value} against ${expected[i]}`))
}

// a tiny ONNX file, encoded by hand: one Add node of two inputs
function tinyAddModel () {
  const text = (s) => [ ...new TextEncoder().encode(s) ]
  const field = (number, bytes) => [ (number << 3) | 2, bytes.length, ...bytes ]
  const node = [ ...field(1, text('a')), ...field(1, text('b')), ...field(2, text('c')), ...field(4, text('Add')) ]
  const valueInfo = (name) => field(1, text(name))
  const graph = [ ...field(1, node), ...field(11, valueInfo('a')), ...field(11, valueInfo('b')), ...field(12, valueInfo('c')) ]
  return Uint8Array.from(field(7, graph))
}

const PURE_JS_CASES = [
  [ 'purejs-varints', () => {
    assert.deepStrictEqual(readVarint(Uint8Array.of(0x96, 0x01), 0), { value: 150, next: 2 })
    // -1 as an int64: ten bytes of two's complement
    assert.strictEqual(readVarint(Uint8Array.of(0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x01), 0).value, -1)
    assert.strictEqual(readVarint(Uint8Array.of(0x80, 0x80, 0x80, 0x80, 0x10), 0).value, 2 ** 32)
  } ],
  [ 'purejs-conv-against-its-definition', () => {
    const x = float(Array.from({ length: 6 * 7 * 9 }, (_, i) => Math.sin(i)), [ 1, 6, 7, 9 ])
    const cases = [
      [ [ 6, 6, 3, 3 ], { pads: [ 1, 1, 1, 1 ] } ], // four blocked channels and two more
      [ [ 5, 6, 3, 3 ], { pads: [ 2, 2, 2, 2 ], dilations: [ 2, 2 ] } ],
      [ [ 4, 6, 3, 3 ], { pads: [ 1, 1, 1, 1 ], strides: [ 2, 2 ] } ],
      [ [ 6, 1, 3, 3 ], { pads: [ 1, 1, 1, 1 ], group: 6 } ], // depthwise
      [ [ 4, 3, 3, 3 ], { pads: [ 1, 1, 1, 1 ], group: 2 } ],
      [ [ 7, 6, 1, 1 ], {} ] // pointwise
    ]
    for (const [ dims, attributes ] of cases) {
      const size = dims.reduce((product, dim) => product * dim, 1)
      const w = float(Array.from({ length: size }, (_, i) => Math.cos(i * 0.7)), dims)
      const bias = float(Array.from({ length: dims[0] }, (_, i) => i / 10), [ dims[0] ])
      const [ out ] = run('Conv', [ x, w, bias ], { kernel_shape: dims.slice(2), ...attributes })
      closeTo(Array.from(out.data), naiveConv(x, w, bias, attributes))
    }
  } ],
  [ 'purejs-matrix-ops', () => {
    const a = float([ 1, 2, 3, 4, 5, 6 ], [ 2, 3 ])
    const b = float([ 1, 0, 0, 1, 1, 1 ], [ 3, 2 ])
    assert.deepStrictEqual(values(run('MatMul', [ a, b ])[0]), [ 4, 5, 10, 11 ])
    // a batch of two against one matrix
    const batch = run('MatMul', [ float([ 1, 2, 3, 4, 5, 6, 1, 0, 0, 0, 1, 0 ], [ 2, 2, 3 ]), b ])[0]
    assert.deepStrictEqual([ batch.dims, values(batch) ], [ [ 2, 2, 2 ], [ 4, 5, 10, 11, 1, 0, 0, 1 ] ])
    const einsum = run('Einsum', [ float([ 1, 2 ], [ 1, 2 ]), float([ 1, 2, 3, 4 ], [ 1, 2, 1, 2 ]) ], { equation: 'hk,bkij->bhij' })[0]
    assert.deepStrictEqual([ einsum.dims, values(einsum) ], [ [ 1, 1, 1, 2 ], [ 7, 10 ] ])
  } ],
  [ 'purejs-normalizing-ops', () => {
    assert.deepStrictEqual(values(run('Softmax', [ float([ 0, Math.log(3) ], [ 1, 2 ]) ])[0]), [ 0.25, 0.75 ])
    const normalized = run('LayerNormalization', [ float([ 1, 3 ], [ 1, 2 ]), float([ 2, 2 ], [ 2 ]), float([ 1, 1 ], [ 2 ]) ], { epsilon: 0 })[0]
    assert.deepStrictEqual(values(normalized), [ -1, 3 ])
    assert.deepStrictEqual(values(run('ReduceSum', [ float([ 1, 2, 3, 4 ], [ 2, 2 ]), int64([ 1 ]) ], { keepdims: 0 })[0]), [ 3, 7 ])
    assert.ok(Math.abs(run('Erf', [ float([ 0.5 ], [ 1 ]) ])[0].data[0] - 0.5204999) < 1e-6)
  } ],
  [ 'purejs-indexing-ops', () => {
    const x = float([ 1, 2, 3, 4, 5, 6 ], [ 2, 3 ])
    assert.deepStrictEqual(values(run('Gather', [ x, int64([ -1 ], []) ], { axis: 1 })[0]), [ 3, 6 ])
    assert.deepStrictEqual(values(run('Slice', [ x, int64([ -1 ]), int64([ -4 ]), int64([ 1 ]), int64([ -1 ]) ])[0]), [ 3, 2, 1, 6, 5, 4 ])
    assert.deepStrictEqual(values(run('Transpose', [ x ], { perm: [ 1, 0 ] })[0]), [ 1, 4, 2, 5, 3, 6 ])
    assert.deepStrictEqual(run('Split', [ x ], { axis: 1 }, 3).map(values), [ [ 1, 4 ], [ 2, 5 ], [ 3, 6 ] ])
    assert.deepStrictEqual(values(run('GatherElements', [ x, int64([ 2, 0 ], [ 2, 1 ]) ], { axis: 1 })[0]), [ 3, 4 ])
    const scattered = run('ScatterElements', [ x, int64([ 0, 0 ], [ 2, 1 ]), float([ 10, 20 ], [ 2, 1 ]) ], { axis: 1, reduction: 'add' })[0]
    assert.deepStrictEqual(values(scattered), [ 11, 2, 3, 24, 5, 6 ])
    assert.deepStrictEqual(values(run('Where', [ new Tensor('bool', Uint8Array.of(1, 0, 1), [ 3 ]), float([ 1, 2, 3 ], [ 3 ]), float([ 0 ], [ 1 ]) ])[0]), [ 1, 0, 3 ])
    assert.deepStrictEqual(values(run('Expand', [ float([ 1, 2 ], [ 2, 1 ]), int64([ 2, 2 ]) ])[0]), [ 1, 1, 2, 2 ])
    assert.deepStrictEqual(values(run('Cast', [ float([ 1.7, -1.7 ], [ 2 ]) ], { to: 7 })[0]), [ 1, -1 ])
    assert.deepStrictEqual(values(run('Div', [ int64([ 7, -7 ]), int64([ 2 ]) ])[0]), [ 3, -3 ])
  } ],
  [ 'purejs-image-ops', () => {
    const up = run('Resize', [ float([ 1, 2, 3, 4 ], [ 1, 1, 2, 2 ]), undefined, float([ 1, 1, 2, 2 ], [ 4 ]) ], {
      mode: 'nearest', coordinate_transformation_mode: 'asymmetric', nearest_mode: 'floor'
    })[0]
    assert.deepStrictEqual([ up.dims, values(up) ], [ [ 1, 1, 4, 4 ], [ 1, 1, 2, 2, 1, 1, 2, 2, 3, 3, 4, 4, 3, 3, 4, 4 ] ])
    // a box over the middle of a 4×4 ramp: with half_pixel, its one cell is the mean at its centre
    const ramp = float(Array.from({ length: 16 }, (_, i) => i), [ 1, 1, 4, 4 ])
    const pooled = run('RoiAlign', [ ramp, float([ 1, 1, 3, 3 ], [ 1, 4 ]), int64([ 0 ]) ], { output_height: 1, output_width: 1, sampling_ratio: 2 })[0]
    assert.deepStrictEqual(values(pooled), [ 7.5 ])
  } ],
  [ 'purejs-graph-and-session', async () => {
    const graph = {
      nodes: [
        { opType: 'Mul', inputs: [ 'x', 'two' ], outputs: [ 'doubled' ], attributes: {} },
        { opType: 'Add', inputs: [ 'doubled', 'x' ], outputs: [ 'y' ], attributes: {} }
      ],
      initializers: new Map([ [ 'two', float([ 2 ], []) ] ]),
      inputs: [ 'x' ],
      outputs: [ 'y' ]
    }
    assert.deepStrictEqual(values(runOnnxGraph(graph, { x: float([ 1, 2 ], [ 2 ]) }, OPERATORS).y), [ 3, 6 ])
    assert.throws(() => runOnnxGraph({ ...graph, lastUse: null, nodes: [ { opType: 'Pow', inputs: [ 'x' ], outputs: [ 'y' ], attributes: {} } ] }, { x: float([ 1 ], [ 1 ]) }, OPERATORS), /Pow is not supported/)
    const model = readOnnxModel(tinyAddModel())
    assert.deepStrictEqual([ model.inputs, model.outputs, model.nodes[0].opType ], [ [ 'a', 'b' ], [ 'c' ], 'Add' ])
    const runtime = createPureJsRuntime()
    const session = await runtime.InferenceSession.create(tinyAddModel())
    const { c } = await session.run({ a: new runtime.Tensor('int64', BigInt64Array.of(1n, 2n), [ 2 ]), b: new runtime.Tensor('int64', BigInt64Array.of(40n), [ 1 ]) })
    assert.deepStrictEqual(Array.from(c.data), [ 41n, 42n ])
  } ]
]

export default PURE_JS_CASES
