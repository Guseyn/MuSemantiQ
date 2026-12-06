'use strict'

/**
 * Runs a graph read by readOnnxModel on `feeds` (name → Tensor) and returns
 * its outputs (name → Tensor). Nodes run in the file's order; a value is let
 * go of after the last node that reads it, so a page-sized network keeps only
 * the planes it still needs.
 *
 * `operators` maps op types to functions `(inputs, attributes, node) →
 * outputs`; an op it doesn't have stops the run with its name.
 */

export default function runOnnxGraph (graph, feeds, operators) {
  const values = new Map(graph.initializers)
  for (const [ name, tensor ] of Object.entries(feeds)) {
    values.set(name, tensor)
  }
  if (!graph.lastUse) {
    graph.lastUse = new Map()
    graph.nodes.forEach((node, index) => {
      for (const name of node.inputs) {
        if (name && !graph.initializers.has(name)) graph.lastUse.set(name, index)
      }
    })
    for (const name of graph.outputs) graph.lastUse.delete(name)
  }
  graph.nodes.forEach((node, index) => {
    const operator = operators[node.opType]
    if (!operator) {
      throw new Error(`pure-JS runtime: the op ${node.opType} is not supported`)
    }
    const inputs = node.inputs.map((name) => {
      if (!name) return undefined
      const value = values.get(name)
      if (!value) throw new Error(`pure-JS runtime: ${node.opType} reads ${name}, which was not made`)
      return value
    })
    const outputs = operator(inputs, node.attributes, node)
    node.outputs.forEach((name, i) => {
      if (name) values.set(name, outputs[i])
    })
    for (const name of node.inputs) {
      if (name && graph.lastUse.get(name) === index) values.delete(name)
    }
  })
  const result = {}
  for (const name of graph.outputs) {
    result[name] = values.get(name)
  }
  return result
}
