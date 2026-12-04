'use strict'

/**
 * The brackets and braces that join staves at the start of every line, from
 * the reading's parts and groups. A part with more than one stave is joined
 * with a brace of its own unless a brace over exactly its staves is already
 * there. MSQ has no plain line joining staves, so such a group is left out.
 *
 * Staves are counted from 0 in the order the measures list them.
 */
export default function calculateInstrumentLines (reading) {
  const firstStaveOfPart = []
  let count = 0
  for (const part of reading.parts) {
    firstStaveOfPart.push(count)
    count += part.staveCount
  }
  const lastStaveOfPart = (part) => firstStaveOfPart[part] + reading.parts[part].staveCount - 1
  const connections = []
  for (const group of reading.groups) {
    if (group.symbol === 'brace' || group.symbol === 'bracket') {
      connections.push({
        name: group.symbol,
        staveStartNumber: firstStaveOfPart[group.firstPart],
        staveEndNumber: lastStaveOfPart(group.lastPart)
      })
    }
  }
  reading.parts.forEach((part, index) => {
    if (part.staveCount < 2) {
      return
    }
    const covered = connections.some((connection) => connection.name === 'brace' &&
      connection.staveStartNumber === firstStaveOfPart[index] &&
      connection.staveEndNumber === lastStaveOfPart(index))
    if (!covered) {
      connections.push({ name: 'brace', staveStartNumber: firstStaveOfPart[index], staveEndNumber: lastStaveOfPart(index) })
    }
  })
  return connections.filter((connection) => connection.staveEndNumber > connection.staveStartNumber)
}
