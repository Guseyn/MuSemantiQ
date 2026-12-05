/**
 * The op set of the recognition networks: for each ONNX file, which ops its
 * graph uses and how often, with their attributes, the opset, the inputs and
 * outputs, and how many weights it has. It is the gate before a pure-JS
 * runtime (omr-plan.md, §2.1): every op listed has to be written.
 *
 *   node tools/omr/list-onnx-ops.mjs [src/omr/model/onnx/*.onnx]
 *
 * It reads the protobuf itself, with no dependency: only the fields it needs
 * of ModelProto, GraphProto, NodeProto, AttributeProto and TensorProto
 * (onnx/onnx.proto3).
 */

import fs from 'node:fs'
import path from 'node:path'

function readVarint (bytes, at) {
  let value = 0n
  let shift = 0n
  let position = at
  for (;;) {
    const byte = bytes[position++]
    value |= BigInt(byte & 0x7f) << shift
    if (byte < 0x80) {
      return { value, next: position }
    }
    shift += 7n
  }
}

// The fields of one message, as [ number, wireType, value ] with value a
// BigInt (varint), or a byte range (length-delimited).
function fieldsOf (bytes, start = 0, end = bytes.length) {
  const fields = []
  let at = start
  while (at < end) {
    const key = readVarint(bytes, at)
    at = key.next
    const number = Number(key.value >> 3n)
    const wireType = Number(key.value & 7n)
    if (wireType === 0) {
      const varint = readVarint(bytes, at)
      fields.push([ number, wireType, varint.value ])
      at = varint.next
    } else if (wireType === 2) {
      const length = readVarint(bytes, at)
      const from = length.next
      const to = from + Number(length.value)
      fields.push([ number, wireType, { from, to } ])
      at = to
    } else if (wireType === 5) {
      fields.push([ number, wireType, bytes.subarray(at, at + 4) ])
      at += 4
    } else if (wireType === 1) {
      fields.push([ number, wireType, bytes.subarray(at, at + 8) ])
      at += 8
    } else {
      throw new Error(`wire type ${wireType} at ${at}`)
    }
  }
  return fields
}

const decoder = new TextDecoder()
const text = (bytes, range) => decoder.decode(bytes.subarray(range.from, range.to))
const ATTRIBUTE_TYPES = { 1: 'float', 2: 'int', 3: 'string', 4: 'tensor', 5: 'graph', 6: 'floats', 7: 'ints', 8: 'strings' }

function attributeOf (bytes, range) {
  const attribute = { name: null, type: null, value: null }
  const ints = []
  const floats = []
  for (const [ number, wireType, value ] of fieldsOf(bytes, range.from, range.to)) {
    if (number === 1) attribute.name = text(bytes, value)
    if (number === 20) attribute.type = ATTRIBUTE_TYPES[Number(value)]
    if (number === 2) attribute.value = new DataView(value.buffer, value.byteOffset, 4).getFloat32(0, true)
    if (number === 3) attribute.value = Number(BigInt.asIntN(64, value))
    if (number === 4) attribute.value = text(bytes, value)
    if (number === 6) attribute.value = 'graph'
    if (number === 5) attribute.value = 'tensor'
    if (number === 8 && wireType === 0) ints.push(Number(BigInt.asIntN(64, value)))
    if (number === 8 && wireType === 2) {
      let at = value.from
      while (at < value.to) {
        const varint = readVarint(bytes, at)
        ints.push(Number(BigInt.asIntN(64, varint.value)))
        at = varint.next
      }
    }
    if (number === 7 && wireType === 5) floats.push(new DataView(value.buffer, value.byteOffset, 4).getFloat32(0, true))
  }
  if (ints.length > 0) attribute.value = ints
  if (floats.length > 0) attribute.value = floats
  return attribute
}

function tensorSizeOf (bytes, range) {
  let size = 1
  for (const [ number, wireType, value ] of fieldsOf(bytes, range.from, range.to)) {
    if (number === 1 && wireType === 0) size *= Number(value)
    if (number === 1 && wireType === 2) {
      let at = value.from
      while (at < value.to) {
        const varint = readVarint(bytes, at)
        size *= Number(varint.value)
        at = varint.next
      }
    }
  }
  return size
}

function valueInfoName (bytes, range) {
  const name = fieldsOf(bytes, range.from, range.to).find(([ number ]) => number === 1)
  return name ? text(bytes, name[2]) : null
}

function describeGraph (bytes, range) {
  const ops = new Map()
  let weights = 0
  let initializers = 0
  const inputs = []
  const outputs = []
  for (const [ number, , value ] of fieldsOf(bytes, range.from, range.to)) {
    if (number === 1) {
      let opType = null
      let domain = ''
      const attributes = []
      for (const [ nodeField, , nodeValue ] of fieldsOf(bytes, value.from, value.to)) {
        if (nodeField === 4) opType = text(bytes, nodeValue)
        if (nodeField === 7) domain = text(bytes, nodeValue)
        if (nodeField === 5) attributes.push(attributeOf(bytes, nodeValue))
      }
      const key = domain ? `${domain}.${opType}` : opType
      const entry = ops.get(key) || { count: 0, attributes: new Map() }
      entry.count++
      for (const attribute of attributes) {
        const shown = JSON.stringify(attribute.value)
        const seen = entry.attributes.get(attribute.name) || new Set()
        seen.add(shown)
        entry.attributes.set(attribute.name, seen)
      }
      ops.set(key, entry)
    }
    if (number === 5) {
      initializers++
      weights += tensorSizeOf(bytes, value)
    }
    if (number === 11) inputs.push(valueInfoName(bytes, value))
    if (number === 12) outputs.push(valueInfoName(bytes, value))
  }
  return { ops, weights, initializers, inputs, outputs }
}

function describeModel (file) {
  const bytes = new Uint8Array(fs.readFileSync(file))
  let graph = null
  const opsets = []
  for (const [ number, , value ] of fieldsOf(bytes)) {
    if (number === 7) graph = describeGraph(bytes, value)
    if (number === 8) {
      const fields = fieldsOf(bytes, value.from, value.to)
      const domain = fields.find(([ field ]) => field === 1)
      const version = fields.find(([ field ]) => field === 2)
      opsets.push(`${domain ? text(bytes, domain[2]) || 'ai.onnx' : 'ai.onnx'}:${version ? Number(version[2]) : '?'}`)
    }
  }
  return { opsets, ...graph }
}

const files = process.argv.slice(2).length > 0
  ? process.argv.slice(2)
  : fs.readdirSync('src/omr/model/onnx').filter((name) => name.endsWith('.onnx')).map((name) => path.join('src/omr/model/onnx', name))

const everyOp = new Set()
for (const file of files) {
  const model = describeModel(file)
  console.log(`\n${path.basename(file)}  opset ${model.opsets.join(', ')}  ${model.initializers} initializers, ${(model.weights / 1e6).toFixed(2)}M weights`)
  console.log(`  inputs ${model.inputs.join(', ')}  outputs ${model.outputs.join(', ')}`)
  for (const [ op, { count, attributes } ] of [ ...model.ops ].sort((a, b) => b[1].count - a[1].count)) {
    everyOp.add(op)
    const shown = [ ...attributes ].map(([ name, values ]) => `${name}=${[ ...values ].slice(0, 4).join('|')}${values.size > 4 ? '|…' : ''}`).join('  ')
    console.log(`  ${String(count).padStart(4)}  ${op.padEnd(22)} ${shown}`)
  }
}
console.log(`\n${everyOp.size} ops in all: ${[ ...everyOp ].sort().join(' ')}`)
