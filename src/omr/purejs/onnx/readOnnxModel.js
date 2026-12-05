'use strict'

/**
 * An ONNX file as the graph the runtime runs: `{ nodes, initializers, inputs,
 * outputs }`. Nodes come in the order the file has them, which ONNX requires
 * to be one where every value is made before it is used; each is
 * `{ opType, inputs, outputs, attributes }`, with an empty name for an input
 * left out. `initializers` maps names to Tensors; `inputs` are the names the
 * caller feeds (initializers listed as inputs are left out), `outputs` the
 * names it gets back.
 */

import readFields from '#msq/omr/purejs/protobuf/readFields.js'
import readText from '#msq/omr/purejs/protobuf/readText.js'
import readOnnxTensor from '#msq/omr/purejs/onnx/readOnnxTensor.js'
import readOnnxAttribute from '#msq/omr/purejs/onnx/readOnnxAttribute.js'

function readNode (bytes, from, to) {
  const node = { opType: null, domain: '', inputs: [], outputs: [], attributes: {} }
  for (const field of readFields(bytes, from, to)) {
    if (field.number === 1) node.inputs.push(readText(bytes, field))
    if (field.number === 2) node.outputs.push(readText(bytes, field))
    if (field.number === 4) node.opType = readText(bytes, field)
    if (field.number === 7) node.domain = readText(bytes, field)
    if (field.number === 5) {
      const { name, value } = readOnnxAttribute(bytes, field.from, field.to)
      node.attributes[name] = value
    }
  }
  if (node.domain && node.domain !== 'ai.onnx') {
    throw new Error(`pure-JS runtime: op ${node.domain}.${node.opType} is not a standard ONNX op`)
  }
  return node
}

function nameOfValueInfo (bytes, field) {
  const name = readFields(bytes, field.from, field.to).find((inner) => inner.number === 1)
  return readText(bytes, name)
}

export default function readOnnxModel (bytes) {
  const graphField = readFields(bytes).find((field) => field.number === 7)
  if (!graphField) {
    throw new Error('pure-JS runtime: the file has no graph')
  }
  const nodes = []
  const initializers = new Map()
  const inputs = []
  const outputs = []
  for (const field of readFields(bytes, graphField.from, graphField.to)) {
    if (field.number === 1) nodes.push(readNode(bytes, field.from, field.to))
    if (field.number === 5) {
      const { name, tensor } = readOnnxTensor(bytes, field.from, field.to)
      initializers.set(name, tensor)
    }
    if (field.number === 11) inputs.push(nameOfValueInfo(bytes, field))
    if (field.number === 12) outputs.push(nameOfValueInfo(bytes, field))
  }
  return { nodes, initializers, inputs: inputs.filter((name) => !initializers.has(name)), outputs }
}
