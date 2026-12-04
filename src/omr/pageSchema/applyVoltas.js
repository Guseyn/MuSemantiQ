'use strict'

/**
 * Volta brackets over the measures, from the endings the reading gives each
 * measure: neighbouring measures under the same ending share one bracket. Its
 * text is the ending's number with a dot, as it is printed: `1.`.
 */
export default function applyVoltas (reading, measuresParams, counters) {
  let open = null
  reading.measures.forEach((measure, index) => {
    const stave = measure.staves.find((one) => one && one.endings.length > 0)
    const label = stave ? stave.endings[0] : null
    if (open && open.label === label) {
      delete measuresParams[open.last].voltaMark.finishesHere
      if (open.last !== open.first) {
        measuresParams[open.last].voltaMark = { key: open.key }
      } else {
        measuresParams[open.first].voltaMark.finishesHere = false
      }
      measuresParams[index].voltaMark = { key: open.key, finishesHere: true }
      open.last = index
      return
    }
    open = null
    if (label === null) {
      return
    }
    const key = `volta-mark-${++counters.volta}`
    const value = /^\d+$/.test(label) ? `${label}.` : label
    measuresParams[index].voltaMark = { key, value, startsHere: true, finishesHere: true }
    open = { label, key, first: index, last: index }
  })
}
