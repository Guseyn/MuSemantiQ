'use strict'

/**
 * The places a reader of the MSQ should check: every unit the models were less
 * sure of than `threshold`, with what they were unsure of, and every repair the
 * mapper made. Each is one line, saying where it is the way MSQ counts: page
 * line, measure on that line, stave, voice and unit, all from 1.
 *
 * A threshold of 0 leaves out the uncertain units, not the repairs.
 */

const WHAT = {
  presence: 'it may not be there',
  symbol: 'the symbol',
  duration: 'the duration',
  pitch: 'the pitch',
  voice: 'the voice',
  onset: 'where it starts'
}

export default function collectLowConfidenceComments (reading, unitOfEvent, repairs, threshold) {
  const lines = []
  for (const measure of reading.measures) {
    for (const stave of measure.staves) {
      for (const voice of (stave ? stave.voices : [])) {
        for (const event of voice.events) {
          const placed = unitOfEvent.get(event.id)
          if (!placed || !event.confidence || threshold <= 0) {
            continue
          }
          const values = { ...event.confidence }
          const pitches = event.notes.map((note) => note.confidence && note.confidence.pitch).filter((value) => typeof value === 'number')
          if (pitches.length > 0) {
            values.pitch = Math.min(...pitches)
          }
          const [ lowest, value ] = Object.entries(values)
            .filter(([ name, value ]) => WHAT[name] && typeof value === 'number')
            .reduce((one, other) => (one === null || other[1] < one[1] ? other : one), null) || []
          if (lowest && value < threshold) {
            lines.push({ where: placed.where, text: `${WHAT[lowest]} (${value.toFixed(2)})` })
          }
        }
      }
    }
  }
  for (const repair of repairs) {
    lines.push({ where: repair, text: repair.text })
  }
  return lines
    .sort((one, other) => order(one.where) - order(other.where))
    .map(({ where, text }) => `${describe(where)}: ${text}`)
}

function order ({ line = 0, measure = 0, stave = 0, voice = 0, unit = 0 }) {
  return (((line * 1000 + measure) * 100 + stave) * 100 + voice) * 1000 + unit
}

function describe ({ line, measure, stave, voice, unit }) {
  return [
    line && `line ${line}`,
    measure && `measure ${measure}`,
    stave && `stave ${stave}`,
    voice && `voice ${voice}`,
    unit && `unit ${unit}`
  ].filter(Boolean).join(', ')
}
